const Setting = require('../models/Setting');
const { logActivity } = require('../utils/auditLogger');

// @desc    Get store settings (public)
// @route   GET /api/settings
// @access  Public
const getSettings = async (req, res) => {
  try {
    const settings = await Setting.getSettings();
    res.json({
      success: true,
      settings: {
        onlineSellingEnabled: settings.onlineSellingEnabled,
        showProductPrice: settings.showProductPrice !== false,
        storeName: settings.storeName,
        storeAddress: settings.storeAddress,
        storePhone: settings.storePhone,
        storeEmail: settings.storeEmail,
        storeWhatsApp: settings.storeWhatsApp,
        googleMapsUrl: settings.googleMapsUrl
      }
    });
  } catch (error) {
    console.error('Error fetching store settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch store settings'
    });
  }
};

// @desc    Update store settings (admin only)
// @route   PUT /api/settings
// @access  Private/Admin
const updateSettings = async (req, res) => {
  try {
    const {
      onlineSellingEnabled,
      showProductPrice,
      storeName,
      storeAddress,
      storePhone,
      storeEmail,
      storeWhatsApp,
      googleMapsUrl
    } = req.body;

    let settings = await Setting.findOne();
    if (!settings) {
      settings = new Setting();
    }

    if (onlineSellingEnabled !== undefined) settings.onlineSellingEnabled = Boolean(onlineSellingEnabled);
    if (showProductPrice !== undefined) settings.showProductPrice = Boolean(showProductPrice);
    if (storeName !== undefined) settings.storeName = storeName;
    if (storeAddress !== undefined) settings.storeAddress = storeAddress;
    if (storePhone !== undefined) settings.storePhone = storePhone;
    if (storeEmail !== undefined) settings.storeEmail = storeEmail;
    if (storeWhatsApp !== undefined) settings.storeWhatsApp = storeWhatsApp;
    if (googleMapsUrl !== undefined) settings.googleMapsUrl = googleMapsUrl;

    await settings.save();

    await logActivity({
      action: 'SETTINGS_UPDATED',
      module: 'SETTINGS',
      entityType: 'Setting',
      entityId: settings._id,
      newValue: {
        onlineSellingEnabled: settings.onlineSellingEnabled,
        showProductPrice: settings.showProductPrice,
        storeName: settings.storeName,
        storePhone: settings.storePhone
      },
      actionType: 'General Update',
      reason: `Store settings updated (Online Mode: ${settings.onlineSellingEnabled ? 'Enabled' : 'Disabled'}, Show Price: ${settings.showProductPrice ? 'Yes' : 'No'})`,
      user: req.user
    });

    res.json({
      success: true,
      message: 'Store settings updated successfully',
      settings: {
        onlineSellingEnabled: settings.onlineSellingEnabled,
        showProductPrice: settings.showProductPrice !== false,
        storeName: settings.storeName,
        storeAddress: settings.storeAddress,
        storePhone: settings.storePhone,
        storeEmail: settings.storeEmail,
        storeWhatsApp: settings.storeWhatsApp,
        googleMapsUrl: settings.googleMapsUrl
      }
    });
  } catch (error) {
    console.error('Error updating store settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update store settings'
    });
  }
};

module.exports = {
  getSettings,
  updateSettings
};
