/**
 * Technical Specifications Constants and Category-Dependent Saree Type Helpers
 */

export const FABRIC_OPTIONS = [
  'Pure Silk',
  'Art Silk',
  'Cotton',
  'Pure Cotton',
  'Silk Cotton',
  'Kanchipuram Silk',
  'Banarasi Silk',
  'Tussar Silk',
  'Raw Silk',
  'Organza',
  'Chiffon',
  'Georgette',
  'Crepe',
  'Satin',
  'Velvet',
  'Linen',
  'Linen Cotton',
  'Chanderi',
  'Net',
  'Net / Sequin Mesh',
  'Rayon',
  'Modal',
  'Tissue',
  'Jacquard',
  'Khadi',
  'Handloom Cotton',
  'Kota Cotton',
  'Other'
];

export const OCCASION_OPTIONS = [
  'Wedding',
  'Bridal',
  'Engagement',
  'Reception',
  'Festival',
  'Religious',
  'Party',
  'Cocktail / Party',
  'Casual',
  'Office',
  'Formal',
  'Traditional',
  'Festive',
  'Daily Wear',
  'Pooja',
  'Gifting',
  'Other'
];

export const PATTERN_OPTIONS = [
  'Plain',
  'Floral',
  'Geometric',
  'Traditional',
  'Abstract',
  'Paisley',
  'Checks',
  'Stripes',
  'Polka',
  'Printed',
  'Digital Print',
  'Kalamkari',
  'Ikat',
  'Bandhani',
  'Leheriya',
  'Zari',
  'Jacquard',
  'Woven',
  'Embroidered',
  'Sequin',
  'Allover Sequin',
  'Other'
];

export const WORK_TYPE_OPTIONS = [
  'No Work',
  'Zari Work',
  'Gold Zari',
  'Silver Zari',
  'Embroidery',
  'Thread Work',
  'Hand Embroidery',
  'Machine Embroidery',
  'Sequin Work',
  'Sequin Embroidery',
  'Aari Work',
  'Zardozi',
  'Kundan Work',
  'Mirror Work',
  'Resham Work',
  'Stone Work',
  'Bead Work',
  'Applique Work',
  'Cutwork',
  'Gota Patti',
  'Kalamkari Work',
  'Woven Work',
  'Printed Work',
  'Other'
];

export const WASH_CARE_OPTIONS = [
  'Dry Clean Only',
  'Hand Wash',
  'Gentle Hand Wash',
  'Machine Wash',
  'Machine Wash — Gentle Cycle',
  'Cold Water Wash',
  'Do Not Bleach',
  'Dry in Shade',
  'Iron on Low Heat',
  'Iron on Medium Heat',
  'Professional Dry Clean Recommended',
  'Refer to Product Label',
  'Other'
];

export const DEFAULT_SAREE_TYPES = [
  'Banarasi Silk',
  'Kanjivaram Silk',
  'Kanchipuram Silk',
  'Pure Silk',
  'Pure Cotton',
  'Handloom Cotton',
  'Organza Saree',
  'Georgette Saree',
  'Chiffon Saree',
  'Paithani Silk',
  'Chanderi Silk',
  'Tussar Silk',
  'Linen Saree',
  'Designer Saree',
  'Sequin Saree',
  'Printed Saree',
  'Other'
];

export const CATEGORY_SAREE_TYPE_MAP = {
  // Banarasi Sarees
  'banarasi-sarees': [
    'Banarasi Silk',
    'Banarasi Georgette',
    'Banarasi Organza',
    'Banarasi Cotton',
    'Banarasi Jamdani',
    'Banarasi Katan Silk',
    'Banarasi Brocade',
    'Banarasi Tussar',
    'Banarasi Tanchoi',
    'Other'
  ],
  // Kanjivaram Sarees
  'kanjivaram-sarees': [
    'Kanjivaram Silk',
    'Kanchipuram Silk',
    'Bridal Kanjivaram',
    'Traditional Kanjivaram',
    'Korvai Kanjivaram',
    'Temple Border Kanjivaram',
    'Soft Kanjivaram Silk',
    'Other'
  ],
  // Silk Sarees
  'silk-sarees': [
    'Kanchipuram Silk',
    'Banarasi Silk',
    'Mysore Silk',
    'Tussar Silk',
    'Raw Silk',
    'Organza Silk',
    'Chanderi Silk',
    'Patola Silk',
    'Gadwal Silk',
    'Uppada Silk',
    'Crepe Silk',
    'Art Silk',
    'Pure Silk',
    'Muga Silk',
    'Eri Silk',
    'Dharmavaram Silk',
    'Other'
  ],
  // Cotton Sarees
  'cotton-sarees': [
    'Pure Cotton',
    'Handloom Cotton',
    'Chanderi Cotton',
    'Kota Cotton',
    'Bengal Cotton',
    'Mulmul Cotton',
    'Linen Cotton',
    'Chettinad Cotton',
    'Khadi Cotton',
    'South Cotton',
    'Other'
  ],
  // Designer Sarees
  'designer-sarees': [
    'Designer Saree',
    'Sequin Saree',
    'Party Wear Saree',
    'Embroidered Saree',
    'Net Saree',
    'Organza Saree',
    'Georgette Saree',
    'Chikankari Saree',
    'Ruffle Saree',
    'Ready-to-Wear Saree',
    'Other'
  ],
  // Paithani Sarees
  'paithani-sarees': [
    'Pure Paithani',
    'Silk Paithani',
    'Semi-Paithani',
    'Handloom Paithani',
    'Yeola Paithani',
    'Maharashtrian Paithani',
    'Other'
  ],
  // Organza Sarees
  'organza-sarees': [
    'Organza Saree',
    'Pure Organza Silk',
    'Printed Organza',
    'Embroidered Organza',
    'Tissue Organza',
    'Banarasi Organza',
    'Pastel Organza',
    'Other'
  ],
  // Chiffon & Georgette
  'chiffon-georgette-sarees': [
    'Chiffon Saree',
    'Georgette Saree',
    'Pure Georgette',
    'Viscose Chiffon',
    'Ombre Chiffon',
    'Bandhani Georgette',
    'Gota Patti Georgette',
    'Chikankari Georgette',
    'Other'
  ],
  // Georgette Sarees
  'georgette-sarees': [
    'Georgette Saree',
    'Pure Georgette',
    'Bandhani Georgette',
    'Gota Patti Georgette',
    'Chikankari Georgette',
    'Printed Georgette',
    'Embroidered Georgette',
    'Other'
  ],
  // Net & Sequin Sarees
  'net-sequin-sarees': [
    'Net Saree',
    'Sequin Saree',
    'Allover Sequin Net Saree',
    'Embroidered Net Saree',
    'Designer Net Saree',
    'Party Wear Net Saree',
    'Other'
  ],
  // Linen Sarees
  'linen-sarees': [
    'Pure Linen',
    'Linen Cotton',
    'Handwoven Linen',
    'Printed Linen',
    'Zari Border Linen',
    'Organic Linen',
    'Other'
  ],
  // Chanderi Sarees
  'chanderi-sarees': [
    'Chanderi Silk',
    'Chanderi Cotton',
    'Chanderi Silk Cotton',
    'Pure Chanderi',
    'Zari Border Chanderi',
    'Other'
  ],
  // Tussar Silk Sarees
  'tussar-silk-sarees': [
    'Tussar Silk',
    'Raw Tussar Silk',
    'Madhubani Tussar Silk',
    'Handpainted Tussar',
    'Kantha Stitch Tussar',
    'Desi Tussar',
    'Other'
  ],
  // Printed Sarees
  'printed-sarees': [
    'Printed Saree',
    'Kalamkari Print',
    'Bandhani Print',
    'Leheriya Print',
    'Ajrakh Print',
    'Digital Floral Print',
    'Block Print',
    'Batik Print',
    'Patola Print',
    'Other'
  ]
};

/**
 * Returns options list ensuring any existing saved value from the database
 * is preserved and present in the options even if it was a legacy/custom string.
 */
export const getSelectOptionsWithSavedValue = (standardOptions = [], currentSavedValue = '') => {
  const list = [...standardOptions];
  if (!currentSavedValue || typeof currentSavedValue !== 'string') {
    return list;
  }
  const cleanVal = currentSavedValue.trim();
  if (!cleanVal) return list;

  const exists = list.some(opt => opt.toLowerCase() === cleanVal.toLowerCase());
  if (!exists) {
    // Dynamically prepend the saved value so it displays correctly
    list.unshift(cleanVal);
  }
  return list;
};

/**
 * Resolves compatible Saree Types for the selected Category:
 * 1. Matches category by ID, slug, or name against CATEGORY_SAREE_TYPE_MAP.
 * 2. If no exact match, checks if category name contains keywords (silk, cotton, etc.).
 * 3. Falls back to DEFAULT_SAREE_TYPES.
 * 4. Preserves any current saved sareeType value.
 */
export const getSareeTypesForCategory = (categoryIdOrSlugOrObj, categories = [], currentSavedValue = '') => {
  let matchedKey = null;

  if (typeof categoryIdOrSlugOrObj === 'object' && categoryIdOrSlugOrObj !== null) {
    matchedKey = categoryIdOrSlugOrObj.slug || categoryIdOrSlugOrObj.name?.toLowerCase().replace(/\s+/g, '-');
  } else if (typeof categoryIdOrSlugOrObj === 'string' && categoryIdOrSlugOrObj) {
    // If it's a mongo ID, look up in categories list
    const foundCat = Array.isArray(categories)
      ? categories.find(c => c._id === categoryIdOrSlugOrObj || c.slug === categoryIdOrSlugOrObj || c.name === categoryIdOrSlugOrObj)
      : null;

    if (foundCat) {
      matchedKey = foundCat.slug || foundCat.name?.toLowerCase().replace(/\s+/g, '-');
    } else {
      matchedKey = categoryIdOrSlugOrObj.toLowerCase().replace(/\s+/g, '-');
    }
  }

  let options = null;

  if (matchedKey && CATEGORY_SAREE_TYPE_MAP[matchedKey]) {
    options = CATEGORY_SAREE_TYPE_MAP[matchedKey];
  } else if (matchedKey) {
    // Keyword fallback matching
    if (matchedKey.includes('banarasi')) options = CATEGORY_SAREE_TYPE_MAP['banarasi-sarees'];
    else if (matchedKey.includes('kanjivaram') || matchedKey.includes('kanchi')) options = CATEGORY_SAREE_TYPE_MAP['kanjivaram-sarees'];
    else if (matchedKey.includes('cotton')) options = CATEGORY_SAREE_TYPE_MAP['cotton-sarees'];
    else if (matchedKey.includes('paithani')) options = CATEGORY_SAREE_TYPE_MAP['paithani-sarees'];
    else if (matchedKey.includes('organza')) options = CATEGORY_SAREE_TYPE_MAP['organza-sarees'];
    else if (matchedKey.includes('chiffon') || matchedKey.includes('georgette')) options = CATEGORY_SAREE_TYPE_MAP['chiffon-georgette-sarees'];
    else if (matchedKey.includes('designer')) options = CATEGORY_SAREE_TYPE_MAP['designer-sarees'];
    else if (matchedKey.includes('linen')) options = CATEGORY_SAREE_TYPE_MAP['linen-sarees'];
    else if (matchedKey.includes('chanderi')) options = CATEGORY_SAREE_TYPE_MAP['chanderi-sarees'];
    else if (matchedKey.includes('tussar')) options = CATEGORY_SAREE_TYPE_MAP['tussar-silk-sarees'];
    else if (matchedKey.includes('sequin') || matchedKey.includes('net')) options = CATEGORY_SAREE_TYPE_MAP['net-sequin-sarees'];
    else if (matchedKey.includes('print')) options = CATEGORY_SAREE_TYPE_MAP['printed-sarees'];
    else if (matchedKey.includes('silk')) options = CATEGORY_SAREE_TYPE_MAP['silk-sarees'];
  }

  const baseList = options || DEFAULT_SAREE_TYPES;
  return getSelectOptionsWithSavedValue(baseList, currentSavedValue);
};

/**
 * Returns the default Saree Type for a category (the primary matching option).
 */
export const getDefaultSareeTypeForCategory = (categoryIdOrSlugOrObj, categories = []) => {
  const options = getSareeTypesForCategory(categoryIdOrSlugOrObj, categories);
  return (options && options.length > 0) ? options[0] : '';
};

/**
 * Returns the default Fabric based on Category and/or Saree Type
 */
export const getDefaultFabricForCategoryOrType = (categoryIdOrSlugOrObj, sareeType = '', categories = []) => {
  let catNameOrSlug = '';

  if (typeof categoryIdOrSlugOrObj === 'object' && categoryIdOrSlugOrObj !== null) {
    catNameOrSlug = (categoryIdOrSlugOrObj.slug || categoryIdOrSlugOrObj.name || '').toLowerCase();
  } else if (typeof categoryIdOrSlugOrObj === 'string' && categoryIdOrSlugOrObj) {
    const foundCat = Array.isArray(categories)
      ? categories.find(c => c._id === categoryIdOrSlugOrObj || c.slug === categoryIdOrSlugOrObj || c.name === categoryIdOrSlugOrObj)
      : null;
    catNameOrSlug = foundCat ? (foundCat.slug || foundCat.name).toLowerCase() : categoryIdOrSlugOrObj.toLowerCase();
  }

  const combined = `${catNameOrSlug} ${(sareeType || '').toLowerCase()}`;

  if (combined.includes('banarasi')) return 'Banarasi Silk';
  if (combined.includes('kanjivaram') || combined.includes('kanchi')) return 'Kanchipuram Silk';
  if (combined.includes('paithani')) return 'Pure Silk';
  if (combined.includes('organza')) return 'Organza';
  if (combined.includes('georgette')) return 'Georgette';
  if (combined.includes('chiffon')) return 'Chiffon';
  if (combined.includes('tussar')) return 'Tussar Silk';
  if (combined.includes('chanderi')) return 'Chanderi';
  if (combined.includes('linen')) return 'Linen';
  if (combined.includes('cotton')) return 'Pure Cotton';
  if (combined.includes('net') || combined.includes('sequin')) return 'Net / Sequin Mesh';
  if (combined.includes('silk')) return 'Pure Silk';

  return ''; // Keep available for manual selection if category/type is ambiguous
};

export default {
  FABRIC_OPTIONS,
  OCCASION_OPTIONS,
  PATTERN_OPTIONS,
  WORK_TYPE_OPTIONS,
  WASH_CARE_OPTIONS,
  DEFAULT_SAREE_TYPES,
  CATEGORY_SAREE_TYPE_MAP,
  getSelectOptionsWithSavedValue,
  getSareeTypesForCategory,
  getDefaultSareeTypeForCategory,
  getDefaultFabricForCategoryOrType
};
