const express = require('express');
const router = express.Router();
const {
  getCollections,
  getCollectionBySlug,
  createCollection,
  updateCollection,
  deleteCollection
} = require('../controllers/collectionController');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.route('/')
  .get(getCollections)
  .post(
    protect,
    adminOnly,
    upload.fields([
      { name: 'collectionCover', maxCount: 1 },
      { name: 'collectionBanner', maxCount: 1 }
    ]),
    createCollection
  );

router.route('/:id')
  .put(
    protect,
    adminOnly,
    upload.fields([
      { name: 'collectionCover', maxCount: 1 },
      { name: 'collectionBanner', maxCount: 1 }
    ]),
    updateCollection
  )
  .delete(protect, adminOnly, deleteCollection);

router.route('/slug/:slug')
  .get(getCollectionBySlug);

module.exports = router;
