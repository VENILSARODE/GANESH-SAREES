const cloudinary = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

/**
 * Reusable slug/sanitization utility for folder names.
 * Removes special characters, extra spaces, slashes, and handles dashes nicely.
 */
const sanitizeFolderName = (name) => {
  if (!name) return 'default';
  return name
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')   // Remove all non-alphanumeric characters except space and dash
    .replace(/[\s_]+/g, '-')     // Replace spaces and underscores with a single dash
    .replace(/-+/g, '-');        // Collapse multiple consecutive dashes into one
};

/**
 * Upload an image to Cloudinary in a simplified folder hierarchy with descriptive public_ids.
 * Returns { url, publicId } object.
 */
const uploadImage = async (file, options = {}) => {
  if (!file) return null;

  try {
    let folderPath = 'ganesh-sarees/misc';
    let publicIdName = null;

    const type = options.type || (typeof options === 'string' ? options : 'misc');

    if (type === 'product_main') {
      const sku = sanitizeFolderName(options.sku || 'unspecified').toUpperCase();
      folderPath = `ganesh-sarees/products/${sku}`;
      const suffix = options.isCover ? 'main-cover' : `main-${options.index || Date.now()}`;
      publicIdName = `${sku}-${suffix}`;
    } else if (type === 'product_variant') {
      const sku = sanitizeFolderName(options.sku || 'unspecified').toUpperCase();
      const color = sanitizeFolderName(options.color || 'unspecified');
      folderPath = `ganesh-sarees/products/${sku}`;
      const suffix = options.isCover ? `${color}-cover` : `${color}-${options.index || Date.now()}`;
      publicIdName = `${sku}-${suffix}`;
    } else if (type === 'category' || type === 'categories') {
      const slug = sanitizeFolderName(options.slug || 'unspecified');
      folderPath = 'ganesh-sarees/categories';
      publicIdName = `category-${slug}`;
    } else if (type === 'collection_cover') {
      const slug = sanitizeFolderName(options.slug || 'unspecified');
      folderPath = 'ganesh-sarees/collections';
      publicIdName = `${slug}-cover`;
    } else if (type === 'collection_banner') {
      const slug = sanitizeFolderName(options.slug || 'unspecified');
      folderPath = 'ganesh-sarees/collections';
      publicIdName = `${slug}-banner`;
    } else if (type === 'homepage_desktop') {
      folderPath = 'ganesh-sarees/banners';
      const suffix = options.index || Date.now();
      publicIdName = `homepage-desktop-${suffix}`;
    } else if (type === 'homepage_mobile') {
      folderPath = 'ganesh-sarees/banners';
      const suffix = options.index || Date.now();
      publicIdName = `homepage-mobile-${suffix}`;
    } else if (type === 'promotional_banner') {
      folderPath = 'ganesh-sarees/banners';
      const slug = sanitizeFolderName(options.slug || 'promo');
      publicIdName = `${slug}-desktop-${Date.now()}`;
    } else if (type === 'logo') {
      folderPath = 'ganesh-sarees/branding';
      publicIdName = 'logo';
    } else if (type === 'branding') {
      folderPath = 'ganesh-sarees/branding';
      publicIdName = sanitizeFolderName(options.slug || 'brand-asset');
    } else {
      folderPath = `ganesh-sarees/${sanitizeFolderName(type)}`;
    }

    const uploadOptions = {
      folder: folderPath,
      resource_type: 'image'
    };
    if (publicIdName) {
      uploadOptions.public_id = publicIdName;
    }

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(file.path, uploadOptions);

    // Delete local temp file
    if (fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        console.error('Failed to delete temp file locally:', err);
      }
    }

    return {
      url: result.secure_url,
      publicId: result.public_id
    };
  } catch (error) {
    console.error('Cloudinary upload failure:', error);
    if (fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        console.error('Failed to clean up temp file locally:', err);
      }
    }
    throw new Error(`Cloudinary upload failed: ${error.message}`);
  }
};

/**
 * Helper to parse and extract the public ID from a Cloudinary URL string.
 */
const getPublicIdFromUrl = (url) => {
  if (!url) return null;
  try {
    const parts = url.split('/upload/');
    if (parts.length < 2) return null;
    const pathAfterUpload = parts[1]; // e.g. "v1570749137/ganesh-sarees/products/GS-01/image.jpg"
    const pathParts = pathAfterUpload.split('/');
    // Remove version tag if present
    if (pathParts[0].startsWith('v')) {
      pathParts.shift();
    }
    const publicIdWithExtension = pathParts.join('/');
    const lastDotIdx = publicIdWithExtension.lastIndexOf('.');
    if (lastDotIdx === -1) return publicIdWithExtension;
    return publicIdWithExtension.substring(0, lastDotIdx);
  } catch (err) {
    console.error('Error parsing public ID from URL:', err);
    return null;
  }
};

/**
 * Delete image from Cloudinary using publicId or URL string.
 */
const deleteImage = async (imageInfo) => {
  if (!imageInfo) return;

  let publicId = null;

  if (typeof imageInfo === 'object' && imageInfo.publicId) {
    publicId = imageInfo.publicId;
  } else if (typeof imageInfo === 'string') {
    // If it's a legacy local path, delete it locally
    if (imageInfo.startsWith('/uploads/')) {
      const fullPath = path.join(__dirname, '..', imageInfo);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch (err) {
          console.error('Failed to delete file locally:', err);
        }
      }
      return;
    }
    // Else extract publicId from Cloudinary URL string
    publicId = getPublicIdFromUrl(imageInfo);
  }

  if (publicId) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      console.error(`Failed to delete image from Cloudinary with publicId ${publicId}:`, err);
    }
  }
};

module.exports = {
  uploadImage,
  deleteImage,
  getPublicIdFromUrl,
  sanitizeFolderName
};
