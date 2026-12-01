const express = require('express');
const router = express.Router();
const {
  getBanners,
  createBanner,
  updateBanner,
  deleteBanner
} = require('../controllers/bannerController');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.route('/')
  .get(getBanners)
  .post(
    protect,
    adminOnly,
    upload.fields([
      { name: 'bannerDesktop', maxCount: 1 },
      { name: 'bannerMobile', maxCount: 1 }
    ]),
    createBanner
  );

router.route('/:id')
  .put(
    protect,
    adminOnly,
    upload.fields([
      { name: 'bannerDesktop', maxCount: 1 },
      { name: 'bannerMobile', maxCount: 1 }
    ]),
    updateBanner
  )
  .delete(protect, adminOnly, deleteBanner);

module.exports = router;
