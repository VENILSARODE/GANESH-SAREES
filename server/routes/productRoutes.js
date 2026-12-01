const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductBySlugOrId,
  getNextSkuPreview,
  createProduct,
  createQuickProduct,
  updateProduct,
  deleteProduct,
  addProductReview,
  getSimilarProducts
} = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.route('/')
  .get(getProducts)
  .post(
    protect,
    adminOnly,
    upload.any(),
    createProduct
  );

router.post('/quick-add', protect, adminOnly, createQuickProduct);

router.get('/next-sku', protect, adminOnly, getNextSkuPreview);

router.route('/:id/similar')
  .get(getSimilarProducts);

router.route('/slug/:key/similar')
  .get(getSimilarProducts);

router.route('/:id')
  .put(
    protect,
    adminOnly,
    upload.any(),
    updateProduct
  )
  .delete(protect, adminOnly, deleteProduct);

router.route('/slug/:key')
  .get(getProductBySlugOrId);

router.route('/:id/reviews')
  .post(protect, addProductReview);

module.exports = router;
