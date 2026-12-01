const Banner = require('../models/Banner');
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

const getBanners = async (req, res) => {
  try {
    const { isActive } = req.query;
    const query = {};
    if (isActive !== undefined && isActive !== 'all') {
      query.isActive = isActive === 'true';
    }

    const banners = await Banner.find(query).sort({ displayOrder: 1, createdAt: -1 });
    res.json({ success: true, banners });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createBanner = async (req, res) => {
  try {
    const { heading, subtitle, ctaText, ctaLink, displayOrder, isActive } = req.body;

    let desktopImage = '/images/placeholders/banner-desktop.jpg';
    let mobileImage = '/images/placeholders/banner-mobile.jpg';

    if (req.files) {
      if (req.files.bannerDesktop && req.files.bannerDesktop[0]) {
        desktopImage = await uploadImage(req.files.bannerDesktop[0], { type: 'homepage_desktop' });
      }
      if (req.files.bannerMobile && req.files.bannerMobile[0]) {
        mobileImage = await uploadImage(req.files.bannerMobile[0], { type: 'homepage_mobile' });
      }
    }

    const banner = new Banner({
      desktopImage,
      mobileImage,
      heading,
      subtitle,
      ctaText,
      ctaLink,
      displayOrder: Number(displayOrder || 0),
      isActive: isActive === 'true' || isActive === true
    });

    const savedBanner = await banner.save();

    await logActivity({
      action: 'BANNER_CREATED',
      module: 'BANNERS',
      entityType: 'Banner',
      entityId: savedBanner._id,
      newValue: { heading: savedBanner.heading, subtitle: savedBanner.subtitle, isActive: savedBanner.isActive },
      actionType: 'Creation',
      reason: `Banner created: ${savedBanner.heading || 'Promo Banner'}`,
      user: req.user
    });

    res.status(201).json({ success: true, banner: savedBanner });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const { heading, subtitle, ctaText, ctaLink, displayOrder, isActive } = req.body;

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Banner not found' });
    }

    const prevHeading = banner.heading;

    if (heading !== undefined) banner.heading = heading;
    if (subtitle !== undefined) banner.subtitle = subtitle;
    if (ctaText !== undefined) banner.ctaText = ctaText;
    if (ctaLink !== undefined) banner.ctaLink = ctaLink;
    if (displayOrder !== undefined) banner.displayOrder = Number(displayOrder);
    if (isActive !== undefined) banner.isActive = isActive === 'true' || isActive === true;

    if (req.files) {
      if (req.files.bannerDesktop && req.files.bannerDesktop[0]) {
        if (banner.desktopImage && !isPlaceholder(banner.desktopImage)) {
          await deleteImage(banner.desktopImage);
        }
        banner.desktopImage = await uploadImage(req.files.bannerDesktop[0], { type: 'homepage_desktop' });
      }
      if (req.files.bannerMobile && req.files.bannerMobile[0]) {
        if (banner.mobileImage && !isPlaceholder(banner.mobileImage)) {
          await deleteImage(banner.mobileImage);
        }
        banner.mobileImage = await uploadImage(req.files.bannerMobile[0], { type: 'homepage_mobile' });
      }
    }

    const updatedBanner = await banner.save();

    await logActivity({
      action: 'BANNER_UPDATED',
      module: 'BANNERS',
      entityType: 'Banner',
      entityId: updatedBanner._id,
      previousValue: { heading: prevHeading },
      newValue: { heading: updatedBanner.heading, isActive: updatedBanner.isActive },
      actionType: 'General Update',
      reason: `Banner updated: ${updatedBanner.heading || 'Promo Banner'}`,
      user: req.user
    });

    res.json({ success: true, banner: updatedBanner });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Banner not found' });
    }

    // Delete static files
    if (banner.desktopImage && !isPlaceholder(banner.desktopImage)) {
      await deleteImage(banner.desktopImage);
    }
    if (banner.mobileImage && !isPlaceholder(banner.mobileImage)) {
      await deleteImage(banner.mobileImage);
    }

    await Banner.findByIdAndDelete(id);

    await logActivity({
      action: 'BANNER_DELETED',
      module: 'BANNERS',
      entityType: 'Banner',
      entityId: banner._id,
      actionType: 'Deletion',
      reason: `Banner deleted: ${banner.heading || 'Promo Banner'}`,
      user: req.user
    });

    res.json({ success: true, message: 'Banner deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getBanners,
  createBanner,
  updateBanner,
  deleteBanner
};
