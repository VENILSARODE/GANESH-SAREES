const express = require('express');
const router = express.Router();
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.route('/')
  .get(getCategories)
  .post(protect, adminOnly, upload.single('categoryImage'), createCategory);

router.route('/:id')
  .put(protect, adminOnly, upload.single('categoryImage'), updateCategory)
  .delete(protect, adminOnly, deleteCategory);

module.exports = router;
