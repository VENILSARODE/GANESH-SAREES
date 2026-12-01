/**
 * Centralized Date & Time Formatting Utilities for Ganesh Sarees
 * 
 * Standard Format Enforced Across the Application:
 * - Date display: DD-MM-YYYY (e.g., 27-10-2026, 05-01-2027, 09-12-2026)
 * - Date + Time display: DD-MM-YYYY, hh:mm A or DD-MM-YYYY HH:mm
 * - Time only display: hh:mm A (e.g., 02:30 PM)
 * - Native date input format: YYYY-MM-DD (<input type="date" /> value)
 * - Filename date stamp: DD-MM-YYYY
 */

const pad = (n) => String(n).padStart(2, '0');

/**
 * Checks whether an input is a valid date
 * @param {any} input 
 * @returns {boolean}
 */
export const isValidDate = (input) => {
  if (!input) return false;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) return true;
  const d = input instanceof Date ? input : new Date(input);
  return !isNaN(d.getTime());
};

/**
 * Formats any Date object, timestamp, or ISO string to standard DD-MM-YYYY
 * Handles YYYY-MM-DD string inputs directly without UTC timezone shift.
 * 
 * @param {Date|string|number} input - Date to format
 * @param {string} [fallback='-'] - Fallback value if date is null/invalid
 * @returns {string} Formatted date (e.g., "27-10-2026")
 */
export const formatDate = (input, fallback = '-') => {
  if (!input) return fallback;

  // Handle YYYY-MM-DD string directly to prevent timezone boundary shifts
  if (typeof input === 'string') {
    const match = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [, year, month, day] = match;
      return `${day}-${month}-${year}`;
    }
  }

  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return fallback;

  const day = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  const year = d.getFullYear();

  return `${day}-${month}-${year}`;
};

/**
 * Formats time portion of a date (e.g., "02:30 PM" or "14:30")
 * 
 * @param {Date|string|number} input - Date to format
 * @param {Object} [options={}] - Formatting options
 * @param {'12h'|'24h'} [options.timeFormat='12h'] - 12-hour (with AM/PM) or 24-hour
 * @param {boolean} [options.includeSeconds=false] - Whether to include seconds
 * @param {string} [options.fallback='-'] - Fallback if invalid
 * @returns {string} Formatted time string
 */
export const formatTime = (input, options = {}) => {
  if (!input) return options.fallback || '-';
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return options.fallback || '-';

  const is12h = options.timeFormat === '24h' || options.hour12 === false ? false : true;

  if (is12h) {
    let hours = d.getHours();
    const minutes = pad(d.getMinutes());
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 hour converts to 12
    const hStr = pad(hours);
    if (options.includeSeconds) {
      return `${hStr}:${minutes}:${pad(d.getSeconds())} ${ampm}`;
    }
    return `${hStr}:${minutes} ${ampm}`;
  } else {
    const hours = pad(d.getHours());
    const minutes = pad(d.getMinutes());
    if (options.includeSeconds) {
      return `${hours}:${minutes}:${pad(d.getSeconds())}`;
    }
    return `${hours}:${minutes}`;
  }
};

/**
 * Formats date and time into DD-MM-YYYY, hh:mm A or DD-MM-YYYY HH:mm
 * 
 * @param {Date|string|number} input - Date to format
 * @param {Object} [options={}] - Formatting options
 * @param {'12h'|'24h'} [options.timeFormat='12h'] - 12-hour or 24-hour clock
 * @param {string} [options.separator] - Separator between date and time (default ', ' for 12h, ' ' for 24h)
 * @param {boolean} [options.includeSeconds=false] - Whether to include seconds
 * @param {string} [options.fallback='-'] - Fallback if invalid
 * @returns {string} Formatted date & time (e.g. "27-10-2026, 02:30 PM")
 */
export const formatDateTime = (input, options = {}) => {
  if (!input) return options.fallback || '-';
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return options.fallback || '-';

  const dateStr = formatDate(d, options.fallback);
  const is12h = options.timeFormat === '24h' || options.hour12 === false ? false : true;
  const separator = options.separator !== undefined 
    ? options.separator 
    : (is12h ? ', ' : ' ');
  const timeStr = formatTime(d, options);

  return `${dateStr}${separator}${timeStr}`;
};

/**
 * Formats a Date object or string for HTML5 `<input type="date" />` (YYYY-MM-DD)
 * 
 * @param {Date|string|number} input 
 * @returns {string} "YYYY-MM-DD" or empty string
 */
export const toDateInputFormat = (input) => {
  if (!input) return '';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input;
  }
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Formats date for CSV/Excel export filenames (DD-MM-YYYY)
 * 
 * @param {Date|string|number} [input=new Date()] 
 * @returns {string} e.g. "27-10-2026"
 */
export const formatDateForFilename = (input = new Date()) => {
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return 'date';
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
};

export default {
  isValidDate,
  formatDate,
  formatTime,
  formatDateTime,
  toDateInputFormat,
  formatDateForFilename
};
