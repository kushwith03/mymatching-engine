/**
 * Normalizes phone numbers to a consistent format for use as unique keys.
 * Strategy:
 * 1. Remove all non-digit characters.
 * 2. If the number is 10 digits, assume India (+91) and prefix with '91'.
 *
 * Examples:
 * '+91 98765 43210' -> '919876543210'
 * '91-9876543210'    -> '919876543210'
 * '9876543210'       -> '919876543210'
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const normalizePhoneNumber = (phone: any): string => {
  if (!phone || typeof phone !== 'string') return '';

  // Strip non-digits
  let digits = phone.replace(/\D/g, '');

  // Handle Indian 10-digit format
  if (digits.length === 10) {
    digits = '91' + digits;
  }

  return digits;
};
