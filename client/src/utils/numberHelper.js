/**
 * Formats monetary amounts and large numbers into clean Indian numeric format (e.g. 89,98,898)
 * and prevents scientific notation displays (e.g., 6e+32 or 8.77e+23).
 */
export const formatAmount = (val) => {
  if (val === null || val === undefined || val === '') return '0';

  let str = String(val).trim();
  let prefix = '';
  
  if (str.startsWith('+')) {
    prefix = '+';
    str = str.substring(1);
  } else if (str.startsWith('-')) {
    prefix = '-';
    str = str.substring(1);
  }

  // Handle scientific notation (e.g., 6e+32 or 8.777777988888899e+23)
  if (/e/i.test(str)) {
    try {
      const num = Number(str);
      if (!isNaN(num) && isFinite(num)) {
        const bigIntVal = BigInt(Math.round(num));
        return prefix + bigIntVal.toLocaleString('en-IN');
      }
    } catch (e) {
      // Fallback
    }
  }

  const num = Number(str);
  if (isNaN(num)) return prefix + str;

  if (Math.abs(num) >= 1e15) {
    try {
      const bigIntVal = BigInt(Math.round(num));
      return prefix + bigIntVal.toLocaleString('en-IN');
    } catch (e) {
      return prefix + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    }
  }

  return prefix + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};
