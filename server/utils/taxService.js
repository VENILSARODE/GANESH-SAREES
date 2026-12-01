/**
 * Centralized Tax & GST Calculation Engine for Ganesh Sarees POS
 * Rules:
 * - GST is strictly INCLUSIVE in customer selling prices.
 * - Customer payable amount must NEVER increase.
 * - CGST + SGST for Intra-state (same state as store) / default walk-in.
 * - IGST for Inter-state (different state).
 * - Per-item GST override support with fallback to default GST rate.
 */

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * Calculate GST Breakdown for an order
 * @param {Object} taxConfig - Current or snapshot TaxConfig
 * @param {Array} items - Array of order item objects { price, quantity, itemDiscount, gstRateOverride, hsnCode }
 * @param {Number} totalDiscount - Bill-level discount (coupon or flat discount)
 * @param {String} customerState - Customer's state (optional)
 * @returns {Object} { gstEnabled, taxType, taxableAmount, cgst, sgst, igst, totalGst, itemsTax }
 */
const calculateOrderTax = (taxConfig, items = [], totalDiscount = 0, customerState = '') => {
  const isEnabled = Boolean(taxConfig && taxConfig.gstEnabled);
  const defaultRate = Number(taxConfig?.defaultGstRate ?? 5);
  const cgstRateCfg = Number(taxConfig?.cgstRate ?? 2.5);
  const sgstRateCfg = Number(taxConfig?.sgstRate ?? 2.5);
  const igstRateCfg = Number(taxConfig?.igstRate ?? 5);
  const businessState = taxConfig?.businessState || 'Karnataka';
  const defaultHsn = taxConfig?.defaultHsn || '5007';

  // Determine Inter-state vs Intra-state
  let isInterState = false;
  if (customerState && customerState.trim() && businessState) {
    const custClean = customerState.trim().toLowerCase();
    const bizClean = businessState.trim().toLowerCase();
    if (custClean !== bizClean && custClean !== 'walk-in' && custClean !== 'local') {
      isInterState = true;
    }
  }
  const taxType = !isEnabled ? 'NONE' : (isInterState ? 'INTER_STATE' : 'INTRA_STATE');

  // Compute items gross total before bill discount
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
      gstin: taxConfig?.gstin || '',
      businessName: taxConfig?.businessName || 'Ganesh Sarees',
      businessState,
      customerState: customerState || businessState,
      taxType: 'NONE',
      taxMode: 'inclusive',
      defaultGstRate: 0,
      subTotal: round2(subTotal),
      totalDiscount: round2(finalDiscount),
      totalCustomerPayable: round2(totalCustomerPayable),
      taxableAmount: round2(totalCustomerPayable),
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalGst: 0,
      defaultHsn,
      itemsTax: itemGrossList.map(it => ({
        sku: it.sku,
        name: it.name,
        quantity: it.qty,
        price: it.price,
        hsnCode: it.hsnCode || defaultHsn,
        gstRate: 0,
        payableAmount: round2(it.itemGross),
        taxableAmount: round2(it.itemGross),
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalGst: 0
      }))
    };
  }

  // Calculate proportional discount and GST per item
  let cumulativeTaxable = 0;
  let cumulativeCgst = 0;
  let cumulativeSgst = 0;
  let cumulativeIgst = 0;
  let cumulativeGst = 0;

  const itemsTax = itemGrossList.map(it => {
    const itemShareOfDiscount = totalGross > 0 ? (it.itemGross / totalGross) * finalDiscount : 0;
    const itemPayable = Math.max(0, it.itemGross - itemShareOfDiscount);
    
    // Effective GST rate: product override or default
    const effectiveRate = (it.gstRateOverride !== undefined && it.gstRateOverride !== null && !isNaN(Number(it.gstRateOverride)) && Number(it.gstRateOverride) >= 0)
      ? Number(it.gstRateOverride)
      : defaultRate;

    const itemHsn = it.hsnCode || defaultHsn;

    let itemTaxable = itemPayable;
    let itemGst = 0;
    let itemCgst = 0;
    let itemSgst = 0;
    let itemIgst = 0;

    if (effectiveRate > 0) {
      // GST-inclusive extraction formula: Taxable = Payable / (1 + Rate / 100)
      itemTaxable = itemPayable / (1 + effectiveRate / 100);
      itemGst = itemPayable - itemTaxable;

      if (isInterState) {
        itemIgst = itemGst;
      } else {
        // Intra-state split between CGST and SGST
        itemCgst = itemGst / 2;
        itemSgst = itemGst / 2;
      }
    }

    cumulativeTaxable += itemTaxable;
    cumulativeCgst += itemCgst;
    cumulativeSgst += itemSgst;
    cumulativeIgst += itemIgst;
    cumulativeGst += itemGst;

    return {
      product: it.product,
      variantId: it.variantId,
      sku: it.sku,
      name: it.name,
      quantity: it.qty,
      price: it.price,
      hsnCode: itemHsn,
      gstRate: effectiveRate,
      payableAmount: round2(itemPayable),
      taxableAmount: round2(itemTaxable),
      cgst: round2(itemCgst),
      sgst: round2(itemSgst),
      igst: round2(itemIgst),
      totalGst: round2(itemGst)
    };
  });

  return {
    gstEnabled: true,
    gstin: taxConfig?.gstin || '29ABCDE1234F1Z5',
    businessName: taxConfig?.businessName || 'Ganesh Sarees',
    businessState,
    customerState: customerState || businessState,
    taxType,
    taxMode: 'inclusive',
    defaultGstRate: defaultRate,
    cgstRate: cgstRateCfg,
    sgstRate: sgstRateCfg,
    igstRate: igstRateCfg,
    defaultHsn,
    subTotal: round2(subTotal),
    totalDiscount: round2(finalDiscount),
    totalCustomerPayable: round2(totalCustomerPayable),
    taxableAmount: round2(cumulativeTaxable),
    cgst: round2(cumulativeCgst),
    sgst: round2(cumulativeSgst),
    igst: round2(cumulativeIgst),
    totalGst: round2(cumulativeGst),
    itemsTax
  };
};

module.exports = {
  calculateOrderTax,
  round2
};
