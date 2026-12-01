import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

const Barcode = ({
  value,
  format = 'CODE128',
  width = 1.8,
  height = 45,
  displayValue = true,
  font = 'monospace',
  fontSize = 12,
  fontOptions = 'bold',
  textAlign = 'center',
  textPosition = 'bottom',
  textMargin = 4,
  background = '',
  lineColor = '#000000',
  margin = 2,
  className = ''
}) => {
  const svgRef = useRef(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, String(value).trim(), {
          format,
          width,
          height,
          displayValue,
          font,
          fontSize,
          fontOptions,
          textAlign,
          textPosition,
          textMargin,
          background: background === 'transparent' ? '' : (background || ''),
          lineColor,
          margin
        });
      } catch (err) {
        console.warn('JsBarcode rendering error:', err);
      }
    }
  }, [
    value,
    format,
    width,
    height,
    displayValue,
    font,
    fontSize,
    fontOptions,
    textAlign,
    textPosition,
    textMargin,
    background,
    lineColor,
    margin
  ]);

  if (!value) {
    return <div className="text-[10px] text-gray-400 italic">No SKU for Barcode</div>;
  }

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <svg ref={svgRef} className="max-w-full h-auto" />
    </div>
  );
};

export default Barcode;
