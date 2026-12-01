import React, { useState, useEffect } from 'react';
import { Printer, X, Tag, Copy, Download, Layers } from 'lucide-react';
import { jsPDF } from 'jspdf';
import JsBarcode from 'jsbarcode';
import Barcode from '../common/Barcode';

const BarcodeLabelModal = ({ isOpen, onClose, products = [] }) => {
  const [labelItems, setLabelItems] = useState([]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    if (isOpen && products && products.length > 0) {
      setLabelItems(products.map(p => {
        const availableStock = Number(p.stockQuantity ?? p.stock ?? 0);
        const defaultCopies = p.initialCopies !== undefined 
          ? p.initialCopies 
          : (availableStock > 0 ? availableStock : 1);

        return {
          _id: p._id || p.sku,
          name: p.name,
          sku: p.sku,
          categoryName: p.category?.name || p.categoryName || p.sareeType || 'Saree',
          color: p.color || p.colorName || '',
          fabric: p.fabric || '',
          price: p.sellingPrice || p.price || 0,
          stock: availableStock,
          copies: Math.max(1, defaultCopies)
        };
      }));
    } else {
      setLabelItems([]);
    }
  }, [isOpen, products]);

  if (!isOpen || labelItems.length === 0) return null;

  const handleCopyChange = (index, delta) => {
    setLabelItems(prev => prev.map((it, i) => {
      if (i === index) {
        const next = Math.max(1, it.copies + delta);
        return { ...it, copies: next };
      }
      return it;
    }));
  };

  const handleSetCopiesToStock = () => {
    setLabelItems(prev => prev.map(it => ({
      ...it,
      copies: Math.max(1, it.stock || 1)
    })));
  };

  const handleResetCopies = () => {
    setLabelItems(prev => prev.map(it => ({
      ...it,
      copies: 1
    })));
  };

  const totalLabels = labelItems.reduce((sum, it) => sum + (it.copies || 1), 0);

  const escapeHtml = (str) => {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const handlePrint = () => {
    try {
      const renderedCards = [];
      labelItems.forEach((item) => {
        const count = item.copies || 1;
        const canvas = document.createElement('canvas');
        JsBarcode(canvas, String(item.sku || '').trim(), {
          format: 'CODE128',
          width: 2,
          height: 38,
          displayValue: true,
          fontSize: 11,
          font: 'monospace',
          textMargin: 2,
          margin: 0
        });
        const barcodeDataUrl = canvas.toDataURL('image/png');

        for (let i = 0; i < count; i++) {
          renderedCards.push(`
            <div class="label-card">
              <div class="brand">GANESH SAREES</div>
              <div class="product-title">${escapeHtml(item.name)}</div>
              ${item.color || item.categoryName ? `<div class="specs">${escapeHtml(item.categoryName || 'Saree')}${item.color ? ` &bull; ${escapeHtml(item.color)}` : ''}</div>` : ''}
              <div class="barcode-wrapper">
                <img src="${barcodeDataUrl}" class="barcode-img" alt="${escapeHtml(item.sku)}" />
              </div>
              <div class="price">MRP: &#8377;${Number(item.price || 0).toLocaleString('en-IN')} <span class="tax-note">(Incl. Taxes)</span></div>
            </div>
          `);
        }
      });

      const printHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Ganesh Sarees - Barcode Labels</title>
          <style>
            @page {
              size: 50mm 30mm;
              margin: 0;
            }
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
            }
            body {
              background: #fff;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .label-card {
              width: 50mm;
              height: 30mm;
              page-break-after: always;
              break-after: page;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: space-between;
              text-align: center;
              padding: 2mm 2.5mm;
              overflow: hidden;
            }
            .brand {
              font-size: 7.5pt;
              font-weight: 800;
              color: #7A1C1C;
              letter-spacing: 0.8px;
              text-transform: uppercase;
              line-height: 1;
            }
            .product-title {
              font-size: 7pt;
              font-weight: 700;
              color: #111;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              max-width: 45mm;
              line-height: 1.1;
              margin-top: 0.5mm;
            }
            .specs {
              font-size: 5.5pt;
              color: #555;
              line-height: 1;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              max-width: 45mm;
            }
            .barcode-wrapper {
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 0.5mm 0;
            }
            .barcode-img {
              max-width: 45mm;
              height: 12.5mm;
              object-fit: contain;
              image-rendering: -webkit-optimize-contrast;
            }
            .price {
              font-size: 7pt;
              font-weight: 800;
              color: #7A1C1C;
              line-height: 1;
            }
            .tax-note {
              font-size: 5pt;
              font-weight: 400;
              color: #777;
            }
          </style>
        </head>
        <body>
          ${renderedCards.join('')}
        </body>
        </html>
      `;

      let iframe = document.getElementById('gs-barcode-print-frame');
      if (iframe) {
        try { document.body.removeChild(iframe); } catch (e) {}
      }
      iframe = document.createElement('iframe');
      iframe.id = 'gs-barcode-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const frameDoc = iframe.contentWindow.document;
      frameDoc.open();
      frameDoc.write(printHtml);
      frameDoc.close();

      setTimeout(() => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      }, 250);
    } catch (err) {
      console.error('Print generation failed, falling back to window.print():', err);
      window.print();
    }
  };

  const handleDownloadPDF = () => {
    try {
      setIsGeneratingPdf(true);
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [50, 30]
      });

      let isFirstPage = true;

      labelItems.forEach((item) => {
        const count = item.copies || 1;
        const canvas = document.createElement('canvas');
        JsBarcode(canvas, String(item.sku || '').trim(), {
          format: 'CODE128',
          width: 2,
          height: 32,
          displayValue: true,
          fontSize: 10,
          font: 'monospace',
          textMargin: 2,
          margin: 0
        });
        const barcodeDataUrl = canvas.toDataURL('image/png');

        for (let i = 0; i < count; i++) {
          if (!isFirstPage) {
            doc.addPage([50, 30], 'landscape');
          }
          isFirstPage = false;

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(122, 28, 28);
          doc.text('GANESH SAREES', 25, 4.5, { align: 'center' });

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.5);
          doc.setTextColor(20, 20, 20);
          const safeName = item.name.length > 32 ? item.name.slice(0, 30) + '...' : item.name;
          doc.text(safeName, 25, 7.8, { align: 'center' });

          if (item.color || item.categoryName) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.5);
            doc.setTextColor(90, 90, 90);
            const subText = `${item.categoryName || 'Saree'}${item.color ? ` • ${item.color}` : ''}`;
            doc.text(subText, 25, 10.5, { align: 'center' });
          }

          doc.addImage(barcodeDataUrl, 'PNG', 4, 11.5, 42, 13);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(122, 28, 28);
          doc.text(`MRP: Rs. ${Number(item.price).toLocaleString('en-IN')}`, 25, 27.5, { align: 'center' });
        }
      });

      const fileName = labelItems.length === 1 
        ? `Barcode_Label_${labelItems[0].sku}_${Date.now()}.pdf`
        : `Ganesh_Sarees_Barcode_Labels_${Date.now()}.pdf`;

      doc.save(fileName);
    } catch (err) {
      console.error('Error generating PDF labels:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col print:hidden animate-in fade-in zoom-in-95">
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 bg-gray-50/70 rounded-t-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-saree-maroon/10 text-saree-maroon flex items-center justify-center">
              <Tag size={20} />
            </div>
            <div>
              <h2 className="font-playfair text-lg font-bold text-gray-900">
                Print Barcode Labels ({labelItems.length} {labelItems.length === 1 ? 'Item' : 'Items'} &bull; {totalLabels} Total Labels)
              </h2>
              <p className="text-[11px] text-gray-500">
                Standard Code 128 Machine-Readable Retail Barcode (50mm &times; 30mm)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-[#FFFDF9] border-b border-saree-goldLight/30 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-gray-500 font-medium">Quick Quantity:</span>
            <button
              type="button"
              onClick={handleResetCopies}
              className="px-2.5 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold transition text-[11px] cursor-pointer"
            >
              1 Copy Each
            </button>
            <button
              type="button"
              onClick={handleSetCopiesToStock}
              className="px-2.5 py-1 rounded bg-saree-maroon/10 hover:bg-saree-maroon/20 text-saree-maroon font-semibold transition text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Copy size={12} /> Set to Available Stock
            </button>
          </div>

          <div className="text-gray-500 text-[11px]">
            Label Size: <strong className="text-gray-800">50mm &times; 30mm (Standard Retail / Thermal)</strong>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-100/60">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-gray-600 uppercase tracking-wider">
              Selected Labels Preview & Quantity Setup:
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {labelItems.map((item, idx) => (
                <div
                  key={`${item._id}_${item.sku}_${idx}`}
                  className="bg-white border border-gray-200 rounded-lg p-4 shadow-xs flex flex-col justify-between"
                >
                  <div className="border-2 border-dashed border-gray-300 rounded p-3 text-center bg-white flex flex-col items-center justify-center space-y-1">
                    <span className="text-[10px] font-extrabold tracking-widest text-saree-maroon uppercase font-playfair">
                      GANESH SAREES
                    </span>
                    <p className="text-xs font-bold text-gray-900 line-clamp-1 max-w-[220px]">
                      {item.name}
                    </p>
                    {item.color && (
                      <span className="text-[9px] text-gray-500">
                        {item.categoryName} &bull; {item.color}
                      </span>
                    )}

                    <div className="py-1">
                      <Barcode
                        value={item.sku}
                        width={1.6}
                        height={38}
                        fontSize={11}
                        displayValue={true}
                        textMargin={2}
                      />
                    </div>

                    <p className="text-xs font-extrabold text-saree-maroon">
                      MRP: ₹{Number(item.price).toLocaleString('en-IN')} <span className="text-[9px] font-normal text-gray-400">(Incl. Taxes)</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-gray-500 font-medium">
                        Stock: <strong className="text-gray-800">{item.stock}</strong>
                      </span>
                      {Number(item.stock) <= 0 && (
                        <span className="text-[9px] bg-red-100 text-red-700 font-bold px-1.5 py-0.2 rounded">
                          Out of Stock
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600 font-semibold text-[11px]">Print Copies:</span>
                      <div className="flex items-center border border-gray-300 rounded overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleCopyChange(idx, -1)}
                          className="px-2.5 py-0.5 hover:bg-gray-100 text-gray-700 font-bold border-r border-gray-200 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-3 py-0.5 text-xs font-bold text-gray-900 bg-white">
                          {item.copies}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyChange(idx, 1)}
                          className="px-2.5 py-0.5 hover:bg-gray-100 text-gray-700 font-bold border-l border-gray-200 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 bg-white rounded-b-xl">
          <div className="text-xs text-gray-600">
            Total Labels to Print: <strong className="text-saree-maroon text-sm font-extrabold">{totalLabels}</strong>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isGeneratingPdf}
              className="px-4 py-2 border border-saree-maroon/40 text-saree-maroon hover:bg-saree-maroon/5 rounded-lg text-xs font-bold uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download size={15} /> {isGeneratingPdf ? 'Generating PDF...' : 'Download Labels (PDF)'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2 bg-saree-maroon hover:bg-saree-gold text-white hover:text-saree-charcoal rounded-lg text-xs font-bold uppercase tracking-wider shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              <Printer size={16} /> Print Barcode Labels
            </button>
          </div>
        </div>
      </div>

      <div className="hidden print:block print:w-full print:bg-white print:m-0 print:p-0">
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body * {
              visibility: hidden !important;
            }
            #printable-labels-area, #printable-labels-area * {
              visibility: visible !important;
            }
            #printable-labels-area {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            @page {
              size: auto;
              margin: 4mm;
            }
            .barcode-print-card {
              page-break-inside: avoid;
              break-inside: avoid;
              width: 50mm;
              height: 30mm;
              margin: 0;
              padding: 2mm;
              border: 0.5px solid #ccc;
              box-sizing: border-box;
              display: inline-flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              text-align: center;
              font-family: Arial, sans-serif;
            }
          }
        `}} />

        <div id="printable-labels-area" className="flex flex-wrap items-start content-start">
          {labelItems.flatMap((item, itemIdx) => {
            const copiesCount = item.copies || 1;
            return Array.from({ length: copiesCount }).map((_, copyIdx) => (
              <div
                key={`print_${item.sku}_${itemIdx}_${copyIdx}`}
                className="barcode-print-card"
              >
                <div style={{ fontSize: '8pt', fontWeight: 'bold', letterSpacing: '1px', textTransform: 'uppercase', color: '#7A1C1C' }}>
                  GANESH SAREES
                </div>
                <div style={{ fontSize: '7.5pt', fontWeight: 'bold', color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '48mm' }}>
                  {item.name}
                </div>
                {item.color && (
                  <div style={{ fontSize: '6.5pt', color: '#555' }}>
                    {item.categoryName} &bull; {item.color}
                  </div>
                )}
                <div style={{ margin: '1mm 0' }}>
                  <Barcode
                    value={item.sku}
                    width={1.4}
                    height={30}
                    fontSize={9}
                    displayValue={true}
                    textMargin={1}
                  />
                </div>
                <div style={{ fontSize: '8pt', fontWeight: 'bold', color: '#7A1C1C' }}>
                  MRP: ₹{Number(item.price).toLocaleString('en-IN')}
                </div>
              </div>
            ));
          })}
        </div>
      </div>
    </div>
  );
};

export default BarcodeLabelModal;
