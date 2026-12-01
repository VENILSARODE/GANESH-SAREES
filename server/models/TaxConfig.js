const mongoose = require('mongoose');

const TaxConfigSchema = new mongoose.Schema({
  gstEnabled: {
    type: Boolean,
    default: true
  },
  gstin: {
    type: String,
    default: '29ABCDE1234F1Z5',
    trim: true
  },
  businessName: {
    type: String,
    default: 'Ganesh Sarees',
    trim: true
  },
  businessState: {
    type: String,
    default: 'Karnataka',
    trim: true
  },
  businessStateCode: {
    type: String,
    default: '29',
    trim: true
  },
  defaultGstRate: {
    type: Number,
    default: 5,
    min: 0
  },
  cgstRate: {
    type: Number,
    default: 2.5,
    min: 0
  },
  sgstRate: {
    type: Number,
    default: 2.5,
    min: 0
  },
  igstRate: {
    type: Number,
    default: 5,
    min: 0
  },
  defaultHsn: {
    type: String,
    default: '5007',
    trim: true
  },
  taxMode: {
    type: String,
    enum: ['inclusive'],
    default: 'inclusive'
  }
}, { timestamps: true });

// Static helper to get or auto-create the singleton tax configuration document
TaxConfigSchema.statics.getConfig = async function () {
  let config = await this.findOne();
  if (!config) {
    config = await this.create({
      gstEnabled: true,
      gstin: '29ABCDE1234F1Z5',
      businessName: 'Ganesh Sarees',
      businessState: 'Karnataka',
      businessStateCode: '29',
      defaultGstRate: 5,
      cgstRate: 2.5,
      sgstRate: 2.5,
      igstRate: 5,
      defaultHsn: '5007',
      taxMode: 'inclusive'
    });
  }
  return config;
};

module.exports = mongoose.model('TaxConfig', TaxConfigSchema);
