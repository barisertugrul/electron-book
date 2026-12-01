// barcode.js — Parses what is typed into the checkout search box.
//
// Barcode scanners connect to the computer like a keyboard: they "type" the
// barcode very fast and press Enter at the end. So text from the scanner and
// typed text land in the same box. The cashier can also type a quantity first:
//   "8690000000011"     -> 1 piece
//   "3*8690000000011"   -> 3 pieces (3x or 3X work too)
//   "notebook"          -> search by name

export const MAX_QUANTITY = 999;

export function parseScan(text) {
  const value = String(text ?? '').trim();
  const match = value.match(/^(\d{1,3})\s*[*xX]\s*(\S.*)$/);
  const quantity = match ? Number(match[1]) : 1;
  const query = match ? match[2].trim() : value;
  if (quantity < 1 || quantity > MAX_QUANTITY) return null;
  // Only text made of at least 4 digits counts as a barcode.
  return { quantity, query, isBarcode: /^\d{4,14}$/.test(query) };
}
