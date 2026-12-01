const Collection = require('../models/Collection');
const Product = require('../models/Product');
const { uploadImage, deleteImage } = require('../services/uploadService');
const { logActivity } = require('../utils/auditLogger');

// Safe check to see if an image is a placeholder
const isPlaceholder = (img) => {
  if (!img) return true;
  if (typeof img === 'string') {
    return img.includes('placeholder');
  }
  if (typeof img === 'object' && img.url) {
    return img.url.includes('placeholder');
  }
  return false;
};

const getCollections = async (req, res) => {
  try {
    const { isActive, isFeatured } = req.query;
    const query = {};
    if (isActive !== undefined && isActive !== 'all') query.isActive = isActive === 'true';
    if (isFeatured !== undefined) query.isFeatured = isFeatured === 'true';

    const allCollections = await Collection.find(query)
      .sort({ displayOrder: 1, name: 1 })
      .populate('products', 'name coverImage sellingPrice originalPrice discount');

    const now = new Date();

    // Filter by dates if active query is set
    const collections = allCollections.filter(coll => {
      // If we are getting 'all' (for admin), do not filter by dates
      if (isActive === 'all') return true;

      // Date filtering logic
      if (coll.startDate && coll.endDate) {
        return now >= new Date(coll.startDate) && now <= new Date(coll.endDate);
      }
      if (coll.startDate) {
        return now >= new Date(coll.startDate);
      }
      if (coll.endDate) {
        return now <= new Date(coll.endDate);
      }
      return true; // No dates set, rely on isActive
    });

    res.json({ success: true, collections });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getCollectionBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const collection = await Collection.findOne({ slug })
      .populate({
        path: 'products',
        match: { isActive: true, isQuickProduct: { $ne: true }, showOnWebsite: { $ne: false } }, // Show only active, public products in customer view
        populate: { path: 'category', select: 'name slug' }
      });

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    res.json({ success: true, collection });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createCollection = async (req, res) => {
  try {
    const { name, slug, description, isActive, isFeatured, displayOrder, startDate, endDate, products } = req.body;

    const exists = await Collection.findOne({ $or: [{ name }, { slug }] });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Collection with this name or slug already exists' });
    }

    let coverImage = '/images/placeholders/collection-cover.jpg';
    let bannerImage = '/images/placeholders/collection-banner.jpg';

    if (req.files) {
      if (req.files.collectionCover && req.files.collectionCover[0]) {
        coverImage = await uploadImage(req.files.collectionCover[0], { type: 'collection_cover', slug });
      }
      if (req.files.collectionBanner && req.files.collectionBanner[0]) {
        bannerImage = await uploadImage(req.files.collectionBanner[0], { type: 'collection_banner', slug });
      }
    }

    let productsList = [];
    if (products) {
      productsList = typeof products === 'string' ? JSON.parse(products) : products;
    }

    const collection = new Collection({
      name,
      slug,
      description,
      coverImage,
      bannerImage,
      isActive: isActive === 'true' || isActive === true,
      isFeatured: isFeatured === 'true' || isFeatured === true,
      displayOrder: Number(displayOrder || 0),
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      products: productsList
    });

    const savedCollection = await collection.save();

    // Link products to the collection
    if (productsList.length > 0) {
      await Product.updateMany(
        { _id: { $in: productsList } },
        { $addToSet: { collections: savedCollection._id } }
      );
    }

    await logActivity({
      action: 'COLLECTION_CREATED',
      module: 'COLLECTIONS',
      entityType: 'Collection',
      entityId: savedCollection._id,
      newValue: { name: savedCollection.name, slug: savedCollection.slug, productsCount: productsList.length },
      actionType: 'Creation',
      reason: `Collection created: ${savedCollection.name}`,
      user: req.user
    });

    res.status(201).json({ success: true, collection: savedCollection });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCollection = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, description, isActive, isFeatured, displayOrder, startDate, endDate, products } = req.body;

    const collection = await Collection.findById(id);
    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    const oldProducts = collection.products.map(p => p.toString());
    const prevName = collection.name;

    if (name) collection.name = name;
    if (slug) collection.slug = slug;
    if (description !== undefined) collection.description = description;
    if (isActive !== undefined) collection.isActive = isActive === 'true' || isActive === true;
    if (isFeatured !== undefined) collection.isFeatured = isFeatured === 'true' || isFeatured === true;
    if (displayOrder !== undefined) collection.displayOrder = Number(displayOrder);
    if (startDate !== undefined) collection.startDate = startDate ? new Date(startDate) : undefined;
    if (endDate !== undefined) collection.endDate = endDate ? new Date(endDate) : undefined;

    if (req.files) {
      if (req.files.collectionCover && req.files.collectionCover[0]) {
        if (collection.coverImage && !isPlaceholder(collection.coverImage)) {
          await deleteImage(collection.coverImage);
        }
        collection.coverImage = await uploadImage(req.files.collectionCover[0], { type: 'collection_cover', slug: slug || collection.slug });
      }
      if (req.files.collectionBanner && req.files.collectionBanner[0]) {
        if (collection.bannerImage && !isPlaceholder(collection.bannerImage)) {
          await deleteImage(collection.bannerImage);
        }
        collection.bannerImage = await uploadImage(req.files.collectionBanner[0], { type: 'collection_banner', slug: slug || collection.slug });
      }
    }

    if (products) {
      const newProducts = typeof products === 'string' ? JSON.parse(products) : products;
      collection.products = newProducts;

      // Sync Products back-reference
      const removedProducts = oldProducts.filter(p => !newProducts.includes(p));
      if (removedProducts.length > 0) {
        await Product.updateMany(
          { _id: { $in: removedProducts } },
          { $pull: { collections: collection._id } }
        );
      }

      const addedProducts = newProducts.filter(p => !oldProducts.includes(p));
      if (addedProducts.length > 0) {
        await Product.updateMany(
          { _id: { $in: addedProducts } },
          { $addToSet: { collections: collection._id } }
        );
      }
    }

    const updatedCollection = await collection.save();

    await logActivity({
      action: 'COLLECTION_UPDATED',
      module: 'COLLECTIONS',
      entityType: 'Collection',
      entityId: updatedCollection._id,
      previousValue: { name: prevName, productsCount: oldProducts.length },
      newValue: { name: updatedCollection.name, productsCount: updatedCollection.products?.length || 0 },
      actionType: 'General Update',
      reason: `Collection updated: ${updatedCollection.name}`,
      user: req.user
    });

    res.json({ success: true, collection: updatedCollection });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCollection = async (req, res) => {
  try {
    const { id } = req.params;
    const collection = await Collection.findById(id);

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    // Delete associated images
    if (collection.coverImage && !isPlaceholder(collection.coverImage)) {
      await deleteImage(collection.coverImage);
    }
    if (collection.bannerImage && !isPlaceholder(collection.bannerImage)) {
      await deleteImage(collection.bannerImage);
    }

    // Pull this collection ID from all products
    await Product.updateMany(
      { collections: collection._id },
      { $pull: { collections: collection._id } }
    );

    await Collection.findByIdAndDelete(id);

    await logActivity({
      action: 'COLLECTION_DELETED',
      module: 'COLLECTIONS',
      entityType: 'Collection',
      entityId: collection._id,
      actionType: 'Deletion',
      reason: `Collection deleted: ${collection.name}`,
      user: req.user
    });

    res.json({ success: true, message: 'Collection deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCollections,
  getCollectionBySlug,
  createCollection,
  updateCollection,
  deleteCollection
};
