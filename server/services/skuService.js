const Counter = require('../models/Counter');
const Category = require('../models/Category');
const Product = require('../models/Product');

// Canonical category code mapping lookup
const CATEGORY_CODE_MAP = {
  'cotton': 'CT',
  'cotton sarees': 'CT',
  'banarasi': 'BAN',
  'banarasi sarees': 'BAN',
  'kanjivaram': 'KAN',
  'kanjivaram sarees': 'KAN',
  'kanchipuram': 'KAN',
  'silk': 'SLK',
  'silk sarees': 'SLK',
  'organza': 'ORG',
  'organza sarees': 'ORG',
  'chiffon': 'CHI',
  'chiffon & georgette': 'CHI',
  'chiffon sarees': 'CHI',
  'georgette': 'GEO',
  'georgette sarees': 'GEO',
  'designer': 'DES',
  'designer sarees': 'DES',
  'linen': 'LIN',
  'linen sarees': 'LIN',
  'chanderi': 'CHN',
  'chanderi sarees': 'CHN',
  'paithani': 'PAI',
  'paithani sarees': 'PAI',
  'tussar': 'TUS',
  'tussar silk': 'TUS',
  'tussar silk sarees': 'TUS',
  'net': 'NET',
  'net & sequin': 'NET',
  'net & sequin sarees': 'NET',
  'printed': 'PRT',
  'printed sarees': 'PRT',
  'mysore': 'MYS',
  'mysore silk': 'MYS',
  'crepe': 'CRP',
  'patola': 'PAT',
  'bandhani': 'BDH'
};

/**
 * Derive a clean, uppercase 2-4 character code from category name
 */
const deriveCategoryCode = (name) => {
  if (!name) return 'GEN';
  const clean = name.toString().trim().toLowerCase();
  
  if (CATEGORY_CODE_MAP[clean]) {
    return CATEGORY_CODE_MAP[clean];
  }

  // Check prefix match in map
  for (const [key, code] of Object.entries(CATEGORY_CODE_MAP)) {
    if (clean.includes(key)) return code;
  }

  // Fallback: strip spaces and non-alphanumeric, pick first 3 letters uppercase
  const lettersOnly = clean.replace(/[^a-z0-9]/g, '').toUpperCase();
  if (lettersOnly.length >= 3) {
    return lettersOnly.slice(0, 3);
  }
  return (lettersOnly + 'CAT').slice(0, 3);
};

/**
 * Resolve category code string from either category ID or code string
 */
const resolveCategoryCode = async (categoryIdentifier) => {
  if (!categoryIdentifier) return 'GEN';

  const str = categoryIdentifier.toString().trim();

  // If already 2-4 uppercase characters, check if it's a code
  if (/^[A-Z0-9]{2,6}$/i.test(str) && str.length <= 5) {
    return str.toUpperCase();
  }

  // Try finding category by ObjectId, slug, or name
  let catDoc = null;
  if (str.length === 24 && /^[0-9a-fA-F]{24}$/.test(str)) {
    catDoc = await Category.findById(str);
  }
  if (!catDoc) {
    catDoc = await Category.findOne({
      $or: [
        { code: str.toUpperCase() },
        { slug: str.toLowerCase() },
        { name: new RegExp(`^${str}$`, 'i') }
      ]
    });
  }

  if (catDoc && catDoc.code) {
    return catDoc.code.toUpperCase();
  }
  if (catDoc && catDoc.name) {
    return deriveCategoryCode(catDoc.name);
  }

  return deriveCategoryCode(str);
};

/**
 * Atomic next SKU generation:
 * Format: GS-[CATEGORY_CODE]-[SEQUENTIAL_NUMBER] (e.g. GS-CT-001, GS-BAN-005)
 * Safe against race conditions and non-reusable upon product deletion.
 */
const getNextSKU = async (categoryIdentifier) => {
  const code = await resolveCategoryCode(categoryIdentifier);
  const counterKey = `sku_cat_${code.toUpperCase()}`;

  let isUnique = false;
  let candidateSKU = '';

  while (!isUnique) {
    const counterDoc = await Counter.findOneAndUpdate(
      { id: counterKey },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const seqNumber = String(counterDoc.seq).padStart(3, '0');
    candidateSKU = `GS-${code.toUpperCase()}-${seqNumber}`;

    // Verify database uniqueness
    const exists = await Product.findOne({
      $or: [
        { sku: candidateSKU },
        { 'variants.sku': candidateSKU }
      ]
    });

    if (!exists) {
      isUnique = true;
    }
  }

  return candidateSKU;
};

/**
 * Peek next SKU for live UI preview without incrementing the counter
 */
const peekNextSKU = async (categoryIdentifier) => {
  const code = await resolveCategoryCode(categoryIdentifier);
  const counterKey = `sku_cat_${code.toUpperCase()}`;

  const counterDoc = await Counter.findOne({ id: counterKey });
  const currentSeq = counterDoc ? counterDoc.seq : 0;
  const nextSeq = currentSeq + 1;
  const seqNumber = String(nextSeq).padStart(3, '0');

  return {
    code: code.toUpperCase(),
    nextSku: `GS-${code.toUpperCase()}-${seqNumber}`,
    seq: nextSeq
  };
};

/**
 * Helper to generate variant SKU from base SKU and index/color
 * Format: GS-BAN-005-1, GS-BAN-005-2, etc.
 */
const generateVariantSKU = (baseSku, colorName, index = 1) => {
  if (!baseSku) baseSku = 'GS-VAR';
  return `${baseSku}-${index}`;
};

module.exports = {
  deriveCategoryCode,
  resolveCategoryCode,
  getNextSKU,
  peekNextSKU,
  generateVariantSKU,
  CATEGORY_CODE_MAP
};
