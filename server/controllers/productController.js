const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Collection = require('../models/Collection');
const Review = require('../models/Review');
const { uploadImage, deleteImage, getPublicIdFromUrl } = require('../services/uploadService');
const { getNextSKU, peekNextSKU, generateVariantSKU } = require('../services/skuService');
const { getColorHex, formatColorName } = require('../utils/colorHelper');
const { normalizeProductVariants } = require('../utils/variantNormalizer');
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

// Get all products (with search, filter, sorting, and pagination)
const getProducts = async (req, res) => {
  try {
    const {
      search,
      category,
      collection,
      fabric,
      color,
      occasion,
      minPrice,
      maxPrice,
      newArrival,
      bestSeller,
      featured,
      sort,
      page = 1,
      limit = 12,
      isActive,
      source,
      productType // 'all', 'website', 'quick'
    } = req.query;

    const query = {};

    // Filter by active status
    if (isActive !== undefined) {
      if (isActive !== 'all') {
        query.isActive = isActive === 'true';
      }
    } else {
      // Default customer view shows only active products
      query.isActive = true;
    }

    // Public website vs Admin Inventory filtering
    if (source === 'admin' || req.user?.role === 'admin') {
      if (productType === 'quick') {
        query.isQuickProduct = true;
      } else if (productType === 'website') {
        query.isQuickProduct = { $ne: true };
      }
      // If productType === 'all' or omitted, admin sees all products
    } else {
      // Strictly prevent quick/POS-only products from appearing on customer store
      query.isQuickProduct = { $ne: true };
      query.showOnWebsite = { $ne: false };
    }

    // Search query with sanitized regex to prevent ReDoS
    if (search && typeof search === 'string') {
      const sanitizedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: sanitizedSearch, $options: 'i' } },
        { productId: { $regex: sanitizedSearch, $options: 'i' } },
        { sku: { $regex: sanitizedSearch, $options: 'i' } },
        { 'variants.sku': { $regex: sanitizedSearch, $options: 'i' } },
        { 'variants.colorName': { $regex: sanitizedSearch, $options: 'i' } },
        { color: { $regex: sanitizedSearch, $options: 'i' } },
        { shortDescription: { $regex: sanitizedSearch, $options: 'i' } },
        { fabric: { $regex: sanitizedSearch, $options: 'i' } },
        { sareeType: { $regex: sanitizedSearch, $options: 'i' } },
        { tags: { $in: [new RegExp(sanitizedSearch, 'i')] } }
      ];
    }

    // Filter by Category Slug
    if (category) {
      const catDoc = await Category.findOne({ slug: category });
      if (catDoc) {
        query.category = catDoc._id;
      } else {
        return res.json({ success: true, products: [], page: 1, pages: 0, count: 0 });
      }
    }

    // Filter by Collection Slug
    if (collection) {
      const collDoc = await Collection.findOne({ slug: collection });
      if (collDoc) {
        query.collections = collDoc._id;
      } else {
        return res.json({ success: true, products: [], page: 1, pages: 0, count: 0 });
      }
    }

    // Filters for specs
    if (fabric) query.fabric = { $regex: fabric, $options: 'i' };
    if (color) {
      query.$or = [
        { color: { $regex: color, $options: 'i' } },
        { 'variants.colorName': { $regex: color, $options: 'i' } }
      ];
    }
    if (occasion) query.occasion = { $regex: occasion, $options: 'i' };

    // Price range filter
    if (minPrice || maxPrice) {
      query.sellingPrice = {};
      if (minPrice) query.sellingPrice.$gte = Number(minPrice);
      if (maxPrice) query.sellingPrice.$lte = Number(maxPrice);
    }

    // Status badges
    if (newArrival) query.newArrival = newArrival === 'true';
    if (bestSeller) query.bestSeller = bestSeller === 'true';
    if (featured) query.featured = featured === 'true';

    // Sorting
    let sortOption = { createdAt: -1 }; // default: latest
    if (sort) {
      if (sort === 'priceAsc') sortOption = { sellingPrice: 1 };
      else if (sort === 'priceDesc') sortOption = { sellingPrice: -1 };
      else if (sort === 'rating') sortOption = { ratings: -1 };
    }

    const count = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .populate('collections', 'name slug')
      .sort(sortOption)
      .limit(Number(limit))
      .skip(Number(limit) * (Number(page) - 1));

    res.json({
      success: true,
      products,
      page: Number(page),
      pages: Math.ceil(count / Number(limit)),
      count
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single product by slug or ID
const getProductBySlugOrId = async (req, res) => {
  try {
    const { key } = req.params;
    const decodedKey = decodeURIComponent(key).trim();
    const slugKey = decodedKey.replace(/\s+/g, '-').toLowerCase();

    let targetProduct = null;

    if (mongoose.Types.ObjectId.isValid(decodedKey)) {
      targetProduct = await Product.findById(decodedKey)
        .populate('category', 'name slug')
        .populate('collections', 'name slug');
    }

    if (!targetProduct) {
      targetProduct = await Product.findOne({
        $or: [
          { slug: decodedKey },
          { slug: slugKey },
          { productId: decodedKey },
          { name: { $regex: `^${decodedKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }
        ]
      })
        .populate('category', 'name slug')
        .populate('collections', 'name slug');
    }

    if (!targetProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Strictly protect quick/POS-only products from public store viewing
    if (targetProduct.isQuickProduct && (!req.user || req.user.role !== 'admin') && req.query.source !== 'admin') {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Get reviews for this product
    const reviews = await Review.find({ product: targetProduct._id })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, product: targetProduct, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Preview next available SKU for a category
const getNextSkuPreview = async (req, res) => {
  try {
    const { category } = req.query;
    if (!category) {
      return res.status(400).json({ success: false, message: 'Category identifier is required' });
    }
    const preview = await peekNextSKU(category);
    res.json({ success: true, ...preview });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Quick Add Product (POS Only / Direct Inventory)
const createQuickProduct = async (req, res) => {
  try {
    const {
      name,
      category,
      sku,
      sellingPrice,
      stockQuantity,
      lowStockThreshold,
      variants
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Product Name is required.' });
    }
    if (!category) {
      return res.status(400).json({ success: false, message: 'Category is required.' });
    }
    if (sellingPrice === undefined || sellingPrice === null || sellingPrice === '' || Number(sellingPrice) < 0) {
      return res.status(400).json({ success: false, message: 'Valid Selling Price is required.' });
    }

    // 1. Resolve / Auto-generate atomic base SKU
    let finalSku = sku?.trim();
    if (!finalSku || finalSku === '' || finalSku.toUpperCase().startsWith('AUTO') || finalSku.toUpperCase() === 'GEN') {
      finalSku = await getNextSKU(category);
    } else {
      finalSku = finalSku.toUpperCase();
    }

    // 2. Resolve unique productId
    const finalProductId = finalSku.replace(/^GS-/, 'P');

    // 3. Resolve unique slug
    let baseSlug = name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-');
    if (!baseSlug) baseSlug = 'pos-item';
    let finalSlug = `pos-${baseSlug}-${Date.now().toString().slice(-4)}`;

    // Verify duplicate SKU
    const existingSku = await Product.findOne({ sku: finalSku });
    if (existingSku) {
      finalSku = `${finalSku}-${Math.floor(100 + Math.random() * 900)}`;
    }

    // 4. Process Variants
    let variantsList = [];
    if (variants && Array.isArray(variants) && variants.length > 0) {
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const colorTitle = formatColorName(v.colorName || v.color || 'Standard');
        const colorHex = getColorHex(colorTitle);
        const variantSku = (v.sku && v.sku.trim() && !v.sku.startsWith('AUTO') && !v.sku.startsWith('temp_'))
          ? v.sku.trim().toUpperCase()
          : generateVariantSKU(finalSku, colorTitle, i + 1);

        const vStock = Number(v.stockQuantity !== undefined ? v.stockQuantity : (v.stock || 0));

        variantsList.push({
          colorName: colorTitle,
          color: colorTitle,
          colorCode: colorHex,
          sku: variantSku,
          stockQuantity: vStock,
          stock: vStock,
          price: Number(sellingPrice),
          originalPrice: Number(sellingPrice),
          discount: 0,
          coverImage: {
            url: '/images/placeholders/saree-placeholder.jpg',
            publicId: 'placeholder',
            altText: `${colorTitle} ${name.trim()}`,
            isPrimary: true
          },
          images: [],
          isActive: true
        });
      }
    } else {
      // Default single variant if none provided
      const defaultStock = Number(stockQuantity !== undefined ? stockQuantity : 0);
      variantsList.push({
        colorName: 'Standard',
        color: 'Standard',
        colorCode: '#2E7D32',
        sku: generateVariantSKU(finalSku, 'Standard', 1),
        stockQuantity: defaultStock,
        stock: defaultStock,
        price: Number(sellingPrice),
        originalPrice: Number(sellingPrice),
        discount: 0,
        coverImage: {
          url: '/images/placeholders/saree-placeholder.jpg',
          publicId: 'placeholder',
          altText: name.trim(),
          isPrimary: true
        },
        images: [],
        isActive: true
      });
    }

    // Calculate total stock
    const computedTotalStock = variantsList.reduce((sum, v) => sum + (v.stockQuantity || 0), 0);

    const newProduct = new Product({
      productId: finalProductId,
      sku: finalSku,
      name: name.trim(),
      slug: finalSlug,
      category,
      sareeType: 'Standard',
      fabric: 'Standard',
      originalPrice: Number(sellingPrice),
      sellingPrice: Number(sellingPrice),
      stockQuantity: computedTotalStock,
      lowStockThreshold: Number(lowStockThreshold !== undefined && lowStockThreshold !== '' ? lowStockThreshold : 2),
      coverImage: {
        url: '/images/placeholders/saree-placeholder.jpg',
        publicId: 'placeholder',
        altText: name.trim(),
        isPrimary: true
      },
      images: [],
      isQuickProduct: true,
      showOnWebsite: false,
      isPublic: false,
      isActive: true,
      variants: variantsList
    });

    const savedProduct = await newProduct.save();

    // Log Activity / Audit Log for Creation
    await logActivity({
      action: 'PRODUCT_CREATED',
      module: 'PRODUCTS',
      entityType: 'Product',
      entityId: savedProduct._id,
      productId: savedProduct._id,
      productName: savedProduct.name,
      sku: savedProduct.sku,
      newValue: {
        sellingPrice: savedProduct.sellingPrice,
        stockQuantity: savedProduct.stockQuantity,
        isQuickProduct: true,
        variantsCount: savedProduct.variants?.length || 0
      },
      actionType: 'Creation',
      reason: `Quick Add Product created for POS billing: ${savedProduct.name} (${savedProduct.sku})`,
      user: req.user
    });

    // Log initial stock for each variant
    if (savedProduct.variants && savedProduct.variants.length > 0) {
      for (const v of savedProduct.variants) {
        if (v.stockQuantity > 0) {
          await logActivity({
            action: 'STOCK_RESTOCKED',
            module: 'INVENTORY',
            entityType: 'Product',
            entityId: savedProduct._id,
            productId: savedProduct._id,
            productName: savedProduct.name,
            variantId: v._id,
            variantColor: v.colorName,
            sku: v.sku,
            quantityChange: v.stockQuantity,
            previousStock: 0,
            newStock: v.stockQuantity,
            actionType: 'Restock',
            reason: `Initial stock upon quick creation for variant: ${v.colorName}`,
            user: req.user
          });
        }
      }
    }

    res.status(201).json({ success: true, product: savedProduct });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Create Product
const createProduct = async (req, res) => {
  try {
    const {
      productId,
      sku,
      name,
      slug,
      shortDescription,
      fullDescription,
      category,
      collections,
      sareeType,
      fabric,
      color,
      occasion,
      pattern,
      workType,
      sareeLength,
      blousePiece,
      blouseDetails,
      washCare,
      originalPrice,
      sellingPrice,
      stockQuantity,
      lowStockThreshold,
      tags,
      newArrival,
      bestSeller,
      featured,
      isActive
    } = req.body;

    // 1. Resolve / Auto-generate atomic base SKU
    let finalSku = sku?.trim();
    if (!finalSku || finalSku === '' || finalSku.toUpperCase().startsWith('AUTO') || finalSku.toUpperCase() === 'GEN') {
      finalSku = await getNextSKU(category);
    } else {
      finalSku = finalSku.toUpperCase();
    }

    // 2. Resolve / Auto-generate unique productId
    let finalProductId = productId?.trim();
    if (!finalProductId || finalProductId === '' || finalProductId.toUpperCase().startsWith('AUTO')) {
      finalProductId = finalSku.replace(/^GS-/, 'P');
    }

    // 3. Resolve / Auto-generate slug
    let finalSlug = slug?.trim();
    if (!finalSlug || finalSlug === '') {
      finalSlug = name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-');
    }
    const existingSlug = await Product.findOne({ slug: finalSlug });
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    const duplicate = await Product.findOne({
      $or: [{ productId: finalProductId }, { sku: finalSku }, { slug: finalSlug }]
    });

    if (duplicate) {
      let field = 'Product ID / SKU / Slug';
      if (duplicate.sku === finalSku) field = `SKU (${finalSku})`;
      else if (duplicate.productId === finalProductId) field = `Product ID (${finalProductId})`;
      else if (duplicate.slug === finalSlug) field = `Slug (${finalSlug})`;
      return res.status(400).json({
        success: false,
        message: `Product with this ${field} already exists.`
      });
    }

    const findFile = (fieldname) => {
      return req.files ? req.files.find(f => f.fieldname === fieldname) : null;
    };
    const findFiles = (fieldname) => {
      return req.files ? req.files.filter(f => f.fieldname === fieldname) : [];
    };

    // Main Cover image upload
    let coverImage = {
      url: '/images/placeholders/saree-placeholder.jpg',
      publicId: 'placeholder',
      altText: name,
      displayOrder: 0,
      isPrimary: true
    };
    let images = [];

    if (req.files) {
      const mainCover = findFile('coverImage');
      if (mainCover) {
        const uploaded = await uploadImage(mainCover, { type: 'product_main', sku: finalSku, isCover: true });
        coverImage = {
          url: uploaded.url,
          publicId: uploaded.publicId,
          altText: name,
          displayOrder: 0,
          isPrimary: true
        };
      }
      const mainImages = findFiles('images');
      for (let i = 0; i < mainImages.length; i++) {
        const file = mainImages[i];
        const uploaded = await uploadImage(file, { type: 'product_main', sku: finalSku, isCover: false, index: i + 1 });
        images.push({
          url: uploaded.url,
          publicId: uploaded.publicId,
          altText: name,
          displayOrder: i + 1,
          isPrimary: false
        });
      }
    }

    // Process Variants
    let variantsList = [];
    if (req.body.variants) {
      variantsList = typeof req.body.variants === 'string' ? JSON.parse(req.body.variants) : req.body.variants;
      
      for (let i = 0; i < variantsList.length; i++) {
        const coverKey = `variantCover_${i}`;
        const imagesKey = `variantImages_${i}`;
        const v = variantsList[i];

        const colorTitle = formatColorName(v.colorName || v.color || 'Standard');
        const colorHex = getColorHex(colorTitle);

        v.colorName = colorTitle;
        v.colorCode = colorHex;

        // Auto-assign variant SKU if missing: GS-BAN-005-1, GS-BAN-005-2
        if (!v.sku || v.sku.trim() === '' || v.sku.startsWith('AUTO') || v.sku.startsWith('temp_') || v.sku.startsWith('GS-VAR-')) {
          v.sku = generateVariantSKU(finalSku, colorTitle, i + 1);
        } else {
          v.sku = v.sku.trim().toUpperCase();
        }

        // Pricing inheritance: If useBasePricing is true or prices are omitted/match base, keep undefined
        if (v.useBasePricing === true || !v.price || Number(v.price) === Number(sellingPrice)) {
          v.price = undefined;
          v.originalPrice = undefined;
        } else {
          v.price = Number(v.price);
          v.originalPrice = v.originalPrice ? Number(v.originalPrice) : undefined;
        }

        const vCover = findFile(coverKey);
        if (vCover) {
          const uploaded = await uploadImage(vCover, { type: 'product_variant', sku: v.sku, color: v.colorName, isCover: true });
          v.coverImage = {
            url: uploaded.url,
            publicId: uploaded.publicId,
            altText: `${v.colorName} ${name}`,
            displayOrder: 0,
            isPrimary: true
          };
        } else if (v.coverImage && !isPlaceholder(v.coverImage)) {
          const url = typeof v.coverImage === 'object' ? v.coverImage.url : v.coverImage;
          const publicId = typeof v.coverImage === 'object' ? v.coverImage.publicId : (getPublicIdFromUrl(v.coverImage) || 'legacy');
          v.coverImage = {
            url,
            publicId,
            altText: typeof v.coverImage === 'object' ? (v.coverImage.altText || `${v.colorName} ${name}`) : `${v.colorName} ${name}`,
            displayOrder: 0,
            isPrimary: true
          };
        } else {
          v.coverImage = undefined;
        }

        v.images = [];
        const vImages = findFiles(imagesKey);
        for (let j = 0; j < vImages.length; j++) {
          const file = vImages[j];
          const uploaded = await uploadImage(file, { type: 'product_variant', sku: v.sku, color: v.colorName, isCover: false, index: j + 1 });
          v.images.push({
            url: uploaded.url,
            publicId: uploaded.publicId,
            altText: `${v.colorName} ${name}`,
            displayOrder: j + 1,
            isPrimary: false
          });
        }
      }
    }

    // Auto-sync Base Product Images from Color Variant #1 if no separate base images were uploaded
    if (variantsList.length > 0 && variantsList[0].coverImage && !isPlaceholder(variantsList[0].coverImage)) {
      if (isPlaceholder(coverImage) || !findFile('coverImage')) {
        coverImage = variantsList[0].coverImage;
      }
    }
    if (variantsList.length > 0 && variantsList[0].images && variantsList[0].images.length > 0) {
      if (images.length === 0 || findFiles('images').length === 0) {
        images = variantsList[0].images;
      }
    }

    let collectionsList = [];
    if (collections) {
      collectionsList = typeof collections === 'string' ? JSON.parse(collections) : collections;
    }

    const newProduct = new Product({
      productId: finalProductId,
      sku: finalSku,
      name,
      slug: finalSlug,
      shortDescription: shortDescription || '',
      fullDescription: fullDescription || '',
      category,
      collections: collectionsList,
      sareeType,
      fabric,
      color,
      occasion,
      pattern,
      workType,
      sareeLength,
      blousePiece: blousePiece === 'true' || blousePiece === true,
      blouseDetails: blouseDetails || '0.8 meters',
      washCare: washCare || 'Gentle Hand Wash',
      originalPrice: Number(originalPrice),
      sellingPrice: Number(sellingPrice),
      stockQuantity: Number(stockQuantity),
      lowStockThreshold: Number(lowStockThreshold !== undefined && lowStockThreshold !== '' ? lowStockThreshold : 2),
      coverImage,
      images,
      tags: typeof tags === 'string' ? JSON.parse(tags) : (tags || []),
      newArrival: newArrival === 'true' || newArrival === true,
      bestSeller: bestSeller === 'true' || bestSeller === true,
      featured: featured === 'true' || featured === true,
      isActive: isActive === 'true' || isActive === true,
      variants: variantsList
    });

    const savedProduct = await newProduct.save();

    if (collectionsList.length > 0) {
      await Collection.updateMany(
        { _id: { $in: collectionsList } },
        { $addToSet: { products: savedProduct._id } }
      );
    }

    // Create Activity Audit Log for Product Creation
    await logActivity({
      action: 'PRODUCT_CREATED',
      module: 'PRODUCTS',
      entityType: 'Product',
      entityId: savedProduct._id,
      productId: savedProduct._id,
      productName: savedProduct.name,
      sku: savedProduct.sku,
      newValue: {
        sellingPrice: savedProduct.sellingPrice,
        stockQuantity: savedProduct.stockQuantity,
        variantsCount: savedProduct.variants?.length || 0,
        fabric: savedProduct.fabric,
        sareeType: savedProduct.sareeType
      },
      actionType: 'Creation',
      reason: `New product created: ${savedProduct.name} (${savedProduct.sku})`,
      user: req.user
    });

    // Log initial stock for each variant
    if (savedProduct.variants && savedProduct.variants.length > 0) {
      for (const v of savedProduct.variants) {
        if (v.stockQuantity > 0) {
          await logActivity({
            action: 'STOCK_RESTOCKED',
            module: 'INVENTORY',
            entityType: 'Product',
            entityId: savedProduct._id,
            productId: savedProduct._id,
            productName: savedProduct.name,
            variantId: v._id,
            variantColor: v.colorName,
            sku: v.sku,
            quantityChange: v.stockQuantity,
            previousStock: 0,
            newStock: v.stockQuantity,
            actionType: 'Restock',
            reason: `Initial stock upon creation for variant: ${v.colorName}`,
            user: req.user
          });
        }
      }
    }

    res.status(201).json({ success: true, product: savedProduct });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Update Product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const oldCollections = product.collections.map(c => c.toString());

    const fieldsToUpdate = [
      'name', 'slug', 'shortDescription', 'fullDescription',
      'category', 'sareeType', 'fabric', 'color', 'occasion',
      'pattern', 'workType', 'sareeLength', 'blouseDetails', 'washCare'
    ];

    fieldsToUpdate.forEach(field => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    if (req.body.productId) product.productId = req.body.productId;
    if (req.body.sku) product.sku = req.body.sku;

    if (req.body.originalPrice) product.originalPrice = Number(req.body.originalPrice);
    if (req.body.sellingPrice) product.sellingPrice = Number(req.body.sellingPrice);
    if (req.body.stockQuantity !== undefined) product.stockQuantity = Number(req.body.stockQuantity);
    if (req.body.lowStockThreshold !== undefined) product.lowStockThreshold = Number(req.body.lowStockThreshold);

    if (req.body.blousePiece !== undefined) {
      product.blousePiece = req.body.blousePiece === 'true' || req.body.blousePiece === true;
    }
    if (req.body.newArrival !== undefined) {
      product.newArrival = req.body.newArrival === 'true' || req.body.newArrival === true;
    }
    if (req.body.bestSeller !== undefined) {
      product.bestSeller = req.body.bestSeller === 'true' || req.body.bestSeller === true;
    }
    if (req.body.featured !== undefined) {
      product.featured = req.body.featured === 'true' || req.body.featured === true;
    }
    if (req.body.isActive !== undefined) {
      product.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }

    if (req.body.tags) {
      product.tags = typeof req.body.tags === 'string' ? JSON.parse(req.body.tags) : req.body.tags;
    }

    const findFile = (fieldname) => {
      return req.files ? req.files.find(f => f.fieldname === fieldname) : null;
    };
    const findFiles = (fieldname) => {
      return req.files ? req.files.filter(f => f.fieldname === fieldname) : [];
    };

    const sku = product.sku;
    const name = product.name;

    // Main images uploading
    if (req.files) {
      const mainCover = findFile('coverImage');
      if (mainCover) {
        if (product.coverImage && !isPlaceholder(product.coverImage)) {
          await deleteImage(product.coverImage);
        }
        const uploaded = await uploadImage(mainCover, { type: 'product_main', sku, isCover: true });
        product.coverImage = {
          url: uploaded.url,
          publicId: uploaded.publicId,
          altText: name,
          displayOrder: 0,
          isPrimary: true
        };
      }
      const mainImages = findFiles('images');
      for (let i = 0; i < mainImages.length; i++) {
        const file = mainImages[i];
        const uploaded = await uploadImage(file, { type: 'product_main', sku, isCover: false, index: product.images.length + i + 1 });
        product.images.push({
          url: uploaded.url,
          publicId: uploaded.publicId,
          altText: name,
          displayOrder: product.images.length + 1,
          isPrimary: false
        });
      }
    }

    // Process Color Variants update
    if (req.body.variants) {
      const newVariantsList = typeof req.body.variants === 'string' ? JSON.parse(req.body.variants) : req.body.variants;

      for (let i = 0; i < newVariantsList.length; i++) {
        const v = newVariantsList[i];
        const coverKey = `variantCover_${i}`;
        const imagesKey = `variantImages_${i}`;

        const colorTitle = formatColorName(v.colorName || v.color || 'Standard');
        const colorHex = getColorHex(colorTitle);

        v.colorName = colorTitle;
        v.colorCode = colorHex;

        // Auto-assign variant SKU if missing: GS-BAN-005-1, GS-BAN-005-2
        if (!v.sku || v.sku.trim() === '' || v.sku.startsWith('AUTO') || v.sku.startsWith('temp_') || v.sku.startsWith('GS-VAR-')) {
          v.sku = generateVariantSKU(product.sku, colorTitle, i + 1);
        } else {
          v.sku = v.sku.trim().toUpperCase();
        }

        // Pricing inheritance
        if (v.useBasePricing === true || !v.price || Number(v.price) === Number(product.sellingPrice)) {
          v.price = undefined;
          v.originalPrice = undefined;
        } else {
          v.price = Number(v.price);
          v.originalPrice = v.originalPrice ? Number(v.originalPrice) : undefined;
        }

        // Cover file
        const vCover = findFile(coverKey);
        if (vCover) {
          if (v.coverImage && !isPlaceholder(v.coverImage)) {
            await deleteImage(v.coverImage);
          }
          const uploaded = await uploadImage(vCover, { type: 'product_variant', sku: v.sku, color: v.colorName, isCover: true });
          v.coverImage = {
            url: uploaded.url,
            publicId: uploaded.publicId,
            altText: `${v.colorName} ${name}`,
            displayOrder: 0,
            isPrimary: true
          };
        } else if (v.coverImage && !isPlaceholder(v.coverImage)) {
          // Ensure existing cover conforms to structured object
          const url = typeof v.coverImage === 'object' ? v.coverImage.url : v.coverImage;
          const publicId = typeof v.coverImage === 'object' ? v.coverImage.publicId : (getPublicIdFromUrl(v.coverImage) || 'legacy');
          v.coverImage = {
            url,
            publicId,
            altText: typeof v.coverImage === 'object' ? (v.coverImage.altText || `${v.colorName} ${name}`) : `${v.colorName} ${name}`,
            displayOrder: 0,
            isPrimary: true
          };
        } else {
          v.coverImage = undefined;
        }

        // Gallery files
        if (!v.images) v.images = [];
        
        // Ensure existing gallery images conform to structured object
        v.images = v.images.map((img, idx) => {
          const url = typeof img === 'object' ? img.url : img;
          const publicId = typeof img === 'object' ? img.publicId : (getPublicIdFromUrl(img) || 'legacy');
          const altText = typeof img === 'object' ? img.altText : `${v.colorName} ${name}`;
          const isPrimary = typeof img === 'object' ? !!img.isPrimary : false;
          return {
            url,
            publicId,
            altText,
            displayOrder: idx + 1,
            isPrimary
          };
        });

        const vImages = findFiles(imagesKey);
        for (let j = 0; j < vImages.length; j++) {
          const file = vImages[j];
          const uploaded = await uploadImage(file, { type: 'product_variant', sku, color: v.colorName, isCover: false, index: v.images.length + j + 1 });
          v.images.push({
            url: uploaded.url,
            publicId: uploaded.publicId,
            altText: `${v.colorName} ${name}`,
            displayOrder: v.images.length + 1,
            isPrimary: false
          });
        }

        // Deleted images inside this variant
        const deletedKey = `deletedVariantImages_${i}`;
        if (req.body[deletedKey]) {
          const delList = typeof req.body[deletedKey] === 'string' ? JSON.parse(req.body[deletedKey]) : req.body[deletedKey];
          for (const imgInfo of delList) {
            await deleteImage(imgInfo);
            
            const delUrl = typeof imgInfo === 'object' ? imgInfo.url : imgInfo;
            v.images = v.images.filter(img => {
              const currentUrl = typeof img === 'object' ? img.url : img;
              return currentUrl !== delUrl;
            });
          }
          // Recompute positions
          v.images.forEach((img, idx) => {
            img.displayOrder = idx + 1;
          });
        }
      }

      product.variants = newVariantsList;
    }

    // Auto-sync Base Product Images from Color Variant #1 if no separate base images were uploaded
    if (product.variants && product.variants.length > 0 && product.variants[0].coverImage && !isPlaceholder(product.variants[0].coverImage)) {
      if (isPlaceholder(product.coverImage) || !findFile('coverImage')) {
        product.coverImage = product.variants[0].coverImage;
      }
    }
    if (product.variants && product.variants.length > 0 && product.variants[0].images && product.variants[0].images.length > 0) {
      if (!product.images || product.images.length === 0 || findFiles('images').length === 0) {
        product.images = product.variants[0].images;
      }
    }

    // Allow deleting specific gallery images
    if (req.body.deletedImages) {
      const deletedImagesList = typeof req.body.deletedImages === 'string'
        ? JSON.parse(req.body.deletedImages)
        : req.body.deletedImages;

      for (const imgInfo of deletedImagesList) {
        await deleteImage(imgInfo);
        const delUrl = typeof imgInfo === 'object' ? imgInfo.url : imgInfo;
        product.images = product.images.filter(img => {
          const currentUrl = typeof img === 'object' ? img.url : img;
          return currentUrl !== delUrl;
        });
      }
    }

    // Re-ordering gallery images
    if (req.body.reorderedImages) {
      const reorderedList = typeof req.body.reorderedImages === 'string'
        ? JSON.parse(req.body.reorderedImages)
        : req.body.reorderedImages;

      product.images = reorderedList.map((img, idx) => {
        const url = typeof img === 'object' ? img.url : img;
        const publicId = typeof img === 'object' ? img.publicId : (getPublicIdFromUrl(img) || 'legacy');
        const altText = typeof img === 'object' ? img.altText : name;
        const isPrimary = typeof img === 'object' ? !!img.isPrimary : false;
        return {
          url,
          publicId,
          altText,
          displayOrder: idx + 1,
          isPrimary
        };
      });
    } else {
      // Re-sort displayOrder for remaining base gallery images
      product.images.forEach((img, idx) => {
        if (typeof img === 'object') {
          img.displayOrder = idx + 1;
        }
      });
    }

    // Collections
    if (req.body.collections) {
      const newCollections = typeof req.body.collections === 'string'
        ? JSON.parse(req.body.collections)
        : req.body.collections;

      product.collections = newCollections;

      const removedCollections = oldCollections.filter(c => !newCollections.includes(c));
      if (removedCollections.length > 0) {
        await Collection.updateMany(
          { _id: { $in: removedCollections } },
          { $pull: { products: product._id } }
        );
      }

      const addedCollections = newCollections.filter(c => !oldCollections.includes(c));
      if (addedCollections.length > 0) {
        await Collection.updateMany(
          { _id: { $in: addedCollections } },
          { $addToSet: { products: product._id } }
        );
      }
    }

    const prevPrice = product.sellingPrice;
    const prevStatus = product.isActive;
    const updatedProduct = await product.save();

    // Create Activity Audit Log for Product Update
    await logActivity({
      action: 'PRODUCT_UPDATED',
      module: 'PRODUCTS',
      entityType: 'Product',
      entityId: updatedProduct._id,
      productId: updatedProduct._id,
      productName: updatedProduct.name,
      sku: updatedProduct.sku,
      previousValue: {
        sellingPrice: prevPrice,
        isActive: prevStatus
      },
      newValue: {
        sellingPrice: updatedProduct.sellingPrice,
        isActive: updatedProduct.isActive,
        stockQuantity: updatedProduct.stockQuantity
      },
      actionType: prevPrice !== updatedProduct.sellingPrice ? 'Price Change' : (prevStatus !== updatedProduct.isActive ? 'Status Change' : 'General Update'),
      reason: `Product updated: ${updatedProduct.name}`,
      user: req.user
    });

    res.json({ success: true, product: updatedProduct });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Delete Product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Delete base images safely
    if (product.coverImage && !isPlaceholder(product.coverImage)) {
      await deleteImage(product.coverImage);
    }
    for (const img of product.images) {
      if (img && !isPlaceholder(img)) {
        await deleteImage(img);
      }
    }

    // Delete variant images safely
    if (product.variants && product.variants.length > 0) {
      for (const variant of product.variants) {
        if (variant.coverImage && !isPlaceholder(variant.coverImage)) {
          await deleteImage(variant.coverImage);
        }
        for (const img of variant.images) {
          if (img && !isPlaceholder(img)) {
            await deleteImage(img);
          }
        }
      }
    }

    await Collection.updateMany(
      { products: product._id },
      { $pull: { products: product._id } }
    );

    await Review.deleteMany({ product: product._id });
    await Product.findByIdAndDelete(id);

    // Create Activity Audit Log for Product Deletion
    await logActivity({
      action: 'PRODUCT_DELETED',
      module: 'PRODUCTS',
      entityType: 'Product',
      entityId: product._id,
      productId: product._id,
      productName: product.name,
      sku: product.sku,
      actionType: 'Deletion',
      reason: `Product deleted: ${product.name} (${product.sku})`,
      user: req.user
    });

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Add review
const addProductReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const { id } = req.params;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const alreadyReviewed = await Review.findOne({ user: req.user._id, product: id });
    if (alreadyReviewed) {
      return res.status(400).json({ success: false, message: 'Product already reviewed by you' });
    }

    const review = await Review.create({
      user: req.user._id,
      product: id,
      rating: Number(rating),
      comment
    });

    const reviews = await Review.find({ product: id });
    product.reviewsCount = reviews.length;
    product.ratings = reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;

    await product.save();

    res.status(201).json({ success: true, message: 'Review added successfully', review });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get similar products for a given product ID or slug
const getSimilarProducts = async (req, res) => {
  try {
    const { id, key } = req.params;
    const rawIdentifier = id || key;
    if (!rawIdentifier) return res.json({ success: true, count: 0, products: [] });

    const identifier = decodeURIComponent(rawIdentifier).trim();
    const slugKey = identifier.replace(/\s+/g, '-').toLowerCase();

    // 1. Find target product
    let targetProduct;
    if (mongoose.Types.ObjectId.isValid(identifier)) {
      targetProduct = await Product.findById(identifier);
    }
    if (!targetProduct) {
      targetProduct = await Product.findOne({
        $or: [
          { slug: identifier },
          { slug: slugKey },
          { productId: identifier },
          { name: { $regex: `^${identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }
        ]
      });
    }

    if (!targetProduct) {
      return res.json({ success: true, count: 0, products: [] });
    }

    // 2. Fetch candidate active products excluding current product and quick POS products
    const candidates = await Product.find({
      _id: { $ne: targetProduct._id },
      isActive: true,
      isQuickProduct: { $ne: true },
      showOnWebsite: { $ne: false }
    })
      .populate('category', 'name slug')
      .populate('collections', 'name slug')
      .lean();

    if (!candidates || candidates.length === 0) {
      return res.json({ success: true, count: 0, products: [] });
    }

    // 3. Compute similarity score
    const targetCatId = targetProduct.category ? targetProduct.category.toString() : null;
    const targetCollIds = (targetProduct.collections || []).map(c => c.toString());
    const targetPrice = targetProduct.sellingPrice || 0;
    const targetFabric = (targetProduct.fabric || '').toLowerCase();
    const targetSareeType = (targetProduct.sareeType || '').toLowerCase();
    const targetOccasion = (targetProduct.occasion || '').toLowerCase();
    const targetColor = (targetProduct.color || '').toLowerCase();

    const scoredCandidates = candidates.map(prod => {
      let score = 0;

      // Same Category (High Priority = 5 points)
      const candidateCatId = prod.category?._id ? prod.category._id.toString() : (prod.category ? prod.category.toString() : null);
      if (targetCatId && candidateCatId && targetCatId === candidateCatId) {
        score += 5;
      }

      // Same Saree Type (High Priority = 4 points)
      const candSareeType = (prod.sareeType || '').toLowerCase();
      if (targetSareeType && candSareeType && (targetSareeType === candSareeType || targetSareeType.includes(candSareeType) || candSareeType.includes(targetSareeType))) {
        score += 4;
      }

      // Same Fabric (High Priority = 4 points)
      const candFabric = (prod.fabric || '').toLowerCase();
      if (targetFabric && candFabric && (targetFabric === candFabric || targetFabric.includes(candFabric) || candFabric.includes(targetFabric))) {
        score += 4;
      }

      // Same Collection (Medium Priority = 2 points per matching collection)
      const candCollIds = (prod.collections || []).map(c => c._id ? c._id.toString() : c.toString());
      const hasSharedCollection = targetCollIds.some(cid => candCollIds.includes(cid));
      if (hasSharedCollection) {
        score += 2;
      }

      // Same Occasion (Medium Priority = 2 points)
      const candOccasion = (prod.occasion || '').toLowerCase();
      if (targetOccasion && candOccasion && (targetOccasion === candOccasion || targetOccasion.includes(candOccasion) || candOccasion.includes(targetOccasion))) {
        score += 2;
      }

      // Similar Color (1 point)
      const candColor = (prod.color || '').toLowerCase();
      if (targetColor && candColor && (targetColor === candColor || targetColor.includes(candColor) || candColor.includes(targetColor))) {
        score += 1;
      }

      // Similar Price Range (Lower Priority = 1 point if within 30%)
      const candPrice = prod.sellingPrice || 0;
      if (targetPrice > 0 && candPrice > 0) {
        const priceDiff = Math.abs(candPrice - targetPrice) / targetPrice;
        if (priceDiff <= 0.3) {
          score += 1;
        }
      }

      return { ...prod, score };
    });

    // 4. Sort by score descending (if scores are equal, sort by newest createdAt)
    scoredCandidates.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    // 5. Paginate results
    const limit = parseInt(req.query.limit) || 4;
    const page = parseInt(req.query.page) || 1;
    const offset = req.query.offset !== undefined ? parseInt(req.query.offset) : (page - 1) * limit;

    const total = scoredCandidates.length;
    const paginatedProducts = scoredCandidates.slice(offset, offset + limit);
    const hasMore = (offset + limit) < total;

    return res.json({
      success: true,
      count: paginatedProducts.length,
      total,
      hasMore,
      page,
      limit,
      products: paginatedProducts
    });
  } catch (error) {
    console.error('Error fetching similar products:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching similar products' });
  }
};

module.exports = {
  getProducts,
  getProductBySlugOrId,
  getNextSkuPreview,
  createProduct,
  createQuickProduct,
  updateProduct,
  deleteProduct,
  addProductReview,
  getSimilarProducts
};
