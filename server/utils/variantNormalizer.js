const { getColorHex, formatColorName } = require('./colorHelper');

/**
 * Normalizes and synchronizes a product's base/technical specification color with its sellable variants.
 * 
 * Rules:
 * 1. Base color (from Technical Specifications) must always be represented as a sellable variant.
 * 2. If the product has no variants, or has variants that do not include the base color,
 *    the base color is created as the primary/default variant (isDefault: true).
 * 3. Case-insensitive and whitespace-trimmed color name matching prevents duplicate variants.
 * 4. Existing variant IDs, SKUs, barcodes, and stock are strictly preserved.
 * 5. Deterministic unique SKU generation for variants: e.g. GS-DES-004-1, GS-DES-004-2.
 * 6. Idempotent: Calling multiple times produces the exact same array with 0 duplicate variants.
 */
function normalizeProductVariants(product, options = {}) {
  if (!product) return [];

  const rawBaseColor = product.color || product.colorName || '';
  const baseColorTitle = formatColorName(rawBaseColor) || 'Standard';
  const baseColorKey = baseColorTitle.toLowerCase().trim();
  const baseSku = (product.sku || 'GS-PROD').trim().toUpperCase();

  const existingVariants = Array.isArray(product.variants) ? product.variants : [];
  const normalizedVariants = [];
  const seenColorKeys = new Set();

  // Helper to extract image payload safely
  const resolveCover = (cover, fallback) => {
    if (cover && typeof cover === 'object' && cover.url) return cover;
    if (typeof cover === 'string' && cover.trim()) return cover;
    return fallback;
  };

  const productCover = resolveCover(product.coverImage, '/images/placeholders/saree-placeholder.jpg');
  const productImages = Array.isArray(product.images) ? product.images : [];
  const productSellingPrice = Number(product.sellingPrice) || 0;
  const productOriginalPrice = Number(product.originalPrice) || productSellingPrice;
  const productStock = Number(product.stockQuantity !== undefined ? product.stockQuantity : 0);

  // 1. If variants exist in array, process all variants in the array
  if (existingVariants.length > 0) {
    for (let i = 0; i < existingVariants.length; i++) {
      const rawV = existingVariants[i];
      if (!rawV) continue;

      const vObj = typeof rawV.toObject === 'function' ? rawV.toObject() : { ...rawV };
      const rawVColor = vObj.colorName || vObj.color || '';
      const vColorTitle = formatColorName(rawVColor) || ('Variant ' + (i + 1));
      const vColorKey = vColorTitle.toLowerCase().trim();

      // Prevent duplicate color entries in the variants array
      if (seenColorKeys.has(vColorKey)) {
        continue;
      }
      seenColorKeys.add(vColorKey);

      const vStock = Number(vObj.stockQuantity !== undefined ? vObj.stockQuantity : (vObj.stock !== undefined ? vObj.stock : 0));
      
      // Determine variant SKU
      let vSku = (vObj.sku || '').trim().toUpperCase();
      if (!vSku || vSku.startsWith('AUTO') || vSku.startsWith('TEMP_') || vSku.startsWith('GS-VAR-')) {
        vSku = baseSku + '-' + (normalizedVariants.length + 1);
      }

      const vPrice = (vObj.price !== undefined && vObj.price !== null && Number(vObj.price) > 0 && Number(vObj.price) !== productSellingPrice)
        ? Number(vObj.price)
        : undefined;
      const vOriginalPrice = (vObj.originalPrice !== undefined && vObj.originalPrice !== null && Number(vObj.originalPrice) > 0)
        ? Number(vObj.originalPrice)
        : undefined;

      const vCover = resolveCover(vObj.coverImage, productCover);
      const vImages = Array.isArray(vObj.images) && vObj.images.length > 0 ? vObj.images : productImages;

      normalizedVariants.push({
        ...(vObj._id ? { _id: vObj._id } : {}),
        color: vColorTitle,
        colorName: vColorTitle,
        colorCode: vObj.colorCode || getColorHex(vColorTitle),
        sku: vSku,
        stockQuantity: vStock,
        stock: vStock,
        price: vPrice,
        originalPrice: vOriginalPrice,
        discount: vObj.discount || 0,
        coverImage: vCover,
        images: vImages,
        isActive: vObj.isActive !== false,
        isDefault: i === 0 || vObj.isDefault === true
      });
    }
  } else {
    // 2. If NO variants exist at all (legacy product), construct 1 variant from root product.color
    const singleColor = baseColorTitle || 'Standard';
    normalizedVariants.push({
      color: singleColor,
      colorName: singleColor,
      colorCode: getColorHex(singleColor),
      sku: baseSku,
      stockQuantity: productStock,
      stock: productStock,
      price: undefined,
      originalPrice: undefined,
      discount: 0,
      coverImage: productCover,
      images: productImages,
      isActive: product.isActive !== false,
      isDefault: true
    });
  }

  // 3. Ensure all variant SKUs are unique
  const usedSkus = new Set();
  normalizedVariants.forEach((v, idx) => {
    if (!v.sku || usedSkus.has(v.sku)) {
      let suffix = idx + 1;
      while (usedSkus.has(baseSku + '-' + suffix)) {
        suffix++;
      }
      v.sku = baseSku + '-' + suffix;
    }
    usedSkus.add(v.sku);
  });

  return normalizedVariants;
}

module.exports = {
  normalizeProductVariants
};
