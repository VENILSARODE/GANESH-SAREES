const cloudinary = require('../config/cloudinary');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Collection = require('../models/Collection');
const Banner = require('../models/Banner');
const { getPublicIdFromUrl } = require('../services/uploadService');

// Helper to extract public ID from mixed image fields
const extractPublicId = (img) => {
  if (!img) return null;
  if (typeof img === 'string') {
    return getPublicIdFromUrl(img);
  }
  if (typeof img === 'object' && img.publicId) {
    return img.publicId;
  }
  if (typeof img === 'object' && img.url) {
    return getPublicIdFromUrl(img.url);
  }
  return null;
};

// @desc    Get Cloudinary folders list
// @route   GET /api/media/folders
const getMediaFolders = async (req, res) => {
  try {
    const { folder = 'ganesh-sarees' } = req.query;

    const result = await cloudinary.api.sub_folders(folder);
    res.json({
      success: true,
      folders: result.folders || []
    });
  } catch (error) {
    // If folder doesn't exist yet or has no subfolders
    if (error.http_code === 404) {
      return res.json({ success: true, folders: [] });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Cloudinary assets in folder
// @route   GET /api/media/assets
const getMediaAssets = async (req, res) => {
  try {
    const { 
      folder = 'ganesh-sarees', 
      nextCursor = null, 
      search = '' 
    } = req.query;

    const options = {
      type: 'upload',
      max_results: 24,
    };

    if (nextCursor) {
      options.next_cursor = nextCursor;
    }

    let result;
    if (search.trim()) {
      // Search assets inside prefix
      const escapedSearch = search.trim().replace(/["]/g, '\\"');
      const expression = `folder:${folder}* AND (public_id:*${escapedSearch}* OR filename:*${escapedSearch}*)`;
      result = await cloudinary.search
        .expression(expression)
        .max_results(24)
        .next_cursor(nextCursor)
        .execute();
      
      // Map properties for search results to match standard API output
      result.resources = (result.resources || []).map(r => ({
        public_id: r.public_id,
        format: r.format,
        version: r.version,
        resource_type: r.resource_type,
        created_at: r.created_at,
        bytes: r.bytes,
        width: r.width,
        height: r.height,
        secure_url: r.secure_url
      }));
    } else {
      options.prefix = folder;
      // Fetch resources directly under prefix path
      options.delimiter = '/';
      result = await cloudinary.api.resources(options);
    }

    // Compile active DB references list in memory to mark unused/used
    const products = await Product.find({});
    const categories = await Category.find({});
    const collections = await Collection.find({});
    const banners = await Banner.find({});

    const dbPublicIds = new Set();

    // Helper to add
    const addId = (img) => {
      const pid = extractPublicId(img);
      if (pid) dbPublicIds.add(pid);
    };

    products.forEach(p => {
      addId(p.coverImage);
      (p.images || []).forEach(addId);
      (p.variants || []).forEach(v => {
        addId(v.coverImage);
        (v.images || []).forEach(addId);
      });
    });

    categories.forEach(c => addId(c.image));
    collections.forEach(c => {
      addId(c.coverImage);
      addId(c.bannerImage);
    });
    banners.forEach(b => {
      addId(b.desktopImage);
      addId(b.mobileImage);
    });

    // Match loaded assets to DB reference set
    const resources = (result.resources || []).map(asset => {
      const isReferenced = dbPublicIds.has(asset.public_id);
      return {
        ...asset,
        isUnused: !isReferenced
      };
    });

    res.json({
      success: true,
      resources,
      nextCursor: result.next_cursor || null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get detailed DB vs Cloudinary sync references reports
// @route   GET /api/media/references
const getMediaReferencesReport = async (req, res) => {
  try {
    // 1. Gather all referenced assets from MongoDB
    const products = await Product.find({}).populate('category', 'name');
    const categories = await Category.find({});
    const collections = await Collection.find({});
    const banners = await Banner.find({});

    const dbRefs = {}; // key: public_id, value: array of { entityType, entityName, entityId }

    const addRef = (img, entityType, entityName, entityId) => {
      const pid = extractPublicId(img);
      if (!pid) return;
      if (!dbRefs[pid]) dbRefs[pid] = [];
      dbRefs[pid].push({ entityType, entityName, entityId });
    };

    products.forEach(p => {
      addRef(p.coverImage, 'Product (Cover)', p.name, p._id);
      (p.images || []).forEach(img => addRef(img, 'Product (Gallery)', p.name, p._id));
      (p.variants || []).forEach(v => {
        const name = `${p.name} - ${v.colorName || 'Variant'}`;
        addRef(v.coverImage, 'Variant (Cover)', name, p._id);
        (v.images || []).forEach(img => addRef(img, 'Variant (Gallery)', name, p._id));
      });
    });

    categories.forEach(c => addRef(c.image, 'Category', c.name, c._id));
    collections.forEach(c => {
      addRef(c.coverImage, 'Collection (Cover)', c.name, c._id);
      addRef(c.bannerImage, 'Collection (Banner)', c.name, c._id);
    });
    banners.forEach(b => {
      addRef(b.desktopImage, 'Banner (Desktop)', b.heading || 'Banner', b._id);
      addRef(b.mobileImage, 'Banner (Mobile)', b.heading || 'Banner', b._id);
    });

    // 2. Fetch all Cloudinary assets recursively
    let nextCursor = null;
    const cloudAssets = [];
    try {
      do {
        const cloudRes = await cloudinary.api.resources({
          type: 'upload',
          prefix: 'ganesh-sarees',
          max_results: 500,
          next_cursor: nextCursor
        });
        if (cloudRes.resources) {
          cloudAssets.push(...cloudRes.resources);
        }
        nextCursor = cloudRes.next_cursor;
      } while (nextCursor);
    } catch (apiErr) {
      console.error('Error listing Cloudinary prefix resources:', apiErr);
    }

    const cloudIds = new Set(cloudAssets.map(a => a.public_id));

    // 3. Diff reports
    const unusedAssets = [];
    const missingReferences = [];

    // Cloudinary assets not in DB
    cloudAssets.forEach(asset => {
      if (!dbRefs[asset.public_id]) {
        unusedAssets.push({
          public_id: asset.public_id,
          secure_url: asset.secure_url,
          format: asset.format,
          bytes: asset.bytes,
          created_at: asset.created_at
        });
      }
    });

    // DB references not in Cloudinary
    Object.keys(dbRefs).forEach(pid => {
      if (!cloudIds.has(pid)) {
        missingReferences.push({
          public_id: pid,
          references: dbRefs[pid]
        });
      }
    });

    res.json({
      success: true,
      unusedCount: unusedAssets.length,
      missingCount: missingReferences.length,
      unusedAssets,
      missingReferences,
      totalCloudAssetsCount: cloudAssets.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete Cloudinary asset
// @route   DELETE /api/media/assets
const deleteMediaAsset = async (req, res) => {
  try {
    const { publicId, force = false } = req.body;
    if (!publicId) {
      return res.status(400).json({ success: false, message: 'publicId is required' });
    }

    // Reference checks
    const products = await Product.find({});
    const categories = await Category.find({});
    const collections = await Collection.find({});
    const banners = await Banner.find({});

    const dbRefs = [];
    const addRef = (img, label) => {
      const pid = extractPublicId(img);
      if (pid && pid === publicId) dbRefs.push(label);
    };

    products.forEach(p => {
      addRef(p.coverImage, `Product Cover: ${p.name}`);
      (p.images || []).forEach(img => addRef(img, `Product Gallery: ${p.name}`));
      (p.variants || []).forEach(v => {
        addRef(v.coverImage, `Variant Cover: ${p.name} (${v.colorName})`);
        (v.images || []).forEach(img => addRef(img, `Variant Gallery: ${p.name} (${v.colorName})`));
      });
    });

    categories.forEach(c => addRef(c.image, `Category Image: ${c.name}`));
    collections.forEach(c => {
      addRef(c.coverImage, `Collection Cover: ${c.name}`);
      addRef(c.bannerImage, `Collection Banner: ${c.name}`);
    });
    banners.forEach(b => {
      addRef(b.desktopImage, `Banner Desktop: ${b.heading || 'Banner'}`);
      addRef(b.mobileImage, `Banner Mobile: ${b.heading || 'Banner'}`);
    });

    if (dbRefs.length > 0 && !force) {
      return res.status(400).json({
        success: false,
        requiresConfirmation: true,
        message: 'This asset is currently in use.',
        references: dbRefs
      });
    }

    // Call Cloudinary API to delete
    const result = await cloudinary.uploader.destroy(publicId);
    if (result.result === 'ok' || result.result === 'not_found') {
      return res.json({
        success: true,
        message: 'Asset deleted successfully from Cloudinary'
      });
    }

    res.status(400).json({ success: false, message: `Failed to delete: ${result.result}` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getMediaFolders,
  getMediaAssets,
  getMediaReferencesReport,
  deleteMediaAsset
};
