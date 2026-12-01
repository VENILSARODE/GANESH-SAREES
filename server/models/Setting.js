const mongoose = require('mongoose');

const SettingSchema = new mongoose.Schema({
  onlineSellingEnabled: {
    type: Boolean,
    default: false // Offline Catalogue Mode by default
  },
  showProductPrice: {
    type: Boolean,
    default: true // Show product prices by default
  },
  storeName: {
    type: String,
    default: 'Ganesh Sarees'
  },
  storeAddress: {
    type: String,
    default: 'Ganesh Sarees Palace, Main Bazar, Chandni Chowk, New Delhi, 110006, India'
  },
  storePhone: {
    type: String,
    default: '+91 98765 43210'
  },
  storeEmail: {
    type: String,
    default: 'support@ganeshsarees.com'
  },
  storeWhatsApp: {
    type: String,
    default: '+919876543210'
  },
  googleMapsUrl: {
    type: String,
    default: 'https://maps.google.com/?q=Chandni+Chowk+Delhi'
  }
}, { timestamps: true });

// Static helper to get or auto-create the singleton settings document
SettingSchema.statics.getSettings = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({
      onlineSellingEnabled: false,
      showProductPrice: true,
      storeName: 'Ganesh Sarees',
      storeAddress: 'Ganesh Sarees Palace, Main Bazar, Chandni Chowk, New Delhi, 110006, India',
      storePhone: '+91 98765 43210',
      storeEmail: 'support@ganeshsarees.com',
      storeWhatsApp: '+919876543210',
      googleMapsUrl: 'https://maps.google.com/?q=Chandni+Chowk+Delhi'
    });
  }
  return settings;
};

module.exports = mongoose.model('Setting', SettingSchema);
