const express = require('express');
const router = express.Router();
const {
  getMediaFolders,
  getMediaAssets,
  getMediaReferencesReport,
  deleteMediaAsset
} = require('../controllers/mediaController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect);
router.use(adminOnly);

router.get('/folders', getMediaFolders);
router.get('/assets', getMediaAssets);
router.get('/references', getMediaReferencesReport);
router.delete('/assets', deleteMediaAsset);

module.exports = router;
