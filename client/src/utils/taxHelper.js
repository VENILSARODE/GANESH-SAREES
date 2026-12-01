/**
 * Client-Side Tax & GST Calculation Helper for Ganesh Sarees POS Console
 */

export const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Delhi',
  'Jammu & Kashmir',
  'Ladakh',
  'Puducherry',
  'Chandigarh',
  'Other'
];

/**
 * Validate standard Indian GSTIN format (15 characters alphanumeric)
 * Example: 29ABCDE1234F1Z5
 */
export const validateGSTIN = (gstin) => {
  if (!gstin || !gstin.trim()) return true; // Optional if not provided
  const clean = gstin.trim().toUpperCase();
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return gstRegex.test(clean);
};

/**
 * Calculate client-side GST breakdown preview
 */
export const calculateClientGST = (taxConfig, items = [], totalDiscount = 0, customerState = '') => {
  const isEnabled = Boolean(taxConfig && taxConfig.gstEnabled);
  const defaultRate = Number(taxConfig?.defaultGstRate ?? 5);
  const businessState = taxConfig?.businessState || 'Karnataka';
  const defaultHsn = taxConfig?.defaultHsn || '5007';

  let isInterState = false;
  if (customerState && customerState.trim() && businessState) {
    const custClean = customerState.trim().toLowerCase();
    const bizClean = businessState.trim().toLowerCase();
    if (custClean !== bizClean && custClean !== 'walk-in' && custClean !== 'local') {
      isInterState = true;
    }
  }
  const taxType = !isEnabled ? 'NONE' : (isInterState ? 'INTER_STATE' : 'INTRA_STATE');

  const itemGrossList = items.map(item => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const price = Math.max(0, Number(item.price || 0));
    const itemDisc = Math.max(0, Number(item.itemDiscount || 0));
    const gross = Math.max(0, (price * qty) - itemDisc);
    return { ...item, qty, price, itemGross: gross };
  });

  const subTotal = itemGrossList.reduce((sum, it) => sum + (it.price * it.qty), 0);
  const totalGross = itemGrossList.reduce((sum, it) => sum + it.itemGross, 0);
  const finalDiscount = Math.min(totalGross, Math.max(0, Number(totalDiscount || 0)));
  const totalCustomerPayable = Math.max(0, totalGross - finalDiscount);

  if (!isEnabled) {
    return {
      gstEnabled: false,
      taxType: 'NONE',
      subTotal: round2(subTotal),
      totalDiscount: round2(finalDiscount),
      totalCustomerPayable: round2(totalCustomerPayable),
      taxableAmount: round2(totalCustomerPayable),
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalGst: 0
    };
  }

  let cumulativeTaxable = 0;
  let cumulativeCgst = 0;
  let cumulativeSgst = 0;
  let cumulativeIgst = 0;
  let cumulativeGst = 0;

  itemGrossList.forEach(it => {
    const itemShareOfDiscount = totalGross > 0 ? (it.itemGross / totalGross) * finalDiscount : 0;
    const itemPayable = Math.max(0, it.itemGross - itemShareOfDiscount);
    const effectiveRate = (it.gstRateOverride !== undefined && it.gstRateOverride !== null && !isNaN(Number(it.gstRateOverride)) && Number(it.gstRateOverride) >= 0)
      ? Number(it.gstRateOverride)
      : defaultRate;

    let itemTaxable = itemPayable;
    let itemGst = 0;
    let itemCgst = 0;
    let itemSgst = 0;
    let itemIgst = 0;

    if (effectiveRate > 0) {
      itemTaxable = itemPayable / (1 + effectiveRate / 100);
      itemGst = itemPayable - itemTaxable;

      if (isInterState) {
        itemIgst = itemGst;
      } else {
        itemCgst = itemGst / 2;
        itemSgst = itemGst / 2;
      }
    }

    cumulativeTaxable += itemTaxable;
    cumulativeCgst += itemCgst;
    cumulativeSgst += itemSgst;
    cumulativeIgst += itemIgst;
    cumulativeGst += itemGst;
  });

  return {
    gstEnabled: true,
    taxType,
    taxMode: 'inclusive',
    defaultGstRate: defaultRate,
    subTotal: round2(subTotal),
    totalDiscount: round2(finalDiscount),
    totalCustomerPayable: round2(totalCustomerPayable),
    taxableAmount: round2(cumulativeTaxable),
    cgst: round2(cumulativeCgst),
    sgst: round2(cumulativeSgst),
    igst: round2(cumulativeIgst),
    totalGst: round2(cumulativeGst)
  };
};
