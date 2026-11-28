// barcode.js — Kasadaki arama kutusuna yazılanı çözümler.
//
// Barkod okuyucular bilgisayara klavye gibi bağlanır: barkodu çok hızlı
// "yazar" ve sonuna Enter basar. Bu yüzden okuyucudan gelen metinle elle
// yazılan metin aynı kutuya düşer. Kasiyer adedi önden de yazabilir:
//   "8690000000011"     -> 1 adet
//   "3*8690000000011"   -> 3 adet (3x ya da 3X de olur)
//   "defter"            -> ada göre arama

export const MAX_QUANTITY = 999;

export function parseScan(text) {
  const value = String(text ?? '').trim();
  const match = value.match(/^(\d{1,3})\s*[*xX]\s*(\S.*)$/);
  const quantity = match ? Number(match[1]) : 1;
  const query = match ? match[2].trim() : value;
  if (quantity < 1 || quantity > MAX_QUANTITY) return null;
  // Yalnızca rakamlardan oluşan, en az 4 haneli metni barkod sayarız.
  return { quantity, query, isBarcode: /^\d{4,14}$/.test(query) };
}
