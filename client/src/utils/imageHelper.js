export const DEFAULT_SAREE_FALLBACK = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80';

/**
 * Reusable helper utility to format, optimize, and obtain correct image URLs.
 * Injects on-the-fly Cloudinary transformations (f_auto, q_auto, c_fill, etc.) 
 * to ensure rapid response and layout fidelity on mobile viewports.
 */
export const getImageUrl = (image, profile = 'gallery') => {
  if (!image) return DEFAULT_SAREE_FALLBACK;

  let url = image;

  // Extract url if it is an object
  if (typeof image === 'object' && image !== null) {
    url = image.url || image.secure_url || image.src;
  }

  if (!url || typeof url !== 'string') return DEFAULT_SAREE_FALLBACK;

  const trimmed = url.trim();
  if (
    !trimmed || 
    trimmed === 'default.jpg' || 
    trimmed.endsWith('/default.jpg') || 
    trimmed === 'undefined' || 
    trimmed === 'null' ||
    trimmed === '/images/placeholders/saree-placeholder.jpg'
  ) {
    return DEFAULT_SAREE_FALLBACK;
  }

  // If the URL is hosted on Cloudinary, inject transformation segments
  if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/upload/')) {
    let transformations = 'f_auto,q_auto';
    
    if (profile === 'thumbnail') {
      transformations = 'f_auto,q_auto,w_300,h_400,c_fill';
    } else if (profile === 'detail') {
      transformations = 'f_auto,q_auto,w_800,h_1066,c_limit';
    }

    // Only inject transformation parameters if they are not already set
    if (!trimmed.includes('/upload/f_auto') && !trimmed.includes('/upload/q_auto') && !trimmed.includes('/upload/w_')) {
      return trimmed.replace('/upload/', `/upload/${transformations}/`);
    }
    return trimmed;
  }

  // If the URL is already absolute (Cloudinary, Unsplash, etc.), use it directly
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // If it is a local public asset
  if (trimmed.startsWith('/images/') || trimmed.startsWith('images/')) {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }

  // Prepend backend base URL for local uploaded files starting with /uploads
  const defaultBackend = import.meta.env.PROD ? 'https://ganeshsarees-backend.onrender.com' : '';
  const rawBackendUrl = import.meta.env.VITE_BACKEND_URL || 
    (import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') : defaultBackend);
  const backendUrl = rawBackendUrl.endsWith('/') ? rawBackendUrl.slice(0, -1) : rawBackendUrl;
  return `${backendUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
};

/**
 * Extract a stable unique identity string for an image asset.
 * Works with string URLs, objects with { url, secure_url, public_id, publicId, _id, id }, or local blob URLs.
 */
export const getImageIdentity = (img) => {
  if (!img) return '';

  if (typeof img === 'string') {
    return normalizeUrlString(img);
  }

  if (typeof img === 'object' && img !== null) {
    // 1. Check URL fields first to get canonical asset path
    const urlVal = img.url || img.secure_url || img.src;
    if (urlVal) return normalizeUrlString(urlVal);

    // 2. Fall back to public_id / publicId
    if (img.public_id) return String(img.public_id);
    if (img.publicId) return String(img.publicId);

    // 3. Fall back to Database ID
    if (img.id || img._id) return String(img.id || img._id);
  }

  return String(img);
};

const normalizeUrlString = (urlStr) => {
  if (!urlStr || typeof urlStr !== 'string') return '';
  let str = urlStr.trim();
  // Strip query parameters
  str = str.split('?')[0];
  // If it's a Cloudinary URL, extract path after /upload/ (stripping transformations and version tags)
  if (str.includes('/upload/')) {
    const parts = str.split('/upload/');
    const pathAfterUpload = parts[1] || '';
    // Strip transformation segments like f_auto,q_auto,w_300,h_400,c_fill/
    let cleanPath = pathAfterUpload.replace(/^(?:[a-z]_[a-z0-9_.,]+(?:\/)?)+/i, '');
    // Strip version segment like v123456/
    cleanPath = cleanPath.replace(/^v\d+\//, '');
    return cleanPath || str;
  }
  return str;
};

/**
 * Returns a normalized, deduplicated list of images for a product or variant.
 * Guaranteed order:
 * 1. Cover Image (first, if present)
 * 2. Remaining unique gallery images in their original sequence
 */
export const getNormalizedGallery = (coverImage, galleryImages = []) => {
  const rawList = [];

  if (coverImage) {
    rawList.push(coverImage);
  }

  if (Array.isArray(galleryImages)) {
    rawList.push(...galleryImages);
  } else if (galleryImages) {
    rawList.push(galleryImages);
  }

  const seenKeys = new Set();
  const normalized = [];

  for (const img of rawList) {
    if (!img) continue;
    const identity = getImageIdentity(img);
    if (!identity) continue;

    if (!seenKeys.has(identity)) {
      seenKeys.add(identity);
      normalized.push(img);
    }
  }

  return normalized;
};

/**
 * Determine if an image is missing, empty, or a dummy placeholder.
 */
export const isPlaceholderImage = (image) => {
  if (!image) return true;

  let url = image;
  if (typeof image === 'object' && image !== null) {
    url = image.url || image.secure_url || image.src || '';
    if (image.publicId === 'placeholder' || image.public_id === 'placeholder') return true;
  }

  if (!url || typeof url !== 'string') return true;

  const trimmed = url.trim();
  return (
    !trimmed ||
    trimmed === 'default.jpg' ||
    trimmed.endsWith('/default.jpg') ||
    trimmed === 'undefined' ||
    trimmed === 'null' ||
    trimmed.includes('placeholder') ||
    trimmed === DEFAULT_SAREE_FALLBACK
  );
};

/**
 * Check if a variant contains its own real cover or gallery images.
 */
export const hasCustomVariantImages = (variant) => {
  if (!variant) return false;
  const hasCover = !isPlaceholderImage(variant.coverImage);
  const rawGallery = Array.isArray(variant.images) && variant.images.length > 0
    ? variant.images
    : (Array.isArray(variant.galleryImages) ? variant.galleryImages : []);
  const hasGallery = rawGallery.some(img => !isPlaceholderImage(img));
  return hasCover || hasGallery;
};

/**
 * Resolves the active image gallery strictly according to the variant image hierarchy:
 * 1. If selected variant has a cover image or gallery images: Use strictly the variant's image set.
 * 2. If selected variant has no images: Fall back safely to the base product's cover and gallery images.
 * 3. If no variant is selected: Use the base product's cover and gallery images.
 */
export const getVariantOrProductGallery = (product, selectedVariant) => {
  if (!product) return [];

  if (selectedVariant) {
    const variantCover = !isPlaceholderImage(selectedVariant.coverImage) ? selectedVariant.coverImage : null;
    const rawVariantGallery = Array.isArray(selectedVariant.images) && selectedVariant.images.length > 0
      ? selectedVariant.images
      : (Array.isArray(selectedVariant.galleryImages) && selectedVariant.galleryImages.length > 0 ? selectedVariant.galleryImages : []);
    const validVariantGallery = rawVariantGallery.filter(img => !isPlaceholderImage(img));

    // If variant has its own cover or gallery images, return ONLY the variant's images
    if (variantCover || validVariantGallery.length > 0) {
      return getNormalizedGallery(variantCover, validVariantGallery);
    }
  }

  // Fallback: Base product images
  const baseCover = !isPlaceholderImage(product.coverImage) ? product.coverImage : null;
  const rawBaseGallery = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : (Array.isArray(product.galleryImages) ? product.galleryImages : []);
  const validBaseGallery = rawBaseGallery.filter(img => !isPlaceholderImage(img));

  return getNormalizedGallery(baseCover, validBaseGallery);
};

/**
 * Resolves the primary cover image for a product or variant:
 * 1. Variant cover (if valid)
 * 2. First variant gallery image (if valid)
 * 3. Base product cover (if valid)
 * 4. First base gallery image (if valid)
 * 5. Default fallback
 */
export const getVariantOrProductCover = (product, selectedVariant) => {
  if (!product) return DEFAULT_SAREE_FALLBACK;

  if (selectedVariant) {
    if (!isPlaceholderImage(selectedVariant.coverImage)) {
      return selectedVariant.coverImage;
    }
    const rawVariantGallery = Array.isArray(selectedVariant.images) && selectedVariant.images.length > 0
      ? selectedVariant.images
      : (Array.isArray(selectedVariant.galleryImages) && selectedVariant.galleryImages.length > 0 ? selectedVariant.galleryImages : []);
    const validVariantGallery = rawVariantGallery.filter(img => !isPlaceholderImage(img));
    if (validVariantGallery.length > 0) {
      return validVariantGallery[0];
    }
  }

  if (!isPlaceholderImage(product.coverImage)) {
    return product.coverImage;
  }

  const rawBaseGallery = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : (Array.isArray(product.galleryImages) ? product.galleryImages : []);
  const validBaseGallery = rawBaseGallery.filter(img => !isPlaceholderImage(img));
  if (validBaseGallery.length > 0) {
    return validBaseGallery[0];
  }

  return DEFAULT_SAREE_FALLBACK;
};

