// demo-products.js — "Örnek ürünleri yükle" düğmesinin eklediği ürünler.
//
// Fiyatlar kuruş cinsinden. tracksStock: false olanlar hizmettir (fotokopi
// gibi); satılınca stoktan bir şey düşmez.

export const DEMO_PRODUCTS = [
  { barcode: '8690000000011', name: 'Kareli defter A4, 80 yaprak', category: 'Defter', price: 4500, cost: 2900, stock: 46, minStock: 10 },
  { barcode: '8690000000028', name: 'Çizgili defter A5, 60 yaprak', category: 'Defter', price: 3250, cost: 2000, stock: 38, minStock: 10 },
  { barcode: '8690000000035', name: 'Spiralli not defteri', category: 'Defter', price: 6500, cost: 4200, stock: 12, minStock: 5 },
  { barcode: '8690000000042', name: 'Tükenmez kalem, mavi', category: 'Kalem', price: 1200, cost: 600, stock: 140, minStock: 30 },
  { barcode: '8690000000059', name: 'Tükenmez kalem, kırmızı', category: 'Kalem', price: 1200, cost: 600, stock: 24, minStock: 20 },
  { barcode: '8690000000066', name: 'Kurşun kalem HB', category: 'Kalem', price: 800, cost: 350, stock: 95, minStock: 30 },
  { barcode: '8690000000073', name: 'Fosforlu kalem, sarı', category: 'Kalem', price: 2000, cost: 1100, stock: 4, minStock: 10 },
  { barcode: '8690000000080', name: 'Silgi', category: 'Kırtasiye', price: 1000, cost: 450, stock: 60, minStock: 20 },
  { barcode: '8690000000097', name: 'Kalemtıraş', category: 'Kırtasiye', price: 1500, cost: 700, stock: 33, minStock: 10 },
  { barcode: '8690000000103', name: 'Yapıştırıcı stick, 21 g', category: 'Kırtasiye', price: 2200, cost: 1300, stock: 18, minStock: 10 },
  { barcode: '8690000000110', name: 'Makas', category: 'Kırtasiye', price: 5500, cost: 3200, stock: 9, minStock: 5 },
  { barcode: '8690000000127', name: 'Cetvel, 30 cm', category: 'Kırtasiye', price: 1800, cost: 900, stock: 27, minStock: 10 },
  { barcode: '8690000000134', name: 'Şeffaf dosya, 10 adet', category: 'Dosyalama', price: 4000, cost: 2400, stock: 3, minStock: 8 },
  { barcode: '8690000000141', name: 'A4 fotokopi kağıdı, 500 yaprak', category: 'Kağıt', price: 18500, cost: 14000, stock: 14, minStock: 5 },
  { barcode: '8690000000158', name: 'Pastel boya, 12 renk', category: 'Boya', price: 9500, cost: 6000, stock: 11, minStock: 5 },
  { barcode: '8690000000165', name: 'Sulu boya, 12 renk', category: 'Boya', price: 8000, cost: 5000, stock: 7, minStock: 5 },
  { barcode: '8690000000172', name: 'Proje kartonu', category: 'Kağıt', price: 800, cost: 400, stock: 50, minStock: 20 },
  { barcode: null, name: 'Fotokopi, siyah-beyaz (sayfa)', category: 'Hizmet', price: 200, cost: 60, tracksStock: false },
  { barcode: null, name: 'Renkli çıktı (sayfa)', category: 'Hizmet', price: 1000, cost: 300, tracksStock: false },
  { barcode: null, name: 'Spiral cilt', category: 'Hizmet', price: 3500, cost: 1200, tracksStock: false },
];
