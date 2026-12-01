const Category = require('../models/Category');
const Product = require('../models/Product');
const { uploadImage, deleteImage } = require('../services/uploadService');
const { deriveCategoryCode } = require('../services/skuService');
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

const getCategories = async (req, res) => {
  try {
    const { isActive } = req.query;
    const query = {};
    if (isActive !== undefined && isActive !== 'all') {
      query.isActive = isActive === 'true';
    }

    const categories = await Category.find(query).sort({ displayOrder: 1, name: 1 });
    res.json({ success: true, categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, slug, code, description, displayOrder, isActive } = req.body;

    // Resolve and sanitize category code
    const resolvedCode = (code || deriveCategoryCode(name)).toString().trim().toUpperCase();

    const exists = await Category.findOne({
      $or: [
        { name: name?.trim() },
        { slug: slug?.trim() },
        { code: resolvedCode }
      ]
    });

    if (exists) {
      let field = 'name';
      if (exists.code === resolvedCode) field = `Category Code (${resolvedCode})`;
      else if (exists.slug === slug) field = 'slug';
      return res.status(400).json({
        success: false,
        message: `Category with this ${field} already exists.`
      });
    }

    let image = '/images/placeholders/category-placeholder.jpg';
    if (req.file) {
      image = await uploadImage(req.file, { type: 'category', slug });
    }

    const category = new Category({
      name: name?.trim(),
      code: resolvedCode,
      slug: slug?.trim(),
      description,
      image,
      displayOrder: Number(displayOrder || 0),
      isActive: isActive === 'true' || isActive === true
    });

    const savedCategory = await category.save();

    await logActivity({
      action: 'CATEGORY_CREATED',
      module: 'CATEGORIES',
      entityType: 'Category',
      entityId: savedCategory._id,
      newValue: { name: savedCategory.name, code: savedCategory.code, slug: savedCategory.slug },
      actionType: 'Creation',
      reason: `Category created: ${savedCategory.name} (${savedCategory.code})`,
      user: req.user
    });

    res.status(201).json({ success: true, category: savedCategory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, code, description, displayOrder, isActive } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const prevName = category.name;
    const prevCode = category.code;

    if (code) {
      const formattedCode = code.toString().trim().toUpperCase();
      const codeDuplicate = await Category.findOne({ _id: { $ne: id }, code: formattedCode });
      if (codeDuplicate) {
        return res.status(400).json({
          success: false,
          message: `Category code "${formattedCode}" is already in use by category "${codeDuplicate.name}".`
        });
      }
      category.code = formattedCode;
    }

    if (name) category.name = name.trim();
    if (slug) category.slug = slug.trim();
    if (description !== undefined) category.description = description;
    if (displayOrder !== undefined) category.displayOrder = Number(displayOrder);
    if (isActive !== undefined) category.isActive = isActive === 'true' || isActive === true;

    if (req.file) {
      if (category.image && !isPlaceholder(category.image)) {
        await deleteImage(category.image);
      }
      category.image = await uploadImage(req.file, { type: 'category', slug: slug || category.slug });
    }

    const updatedCategory = await category.save();

    await logActivity({
      action: 'CATEGORY_UPDATED',
      module: 'CATEGORIES',
      entityType: 'Category',
      entityId: updatedCategory._id,
      previousValue: { name: prevName, code: prevCode },
      newValue: { name: updatedCategory.name, code: updatedCategory.code, isActive: updatedCategory.isActive },
      actionType: 'General Update',
      reason: `Category updated: ${updatedCategory.name}`,
      user: req.user
    });

    res.json({ success: true, category: updatedCategory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if any product is using this category
    const productsUsingCategory = await Product.countDocuments({ category: id });
    if (productsUsingCategory > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It is associated with ${productsUsingCategory} product(s).`
      });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (category.image && !isPlaceholder(category.image)) {
      await deleteImage(category.image);
    }

    await Category.findByIdAndDelete(id);

    await logActivity({
      action: 'CATEGORY_DELETED',
      module: 'CATEGORIES',
      entityType: 'Category',
      entityId: category._id,
      actionType: 'Deletion',
      reason: `Category deleted: ${category.name}`,
      user: req.user
    });

    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
};
