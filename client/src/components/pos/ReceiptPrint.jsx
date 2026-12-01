import React from 'react';
import { Printer, X, CheckCircle2, RotateCcw } from 'lucide-react';
import Barcode from '../common/Barcode';
import { useStore } from '../../context/StoreContext';
import { formatDateTime } from '../../utils/dateHelper';

/**
 * Reusable Retail Receipt Component for Ganesh Sarees
 * Suitable for:
 * - A4 Desktop Printing
 * - 80mm / 3-inch POS Thermal Receipt Printers
 * - 58mm POS Receipt Printers
 */

/**
 * Triggers clean, isolated 80mm thermal receipt printing via a dedicated invisible iframe.
 * Sized strictly for 80mm / 3-inch continuous roll thermal printers (e.g., POS80).
 * Configured with an exact 5mm left margin (shifted away from the edge) and 5mm right margin,
 * high-contrast dark stroke weights for crisp visibility, and relaxed vertical spacing.
 */
const trigger80mmPrint = (element, title) => {
  if (!element) {
    window.print();
    return;
  }

  try {
    let iframe = document.getElementById('gs-receipt-print-frame');
    if (iframe) {
      try {
        iframe.parentNode.removeChild(iframe);
      } catch (e) {}
    }

    iframe = document.createElement('iframe');
    iframe.id = 'gs-receipt-print-frame';
    iframe.name = 'gs-receipt-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.top = '0';
    iframe.style.left = '0';
    iframe.style.width = '80mm';
    iframe.style.height = '100vh';
    iframe.style.border = 'none';
    iframe.style.opacity = '0.01';
    iframe.style.pointerEvents = 'none';
    iframe.style.zIndex = '-1';
    document.body.appendChild(iframe);

    const printHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title || 'Tax_Invoice'}</title>
  <style>
    @page {
      size: 80mm auto;
      margin: 0mm;
    }
    *, *::before, *::after {
      box-sizing: border-box !important;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: 80mm !important;
      max-width: 80mm !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #000000 !important;
      font-family: 'Segoe UI', Arial, sans-serif !important;
      font-size: 10px;
      font-weight: 400 !important;
      line-height: 1.25;
      visibility: visible !important;
      -webkit-font-smoothing: antialiased;
    }
    /* Shifted 5mm towards the left side (padding-left: 0mm) and 8mm safe right margin */
    .thermal-receipt-80mm {
      width: 80mm !important;
      max-width: 80mm !important;
      margin: 0 !important;
      padding-left: 0mm !important;
      padding-right: 8mm !important;
      padding-top: 2mm !important;
      padding-bottom: 12mm !important;
      background: #ffffff !important;
      color: #000000 !important;
      visibility: visible !important;
      overflow: visible !important;
      box-sizing: border-box !important;
      font-family: 'Segoe UI', Arial, sans-serif !important;
      font-weight: 400 !important;
    }
    .thermal-receipt-80mm * {
      visibility: visible !important;
      box-sizing: border-box !important;
      font-family: 'Segoe UI', Arial, sans-serif !important;
    }
    /* Reset screen modal card padding/borders */
    .thermal-receipt-80mm > div {
      border: none !important;
      padding: 0 !important;
      margin: 0 !important;
      box-shadow: none !important;
      border-radius: 0 !important;
      background: transparent !important;
    }

    /* All text pitch black #000000 to eliminate faint dithering */
    p, span, td, th, strong, div, h1, h2, h3, a, b, i {
      color: #000000 !important;
      -webkit-text-fill-color: #000000 !important;
    }

    /* Headings & Store Name */
    h1 {
      font-family: 'Segoe UI', Arial, sans-serif !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      letter-spacing: 0.5px !important;
      line-height: 1.2 !important;
      text-align: center !important;
      margin-bottom: 2px !important;
      color: #000000 !important;
    }
    .font-mono { font-family: 'Segoe UI', 'Consolas', monospace !important; }
    .text-center { text-align: center !important; }
    .text-right { text-align: right !important; }
    .text-left { text-align: left !important; }
    .uppercase { text-transform: uppercase !important; }
    .italic { font-style: italic !important; }
    .line-through { text-decoration: line-through !important; }
    .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .break-words { word-break: break-word !important; overflow-wrap: break-word !important; }

    /* Normal plain Segoe UI font weights - clear and not thick */
    .font-normal { font-weight: 400 !important; }
    .font-medium { font-weight: 500 !important; }
    .font-semibold { font-weight: 600 !important; }
    .font-bold { font-weight: 600 !important; }
    .font-extrabold { font-weight: 600 !important; }
    .font-black { font-weight: 700 !important; }
    strong, b { font-weight: 600 !important; }

    /* Font Sizes with clear visibility */
    .text-sm { font-size: 12.5px !important; }
    .text-xs { font-size: 10.5px !important; }
    .text-\\[10px\\] { font-size: 9.5px !important; }
    .text-\\[9\\.5px\\] { font-size: 9px !important; }
    .text-\\[9px\\] { font-size: 8.5px !important; }
    .text-\\[8\\.5px\\] { font-size: 8px !important; }
    .text-\\[8px\\] { font-size: 8px !important; }

    /* Layout & Alignment */
    .grid { display: grid !important; }
    .grid-cols-2 { display: grid !important; grid-template-columns: 55% 45% !important; }
    .flex { display: flex !important; }
    .justify-between { justify-content: space-between !important; }
    .justify-center { justify-content: center !important; }
    .justify-end { justify-content: flex-end !important; }
    .items-center { align-items: center !important; }
    .items-start { align-items: flex-start !important; }
    .flex-wrap { flex-wrap: wrap !important; }
    .flex-1 { flex: 1 1 0% !important; }
    .min-w-0 { min-width: 0 !important; }
    .whitespace-nowrap { white-space: nowrap !important; }
    .gap-1 { gap: 2px !important; }
    .gap-1\\.5 { gap: 3px !important; }
    .gap-2 { gap: 4px !important; }

    /* Clean Two-Column Layout for Metadata: Strictly side-by-side on all screens/print */
    .receipt-metadata-two-col {
      display: flex !important;
      flex-direction: row !important;
      justify-content: space-between !important;
      align-items: flex-start !important;
      width: 100% !important;
      box-sizing: border-box !important;
    }
    .receipt-metadata-col-left {
      flex: 0 0 55% !important;
      width: 55% !important;
      max-width: 55% !important;
      text-align: left !important;
      box-sizing: border-box !important;
      min-width: 0 !important;
      overflow-wrap: break-word !important;
      word-break: break-word !important;
    }
    .receipt-metadata-col-right {
      flex: 0 0 45% !important;
      width: 45% !important;
      max-width: 45% !important;
      text-align: right !important;
      box-sizing: border-box !important;
      min-width: 0 !important;
      overflow-wrap: break-word !important;
      word-break: break-word !important;
    }

    /* Clean Solid Separator Lines */
    .border-b { border-bottom: 1px solid #000000 !important; padding-bottom: 3px !important; margin-bottom: 3px !important; }
    .border-t { border-top: 1px solid #000000 !important; padding-top: 3px !important; margin-top: 3px !important; }
    .border-dashed { border-style: solid !important; border-color: #000000 !important; }
    .border { border: 1px solid #000000 !important; }
    .rounded { border-radius: 2px !important; }
    .inline-block { display: inline-block !important; }
    .block { display: block !important; }
    .w-full { width: 100% !important; }

    /* Compact, balanced vertical rhythm */
    .space-y-0\\.5 > * + * { margin-top: 1.5px !important; }
    .space-y-1 > * + * { margin-top: 2px !important; }
    .space-y-1\\.5 > * + * { margin-top: 3px !important; }
    .space-y-2 > * + * { margin-top: 4px !important; }
    .space-y-2\\.5 > * + * { margin-top: 4.5px !important; }
    .space-y-3 > * + * { margin-top: 5px !important; }
    .py-0\\.5 { padding-top: 1.5px !important; padding-bottom: 1.5px !important; }
    .py-1 { padding-top: 2px !important; padding-bottom: 2px !important; }
    .py-1\\.5 { padding-top: 2.5px !important; padding-bottom: 2.5px !important; }
    .py-2 { padding-top: 3px !important; padding-bottom: 3px !important; }
    .px-1 { padding-left: 2px !important; padding-right: 2px !important; }
    .px-2\\.5 { padding-left: 6px !important; padding-right: 6px !important; }
    .px-3 { padding-left: 8px !important; padding-right: 8px !important; }
    .pb-1 { padding-bottom: 2px !important; }
    .pb-1\\.5 { padding-bottom: 2.5px !important; }
    .pb-2 { padding-bottom: 3px !important; }
    .pb-2\\.5 { padding-bottom: 3.5px !important; }
    .pt-0\\.5 { padding-top: 1.5px !important; }
    .pt-1 { padding-top: 2px !important; }
    .pt-1\\.5 { padding-top: 2.5px !important; }
    .pt-2 { padding-top: 3px !important; }
    .my-1 { margin-top: 2.5px !important; margin-bottom: 2.5px !important; }
    .my-1\\.5 { margin-top: 3px !important; margin-bottom: 3px !important; }
    .mt-0\\.5 { margin-top: 1.5px !important; }
    .mt-1 { margin-top: 2px !important; }
    .mt-1\\.5 { margin-top: 2.5px !important; }

    /* Tables: Strictly constrained to 70mm usable content width */
    table {
      width: 100% !important;
      max-width: 100% !important;
      border-collapse: collapse !important;
      font-size: 10px !important;
      table-layout: fixed !important;
    }
    th, td {
      padding: 2.5px 0 !important;
      vertical-align: top !important;
    }
    th {
      border-bottom: 1px solid #000000 !important;
      font-weight: 600 !important;
      font-size: 9.5px !important;
      text-transform: uppercase !important;
      letter-spacing: 0.3px !important;
      padding-bottom: 3px !important;
    }
    td {
      border-bottom: none !important;
    }
    th:nth-child(1), td:nth-child(1) {
      width: 46% !important;
      text-align: left !important;
      word-break: break-word !important;
      overflow-wrap: break-word !important;
      padding-right: 3px !important;
    }
    th:nth-child(2), td:nth-child(2) {
      width: 12% !important;
      text-align: center !important;
      white-space: nowrap !important;
    }
    th:nth-child(3), td:nth-child(3) {
      width: 21% !important;
      text-align: right !important;
      white-space: nowrap !important;
      padding-right: 2px !important;
    }
    th:nth-child(4), td:nth-child(4) {
      width: 21% !important;
      text-align: right !important;
      white-space: nowrap !important;
      font-variant-numeric: tabular-nums !important;
    }

    /* Remove decorative boxes around GST, totals, savings */
    .bg-gray-50, .bg-emerald-50, .bg-red-100, .bg-gray-50\\/80 {
      background-color: transparent !important;
      border: none !important;
      padding: 0 !important;
      border-radius: 0 !important;
    }

    /* Barcode centered, solid pure black bars, transparent background */
    svg {
      display: block !important;
      margin: 4px auto 2px auto !important;
      max-width: 60mm !important;
      height: 28px !important;
      background: transparent !important;
    }
    /* Prevent any full-width background rect from being drawn or filled black */
    svg > rect {
      display: none !important;
      fill: none !important;
    }
    /* Only barcode stripes inside <g> are filled with solid black */
    svg g rect {
      fill: #000000 !important;
    }

    /* Screen Elements */
    .no-print {
      display: none !important;
    }
  </style>
</head>
<body>
  <div class="pos-receipt-print-wrapper thermal-receipt-80mm">
    ${element.innerHTML}
  </div>
</body>
</html>`;

    const doc = iframe.contentDocument || iframe.contentWindow.document;
    doc.open();
    doc.write(printHtml);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        console.warn('Iframe print error, falling back to window.print():', err);
        window.print();
      }
    }, 250);
  } catch (err) {
    console.warn('Iframe creation error, falling back to window.print():', err);
    window.print();
  }
};

const ReceiptPrint = ({
  sale,
  returnTx,
  onClose,
  isReturn = false,
  customTitle = null,
  autoPrint = false
}) => {
  const { settings } = useStore();
  const returnReceiptRef = React.useRef(null);
  const saleReceiptRef = React.useRef(null);

  React.useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        const targetEl = isReturn ? returnReceiptRef.current : saleReceiptRef.current;
        const docTitle = isReturn 
          ? (returnTx?.returnId || 'Return_Receipt') 
          : (sale?.orderNumber || 'Tax_Invoice');
        trigger80mmPrint(targetEl, docTitle);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [autoPrint, isReturn, returnTx, sale]);

  // Store brand resolution - Defaults cleanly to SHREE GANESH SAREE CENTRE
  const storeName = settings?.storeName && settings.storeName !== 'GANESH SAREES'
    ? settings.storeName
    : 'SHREE GANESH SAREE CENTRE';
  const storeAddress = settings?.storeAddress || 'Near Jain Market, Car Street, Ballari, Karnataka 583101';
  const storePhone = settings?.storePhone || '+91 94481 36723';
  const storeEmail = settings?.storeEmail || 'support@ganeshsarees.com';
  const storeGst = sale?.gstDetails?.gstin || returnTx?.gstDetails?.gstin || settings?.gstNumber || '29ABCDE1234F1Z5';

  // If return/exchange voucher
  if (isReturn && returnTx) {
    const isExchange = returnTx.transactionType === 'EXCHANGE';
    const returnId = returnTx.returnId || (isExchange ? 'GS-EXC-000000' : 'GS-RET-000000');
    const origBill = returnTx.originalBill || '-';
    const txDate = formatDateTime(returnTx.createdAt || Date.now(), { timeFormat: '12h' });
    const customerName = returnTx.customerName || 'Walk-in Customer';
    const customerPhone = returnTx.customerPhone || '';
    const cashierName = returnTx.cashier?.name || 'Store Cashier';

    const handlePrint = () => {
      trigger80mmPrint(returnReceiptRef.current, returnId);
    };

    return (
      <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0 print:overflow-visible">
        <div className="bg-white rounded-xl max-w-sm w-full p-4 sm:p-5 shadow-2xl space-y-3 my-auto relative animate-in fade-in zoom-in-95 print:shadow-none print:border-none print:p-0 print:w-full print:max-w-none">
          
          {/* Modal Header (Screen Only) */}
          <div className="flex justify-between items-center border-b border-gray-100 pb-2.5 no-print">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-saree-maroon/10 text-saree-maroon flex items-center justify-center">
                <RotateCcw size={16} />
              </div>
              <div>
                <h3 className="font-playfair font-bold text-xs text-gray-900 leading-tight">
                  {customTitle || (isExchange ? 'Exchange Receipt' : 'Return Voucher')}
                </h3>
                <p className="text-[9.5px] text-gray-500 font-mono">Ref: {returnId}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition"
            >
              <X size={16} />
            </button>
          </div>

          {/* PRINTABLE RECEIPT CONTENT CONTAINER */}
          <div className="pos-receipt-print-wrapper" ref={returnReceiptRef}>
            <div className="bg-white p-3 sm:p-4 border border-gray-200 rounded text-gray-900 font-sans text-xs space-y-2 print:border-none print:p-0 print:m-0">
              
              {/* STORE BRAND HEADER */}
              <div className="text-center space-y-0.5 border-b border-gray-300 pb-2 my-1">
                <h1 className="text-base font-semibold text-gray-950 uppercase tracking-wide leading-tight text-center">
                  {storeName}
                </h1>
                <p className="text-[10px] font-normal text-gray-800 tracking-normal pt-0.5">
                  Traditional Elegance for Every Occasion
                </p>
                <p className="text-[9.5px] font-normal text-gray-700 leading-tight pt-0.5">
                  {storeAddress}
                </p>
                <p className="text-[9.5px] font-normal text-gray-700">
                  Ph: {storePhone} {storeGst ? `• GSTIN: ${storeGst}` : ''}
                </p>
                <div className="pt-1">
                  <span className="inline-block px-2.5 py-0.5 text-[9.5px] font-semibold uppercase border border-gray-800 rounded text-gray-950 tracking-wider">
                    {isExchange ? '★ OFFICIAL EXCHANGE RECEIPT ★' : '★ OFFICIAL RETURN RECEIPT ★'}
                  </span>
                </div>
              </div>

              {/* TRANSACTION METADATA */}
              <div className="receipt-metadata-two-col flex justify-between items-start text-[9.5px] border-b border-gray-300 pb-2 my-1 leading-snug w-full">
                <div className="receipt-metadata-col-left space-y-0.5 text-left">
                  <p><span className="font-normal text-gray-700">Receipt No:</span> <strong className="font-mono font-semibold text-gray-950 break-words">{returnId}</strong></p>
                  <p><span className="font-normal text-gray-700">Original Bill:</span> <strong className="font-mono font-semibold text-gray-950 break-words">{origBill}</strong></p>
                  <p><span className="font-normal text-gray-700">Date & Time:</span> <span className="font-medium text-gray-950">{txDate}</span></p>
                  <p><span className="font-normal text-gray-700">Cashier:</span> <span className="font-normal text-gray-900">{cashierName}</span></p>
                </div>
                <div className="receipt-metadata-col-right space-y-0.5 text-right">
                  <p><span className="font-normal text-gray-700">Customer:</span> <strong className="font-semibold text-gray-950 break-words">{customerName}</strong></p>
                  {customerPhone && <p><span className="font-normal text-gray-700">Phone:</span> <span className="font-normal text-gray-950">{customerPhone}</span></p>}
                  <p><span className="font-normal text-gray-700">Type:</span> <strong className="text-purple-800 uppercase font-semibold">{returnTx.transactionType || 'EXCHANGE'}</strong></p>
                  <p><span className="font-normal text-gray-700">Status:</span> <strong className="text-emerald-800 uppercase font-semibold">{returnTx.status || 'COMPLETED'}</strong></p>
                </div>
              </div>

              {/* RETURNED ITEMS */}
              <div className="space-y-1.5 text-xs py-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9.5px] font-bold uppercase text-red-700 tracking-wider">
                    [ Returned Saree Details ]
                  </span>
                </div>
                {returnTx.items && returnTx.items.length > 0 && returnTx.items.map((it, idx) => {
                  const itColor = it.colorName && !/^(standard|default|regular|n\/?a|none)$/i.test(String(it.colorName).trim()) ? it.colorName.trim() : null;
                  const itSku = it.sku && it.sku !== 'MANUAL-SALE' && it.sku !== 'GS-SAREE' ? it.sku : null;
                  return (
                    <div key={idx} className="border-b border-gray-100 pb-1.5 text-[10.5px] flex justify-between items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-gray-950 leading-tight break-words">{it.name}</p>
                        {(itSku || itColor) && (
                          <p className="text-[9px] text-gray-600 font-mono font-medium">
                            {itSku ? `SKU: ${itSku}` : ''}{itSku && itColor ? ' • ' : ''}{itColor ? `Color: ${itColor}` : ''}
                          </p>
                        )}
                        {it.reason && (
                          <p className="text-[9px] text-red-700 font-medium italic">Reason: {it.reason}</p>
                        )}
                      </div>
                      <div className="text-right whitespace-nowrap">
                        <p className="text-[10px] text-gray-800 font-semibold">{it.quantity} × ₹{Number(it.price || 0).toLocaleString('en-IN')}</p>
                        <p className="font-bold text-gray-950">₹{(Number(it.quantity || 1) * Number(it.price || 0)).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* REPLACEMENT ITEM (IF EXCHANGE) */}
              {isExchange && returnTx.replacementItem && (
                <div className="space-y-1.5 text-xs pt-1.5">
                  <span className="text-[9.5px] font-bold uppercase text-purple-800 tracking-wider">
                    [ Replacement Saree Issued ]
                  </span>
                  {(() => {
                    const rep = returnTx.replacementItem;
                    const repColor = rep.colorName && !/^(standard|default|regular|n\/?a|none)$/i.test(String(rep.colorName).trim()) ? rep.colorName.trim() : null;
                    const repSku = rep.sku && rep.sku !== 'MANUAL-SALE' && rep.sku !== 'GS-SAREE' ? rep.sku : null;
                    return (
                      <div className="border-b border-gray-100 pb-1.5 text-[10.5px] flex justify-between items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-blue-950 leading-tight break-words">{rep.name}</p>
                          {(repSku || repColor) && (
                            <p className="text-[9px] text-gray-600 font-mono font-medium">
                              {repSku ? `SKU: ${repSku}` : ''}{repSku && repColor ? ' • ' : ''}{repColor ? `Color: ${repColor}` : ''}
                            </p>
                          )}
                        </div>
                        <div className="text-right whitespace-nowrap">
                          <p className="text-[10px] text-gray-800 font-semibold">{rep.quantity || 1} × ₹{Number(rep.price || 0).toLocaleString('en-IN')}</p>
                          <p className="font-bold text-gray-950">₹{(Number(rep.quantity || 1) * Number(rep.price || 0)).toLocaleString('en-IN')}</p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* FINANCIAL SETTLEMENT SUMMARY */}
              <div className="py-2 space-y-1.5 text-xs border-t border-b border-gray-300 my-1.5">
                {(() => {
                  const returnVal = (returnTx.items || []).reduce((sum, it) => sum + (Number(it.quantity || 1) * Number(it.price || 0)), 0);
                  const replQty = Number(returnTx.replacementItem?.quantity || 1);
                  const replPrice = Number(returnTx.replacementItem?.price || 0);
                  const replVal = replPrice * replQty;
                  
                  return (
                    <>
                      {isExchange && (
                        <div className="space-y-1 border-b border-gray-200 pb-1.5 text-[10px] text-gray-800">
                          <div className="flex justify-between">
                            <span className="font-semibold">Returned Saree Credit Value:</span>
                            <span className="font-bold text-gray-950">₹{returnVal.toLocaleString('en-IN')}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-semibold">Replacement Saree Amount:</span>
                            <span className="font-bold text-gray-950">₹{replVal.toLocaleString('en-IN')}</span>
                          </div>
                        </div>
                      )}

                      {!isExchange ? (
                        <div className="flex justify-between items-center font-bold text-red-700 text-xs py-1">
                          <span>Total Refund Issued ({returnTx.refundMethod || 'Cash'}):</span>
                          <span>₹{Number(returnTx.refundAmount || 0).toLocaleString('en-IN')}</span>
                        </div>
                      ) : returnTx.priceDifference > 0 ? (
                        <div className="flex justify-between items-center font-bold text-emerald-800 text-xs py-1">
                          <span>Additional Amount Paid ({returnTx.paymentMethod || 'Cash'}):</span>
                          <span>+₹{Number(returnTx.additionalPayment || returnTx.priceDifference).toLocaleString('en-IN')}</span>
                        </div>
                      ) : returnTx.priceDifference < 0 ? (
                        <div className="flex justify-between items-center font-bold text-red-700 text-xs py-1">
                          <span>Difference Refunded ({returnTx.refundMethod || 'Cash'}):</span>
                          <span>-₹{Number(returnTx.refundAmount || Math.abs(returnTx.priceDifference)).toLocaleString('en-IN')}</span>
                        </div>
                      ) : (
                        <div className="flex justify-between items-center font-bold text-gray-900 text-[10.5px] py-1">
                          <span>Exchange Settlement:</span>
                          <span>Even Value Exchange (₹0)</span>
                        </div>
                      )}
                    </>
                  );
                })()}

                {returnTx.notes && (
                  <p className="text-[9px] text-gray-600 italic pt-1 border-t border-gray-100">
                    Note: {returnTx.notes}
                  </p>
                )}
                <p className="text-[8.5px] text-gray-500 text-center pt-0.5">
                  All saree rates are inclusive of applicable GST (HSN 5007).
                </p>
              </div>

              {/* BARCODE FOOTER */}
              <div className="text-center pt-1.5 space-y-0.5">
                <div className="flex justify-center">
                  <Barcode value={returnId} width={1.1} height={26} displayValue={false} background="" lineColor="#000000" />
                </div>
                <p className="text-[9px] font-mono text-gray-800 font-bold">{returnId}</p>
                <p className="text-[8.5px] text-gray-500">
                  This is a computer generated official {isExchange ? 'exchange receipt' : 'return voucher'}.
                </p>
              </div>

            </div>
          </div>

          {/* SCREEN BUTTONS (NO PRINT) */}
          <div className="flex justify-end items-center gap-2 pt-2 border-t border-gray-100 no-print">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50 transition"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded-lg shadow-sm transition flex items-center gap-1.5"
            >
              <Printer size={13} /> Print / Reprint Receipt
            </button>
          </div>

        </div>
      </div>
    );
  }

  // Regular Sale Receipt
  if (!sale) return null;

  const billNo = sale.orderNumber || sale._id || '261029-00001';
  const billDate = formatDateTime(sale.createdAt || Date.now(), { timeFormat: '12h' });

  // Customer info resolution
  const isOnline = sale.source === 'online' || (!sale.source && !sale.cashier && !sale.orderNumber?.startsWith('GS-OFF-') && !sale.orderNumber?.startsWith('GS-POS-') && !sale.orderNumber?.match(/^\d{6}-\d{5}$/));
  const customerName = sale.customerName && sale.customerName !== 'Walk-in Customer'
    ? sale.customerName
    : (sale.user?.name || (isOnline ? 'Online Customer' : 'Walk-in Customer'));
  const customerPhone = sale.customerPhone || sale.user?.phone || '';
  const customerEmail = sale.customerEmail || sale.user?.email || '';

  const items = sale.items || [];
  const subTotal = Number(sale.subTotal || 0);
  const couponDiscount = Number(sale.couponDiscount || 0);
  const shippingCharges = Number(sale.shippingCharges || 0);
  const totalAmount = Number(sale.totalAmount || (subTotal - couponDiscount + shippingCharges));
  const returnedAmount = Number(sale.returnedAmount || 0);
  const netPaid = totalAmount - returnedAmount;

  // Compute total item discounts (MRP - Selling Price)
  const totalItemSavings = items.reduce((sum, it) => {
    const orig = Number(it.originalPrice || it.product?.originalPrice || 0);
    const sel = Number(it.price || 0);
    const qty = Number(it.quantity || 1);
    if (orig > sel) {
      return sum + ((orig - sel) * qty);
    }
    return sum;
  }, 0);

  const grandTotalSavings = totalItemSavings + couponDiscount;

  const handlePrint = () => {
    trigger80mmPrint(saleReceiptRef.current, billNo);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0 print:overflow-visible">
      <div className="bg-white rounded-xl max-w-sm w-full p-4 sm:p-5 shadow-2xl space-y-3 my-auto relative animate-in fade-in zoom-in-95 print:shadow-none print:border-none print:p-0 print:w-full print:max-w-none">
        
        {/* Modal Header (Screen Only) */}
        <div className="flex justify-between items-center border-b border-gray-100 pb-2.5 no-print">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-saree-maroon/10 text-saree-maroon flex items-center justify-center">
              <Printer size={16} />
            </div>
            <div>
              <h3 className="font-playfair font-bold text-xs text-gray-900 leading-tight">
                {customTitle || 'Retail Sales Receipt'}
              </h3>
              <p className="text-[9.5px] text-gray-500 font-mono">Bill No: {billNo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* PRINTABLE RECEIPT CONTENT CONTAINER */}
        <div className="pos-receipt-print-wrapper" ref={saleReceiptRef}>
          <div className="bg-white p-3 sm:p-4 border border-gray-200 rounded text-gray-900 font-sans text-xs space-y-2 print:border-none print:p-0 print:m-0">
            
            {/* 1. STORE BRAND HEADER */}
            <div className="text-center space-y-0.5 border-b border-gray-300 pb-2 my-1">
              <h1 className="text-base font-semibold text-gray-950 uppercase tracking-wide leading-tight text-center">
                {storeName}
              </h1>
              <p className="text-[10px] font-normal text-gray-800 tracking-normal pt-0.5">
                Traditional Elegance for Every Occasion
              </p>
              <p className="text-[9.5px] font-normal text-gray-700 leading-tight pt-0.5">
                {storeAddress}
              </p>
              <p className="text-[9.5px] font-normal text-gray-700">
                Ph: {storePhone} &bull; GSTIN: {storeGst}
              </p>
              <div className="pt-1">
                <span className="inline-block px-2.5 py-0.5 text-[9.5px] font-semibold uppercase border border-gray-800 rounded text-gray-950 tracking-wider">
                  TAX INVOICE
                </span>
              </div>
            </div>

            {/* 2. INVOICE & CUSTOMER INFO */}
            <div className="receipt-metadata-two-col flex justify-between items-start text-[9.5px] border-b border-gray-300 pb-2 my-1 leading-snug w-full">
              <div className="receipt-metadata-col-left space-y-0.5 text-left">
                <p><span className="font-normal text-gray-700">Bill No:</span> <strong className="font-mono font-semibold text-gray-950 break-words">{billNo}</strong></p>
                <p><span className="font-normal text-gray-700">Date:</span> <span className="font-medium text-gray-950">{billDate}</span></p>
              </div>
              <div className="receipt-metadata-col-right space-y-0.5 text-right">
                <p><span className="font-normal text-gray-700">Customer:</span> <strong className="font-semibold text-gray-950 break-words">{customerName}</strong></p>
                {customerPhone && <p><span className="font-normal text-gray-700">Phone:</span> <span className="font-normal text-gray-950">{customerPhone}</span></p>}
                {customerEmail && <p className="text-[9px] text-gray-500 truncate">{customerEmail}</p>}
                <p><span className="font-normal text-gray-700">Payment:</span> <strong className="font-semibold text-gray-950">{sale.paymentMethod || 'Cash'}</strong></p>
                <p><span className="font-normal text-gray-700">Status:</span> <strong className={sale.paymentStatus === 'Paid' ? 'text-emerald-800 font-semibold' : 'text-amber-800 font-semibold'}>{sale.paymentStatus || 'Paid'}</strong></p>
              </div>
            </div>

            {/* 3. ITEMIZED PRODUCT LIST TABLE */}
            <div className="border-b border-gray-300 pb-2 my-1">
              <table className="w-full text-left text-[10px] table-fixed">
                <thead>
                  <tr className="border-b border-gray-400 font-semibold uppercase text-gray-900 text-[9.5px]">
                    <th className="py-1.5 w-[46%] text-left">Item Description</th>
                    <th className="py-1.5 w-[12%] text-center">Qty</th>
                    <th className="py-1.5 w-[21%] text-right">Rate</th>
                    <th className="py-1.5 w-[21%] text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map((item, idx) => {
                    const qty = Number(item.quantity || 1);
                    const price = Number(item.price || 0);
                    const rowTotal = qty * price;
                    const origPrice = Number(item.originalPrice || item.product?.originalPrice || 0);
                    const hasDiscount = origPrice > price;
                    const rawColor = item.colorName || item.product?.color;
                    const isGenericColor = !rawColor || /^(standard|default|regular|n\/?a|none)$/i.test(String(rawColor).trim());
                    const colorDisplay = isGenericColor ? null : String(rawColor).trim();

                    const cleanItemName = (item.name || item.sareeType || 'Item').replace(/\s*\(Manual Sale\)/gi, '').trim();
                    const showSku = !item.isManualSale && item.sku && item.sku !== 'MANUAL-SALE' && item.sku !== 'GS-SAREE';

                    return (
                      <tr key={item._id || idx} className="align-top">
                        <td className="py-1.5 pr-1">
                          <p className="font-medium text-gray-950 text-[10.5px] leading-snug break-words">{cleanItemName}</p>
                          {(showSku || colorDisplay) && (
                            <div className="flex flex-wrap items-center gap-1 text-[9px] text-gray-600 font-mono mt-0.5 font-normal">
                              {showSku && <span>SKU: {item.sku || item.variantSku}</span>}
                              {colorDisplay && <span>{showSku ? '• ' : ''}Color: {colorDisplay}</span>}
                            </div>
                          )}
                          {item.returnedQty > 0 && (
                            <span className="inline-block text-[8.5px] bg-red-100 text-red-800 font-semibold px-1 rounded mt-0.5">
                              Returned: {item.returnedQty} Qty
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 text-center font-normal text-gray-900 text-[10.5px]">
                          {qty}
                        </td>
                        <td className="py-1.5 text-right font-normal text-gray-900 text-[10.5px] whitespace-nowrap">
                          <div>₹{price.toLocaleString('en-IN')}</div>
                          {hasDiscount && (
                            <div className="text-[8.5px] text-gray-400 line-through font-normal">
                              ₹{origPrice.toLocaleString('en-IN')}
                            </div>
                          )}
                        </td>
                        <td className="py-1.5 text-right font-semibold text-gray-950 text-[10.5px] whitespace-nowrap">
                          ₹{rowTotal.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 4. TOTALS & DISCOUNTS BREAKDOWN */}
            <div className="space-y-1 text-[10px] border-b border-gray-300 pb-2 my-1">
              <div className="flex justify-between text-gray-800">
                <span className="font-semibold">Items Subtotal ({items.reduce((s, it) => s + (Number(it.quantity) || 1), 0)} items):</span>
                <span className="font-bold text-gray-950">₹{subTotal.toLocaleString('en-IN')}</span>
              </div>

              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-bold">
                  <span>Special Discount {sale.couponCode ? `(${sale.couponCode})` : ''}:</span>
                  <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}

              {shippingCharges > 0 && (
                <div className="flex justify-between text-gray-800">
                  <span className="font-semibold">Shipping & Handling:</span>
                  <span className="font-bold text-gray-950">₹{shippingCharges.toLocaleString('en-IN')}</span>
                </div>
              )}

              {/* GST & TAX BREAKDOWN (UNBOXED CLEAN PRESENTATION) */}
              {sale.gstDetails?.gstEnabled && (
                <div className="py-1 space-y-0.5 text-[9.5px] text-gray-800 border-t border-b border-gray-200 my-1">
                  <div className="flex justify-between text-gray-800">
                    <span className="font-medium">Taxable Base Value:</span>
                    <span className="font-bold text-gray-950">₹{Number(sale.gstDetails.taxableAmount || 0).toFixed(2)}</span>
                  </div>
                  {sale.gstDetails.taxType === 'INTER_STATE' ? (
                    <div className="flex justify-between text-gray-800">
                      <span className="font-medium">IGST:</span>
                      <span className="font-bold text-gray-950">₹{Number(sale.gstDetails.igst || 0).toFixed(2)}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-gray-800">
                        <span className="font-medium">CGST:</span>
                        <span className="font-bold text-gray-950">₹{Number(sale.gstDetails.cgst || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-gray-800">
                        <span className="font-medium">SGST:</span>
                        <span className="font-bold text-gray-950">₹{Number(sale.gstDetails.sgst || 0).toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-gray-900 font-bold pt-1 border-t border-gray-200">
                    <span>Total GST (Included in Price):</span>
                    <span>₹{Number(sale.gstDetails.totalGst || 0).toFixed(2)}</span>
                  </div>
                </div>
              )}

              {/* GRAND TOTAL */}
              <div className="flex justify-between items-center text-xs font-bold text-gray-950 border-t border-b border-gray-900 py-1.5 mt-1.5">
                <span className="uppercase tracking-wider">Grand Total:</span>
                <span className="text-sm font-bold">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>

              {returnedAmount > 0 && (
                <>
                  <div className="flex justify-between text-red-700 font-semibold text-[10.5px] pt-1">
                    <span>Refunded Amount:</span>
                    <span>-₹{returnedAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-gray-950 font-bold text-xs pt-1 border-t border-gray-200">
                    <span>Net Paid:</span>
                    <span>₹{netPaid.toLocaleString('en-IN')}</span>
                  </div>
                </>
              )}

              {/* SAVINGS BADGE */}
              {grandTotalSavings > 0 && (
                <div className="text-center text-emerald-800 font-semibold text-[9px] pt-1">
                  🎉 Total Savings on this Purchase: ₹{grandTotalSavings.toLocaleString('en-IN')}
                </div>
              )}
            </div>

            {/* STORE POLICY & TERMS */}
            <div className="text-[8.5px] text-gray-700 space-y-0.5 pt-0.5 border-b border-gray-300 pb-2 my-1 leading-normal">
              <p className="font-semibold text-gray-900 uppercase tracking-wide text-[9px]">Exchange & Return Policy:</p>
              <p className="font-normal">&bull; Exchange allowed within 7 days with original invoice & security tags intact.</p>
              <p className="font-normal">&bull; Sarees with Fall / Pico done or cut blouse piece cannot be exchanged.</p>
              <p className="font-normal">&bull; Returns are accepted only for products found to be damaged at the time of purchase.</p>
            </div>

            {/* BARCODE FOOTER */}
            <div className="text-center pt-1.5 space-y-0.5">
              <div className="flex justify-center">
                <Barcode value={billNo} width={1.1} height={26} displayValue={false} background="" lineColor="#000000" />
              </div>
              <p className="text-[9px] font-mono text-gray-800 font-semibold">{billNo}</p>
              <p className="text-[9px] font-medium text-gray-950 pt-0.5">
                ✨ Thank you for shopping with Shree Ganesh Saree Centre ✨
              </p>
            </div>

          </div>
        </div>

        {/* SCREEN BUTTONS (NO PRINT) */}
        <div className="flex justify-end items-center gap-2 pt-2 border-t border-gray-100 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50 transition"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-1.5 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal font-semibold text-xs uppercase tracking-wider rounded-lg shadow-sm transition flex items-center gap-1.5"
          >
            <Printer size={13} /> Print Receipt
          </button>
        </div>

      </div>
    </div>
  );
};

export default ReceiptPrint;
