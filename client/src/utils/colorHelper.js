// Comprehensive saree & apparel color dictionary mapping natural color names to display swatches
export const COLOR_MAP = {
  // Red family
  'red': '#E53935',
  'crimson': '#DC143C',
  'maroon': '#800000',
  'ruby': '#9B111E',
  'cherry': '#D2042D',
  'scarlet': '#FF2400',
  'blood red': '#8A0303',
  'brick red': '#CB4154',
  'dark red': '#8B0000',

  // Pink & Magenta family
  'pink': '#EC407A',
  'rani pink': '#E0115F',
  'rani': '#E0115F',
  'rose': '#FF007F',
  'rose pink': '#FF66CC',
  'baby pink': '#F8BBD0',
  'light pink': '#FFB6C1',
  'magenta': '#D81B60',
  'fuchsia': '#FF00FF',
  'blush': '#DE5D83',
  'blush pink': '#FFD1DC',
  'hot pink': '#FF69B4',
  'peach': '#FFAB91',
  'coral': '#FF7F50',
  'salmon': '#FA8072',

  // Green family
  'green': '#2E7D32',
  'bottle green': '#004D40',
  'dark green': '#1B5E20',
  'emerald': '#50C878',
  'emerald green': '#50C878',
  'mint': '#A5D6A7',
  'mint green': '#A5D6A7',
  'sea green': '#2E8B57',
  'olive': '#808000',
  'olive green': '#556B2F',
  'pista': '#93C572',
  'pista green': '#93C572',
  'pistachio': '#93C572',
  'sage': '#9CAF88',
  'sage green': '#9CAF88',
  'lime': '#CDDC39',
  'lime green': '#32CD32',
  'forest green': '#228B22',
  'parrot green': '#7CBB00',
  'mehendi': '#8A9A5B',
  'mehendi green': '#8A9A5B',

  // Blue family
  'blue': '#1E88E5',
  'royal blue': '#1565C0',
  'navy': '#000080',
  'navy blue': '#000080',
  'sky blue': '#81D4FA',
  'light blue': '#ADD8E6',
  'baby blue': '#89CFF0',
  'peacock blue': '#005A9C',
  'peacock': '#005A9C',
  'peacock green': '#005F56',
  'teal': '#00897B',
  'teal blue': '#367588',
  'turquoise': '#00ACC1',
  'cyan': '#00BCD4',
  'midnight blue': '#191970',
  'indigo': '#3F51B5',
  'powder blue': '#B0E0E6',
  'ice blue': '#AFEEEE',
  'aqua': '#00FFFF',

  // Yellow & Gold family
  'yellow': '#FDD835',
  'mustard': '#F57F17',
  'mustard yellow': '#E65100',
  'lemon': '#FFF59D',
  'lemon yellow': '#FFF176',
  'gold': '#D4AF37',
  'golden': '#FFD700',
  'antique gold': '#B8860B',
  'haldi': '#FFC107',
  'haldi yellow': '#FFC107',
  'amber': '#FFBF00',
  'ochre': '#CC7722',

  // Orange & Brown family
  'orange': '#FB8C00',
  'rust': '#B7410E',
  'rust orange': '#C45214',
  'tangerine': '#F28500',
  'saffron': '#FF9933',
  'kesar': '#FFA500',
  'kesari': '#FF9933',
  'brown': '#795548',
  'dark brown': '#3E2723',
  'chocolate': '#4E342E',
  'coffee': '#6F4E37',
  'tan': '#D2B48C',
  'copper': '#B87333',
  'bronze': '#CD7F32',

  // Purple & Violet family
  'purple': '#8E24AA',
  'violet': '#7E57C2',
  'lavender': '#CE93D8',
  'wine': '#58111A',
  'wine red': '#722F37',
  'burgundy': '#800020',
  'plum': '#4A148C',
  'mauve': '#E0B0FF',
  'aubergine': '#3B0910',
  'lilac': '#C8A2C8',
  'jamun': '#3E1B4F',

  // Neutral & Monochrome family
  'black': '#212121',
  'white': '#FFFFFF',
  'off white': '#F5F5F0',
  'cream': '#FFFDD0',
  'beige': '#F5F5DC',
  'ivory': '#FFFFF0',
  'grey': '#757575',
  'gray': '#757575',
  'light grey': '#D3D3D3',
  'light gray': '#D3D3D3',
  'dark grey': '#424242',
  'dark gray': '#424242',
  'charcoal': '#37474F',
  'silver': '#C0C0C0',
  'metallic': '#A8A8A8',
  'nude': '#E3BC9A',
  'multi': '#8E24AA',
  'multicolor': '#8E24AA'
};

/**
 * Resolve a clean display HEX code for any entered color name.
 * Never throws error - falls back to a neutral clean swatch (#9E9E9E).
 */
export const getColorHex = (colorName) => {
  if (!colorName) return '#9E9E9E';

  const clean = colorName.toString().trim().toLowerCase();

  // 1. Direct match in dictionary
  if (COLOR_MAP[clean]) {
    return COLOR_MAP[clean];
  }

  // 2. Multi-word partial substring matching (e.g., "Dark Bottle Green" -> matches "bottle green")
  for (const [key, hex] of Object.entries(COLOR_MAP)) {
    if (clean.includes(key) || key.includes(clean)) {
      return hex;
    }
  }

  // 3. Fallback: Return a neutral swatch (#9E9E9E)
  return '#9E9E9E';
};

/**
 * Format a color name to proper title case (e.g. "royal blue" -> "Royal Blue")
 */
export const formatColorName = (name) => {
  if (!name) return '';
  return name
    .toString()
    .trim()
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
};

/**
 * Returns the complete list of selectable color options for a product.
 * If the product has variants AND a base color (e.g. "Orange" with base images)
 * that is not explicitly inside product.variants, this includes the base color
 * as the primary base color option alongside the variants.
 */
export const getAllProductColorOptions = (product) => {
  if (!product) return [];

  const rawVariants = Array.isArray(product.variants) ? product.variants : [];
  const baseColorTitle = product.color ? formatColorName(product.color) : (product.colorName ? formatColorName(product.colorName) : '');
  const baseSku = (product.sku || 'GS-PROD').trim();
  const sellingPrice = Number(product.sellingPrice) || 0;
  const originalPrice = Number(product.originalPrice) || sellingPrice;
  const totalStock = Number(product.stockQuantity !== undefined ? product.stockQuantity : 0);

  // If product has variants, return all variants from the variants array
  if (rawVariants.length > 0) {
    const result = [];
    const seenKeys = new Set();

    for (let i = 0; i < rawVariants.length; i++) {
      const v = rawVariants[i];
      if (!v) continue;
      const vName = formatColorName(v.colorName || v.color || ('Option ' + (i + 1)));
      const vKey = vName.toLowerCase().trim();
      if (seenKeys.has(vKey)) {
        continue; // Skip duplicate variant colors
      }
      seenKeys.add(vKey);

      const vStock = Number(v.stockQuantity !== undefined ? v.stockQuantity : (v.stock !== undefined ? v.stock : 0));
      const vPrice = (v.price !== undefined && v.price !== null && Number(v.price) > 0) ? Number(v.price) : sellingPrice;
      const vOrigPrice = (v.originalPrice !== undefined && v.originalPrice !== null && Number(v.originalPrice) > 0) ? Number(v.originalPrice) : originalPrice;
      const vSku = (v.sku || `${baseSku}-${result.length + 1}`).trim();

      const rawVariantGallery = (Array.isArray(v.images) && v.images.length > 0)
        ? v.images
        : (Array.isArray(v.galleryImages) && v.galleryImages.length > 0 ? v.galleryImages : []);

      result.push({
        _id: v._id || `${product._id || 'prod'}_${vSku}`,
        colorName: vName,
        color: vName,
        colorCode: v.colorCode || getColorHex(vName),
        sku: vSku,
        price: vPrice,
        originalPrice: vOrigPrice,
        discount: v.discount || product.discount || 0,
        stockQuantity: vStock,
        coverImage: v.coverImage || (rawVariantGallery.length > 0 ? undefined : product.coverImage),
        images: rawVariantGallery.length > 0 ? rawVariantGallery : (product.images || []),
        galleryImages: rawVariantGallery.length > 0 ? rawVariantGallery : (product.images || []),
        isActive: v.isActive !== false,
        isBase: i === 0 || v.isDefault === true
      });
    }

    if (result.length > 0) {
      return result;
    }
  }

  // Fallback for legacy single saree with no variants
  const displayColor = baseColorTitle || 'Standard';
  return [{
    _id: 'base_' + (product._id || 'main'),
    colorName: displayColor,
    color: displayColor,
    colorCode: getColorHex(displayColor),
    sku: baseSku,
    price: sellingPrice,
    originalPrice: originalPrice,
    discount: product.discount || 0,
    stockQuantity: totalStock,
    coverImage: product.coverImage,
    images: product.images || [],
    isActive: product.isActive !== false,
    isBase: true
  }];
};

export default {
  COLOR_MAP,
  getColorHex,
  formatColorName,
  getAllProductColorOptions
};

