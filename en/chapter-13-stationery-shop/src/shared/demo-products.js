// demo-products.js — The products that the "Load sample products" button adds.
//
// Prices are in cents. Items with tracksStock: false are services (like
// photocopies); selling them takes nothing out of stock.

export const DEMO_PRODUCTS = [
  { barcode: '8690000000011', name: 'Squared notebook A4, 80 sheets', category: 'Notebooks', price: 450, cost: 290, stock: 46, minStock: 10 },
  { barcode: '8690000000028', name: 'Lined notebook A5, 60 sheets', category: 'Notebooks', price: 325, cost: 200, stock: 38, minStock: 10 },
  { barcode: '8690000000035', name: 'Spiral notepad', category: 'Notebooks', price: 650, cost: 420, stock: 12, minStock: 5 },
  { barcode: '8690000000042', name: 'Ballpoint pen, blue', category: 'Pens', price: 120, cost: 60, stock: 140, minStock: 30 },
  { barcode: '8690000000059', name: 'Ballpoint pen, red', category: 'Pens', price: 120, cost: 60, stock: 24, minStock: 20 },
  { barcode: '8690000000066', name: 'Pencil HB', category: 'Pens', price: 80, cost: 35, stock: 95, minStock: 30 },
  { barcode: '8690000000073', name: 'Highlighter, yellow', category: 'Pens', price: 200, cost: 110, stock: 4, minStock: 10 },
  { barcode: '8690000000080', name: 'Eraser', category: 'Supplies', price: 100, cost: 45, stock: 60, minStock: 20 },
  { barcode: '8690000000097', name: 'Pencil sharpener', category: 'Supplies', price: 150, cost: 70, stock: 33, minStock: 10 },
  { barcode: '8690000000103', name: 'Glue stick, 21 g', category: 'Supplies', price: 220, cost: 130, stock: 18, minStock: 10 },
  { barcode: '8690000000110', name: 'Scissors', category: 'Supplies', price: 550, cost: 320, stock: 9, minStock: 5 },
  { barcode: '8690000000127', name: 'Ruler, 30 cm', category: 'Supplies', price: 180, cost: 90, stock: 27, minStock: 10 },
  { barcode: '8690000000134', name: 'Clear sleeves, pack of 10', category: 'Filing', price: 400, cost: 240, stock: 3, minStock: 8 },
  { barcode: '8690000000141', name: 'A4 copy paper, 500 sheets', category: 'Paper', price: 1850, cost: 1400, stock: 14, minStock: 5 },
  { barcode: '8690000000158', name: 'Oil pastels, 12 colours', category: 'Art', price: 950, cost: 600, stock: 11, minStock: 5 },
  { barcode: '8690000000165', name: 'Watercolours, 12 colours', category: 'Art', price: 800, cost: 500, stock: 7, minStock: 5 },
  { barcode: '8690000000172', name: 'Poster board', category: 'Paper', price: 80, cost: 40, stock: 50, minStock: 20 },
  { barcode: null, name: 'Photocopy, black and white (page)', category: 'Services', price: 20, cost: 6, tracksStock: false },
  { barcode: null, name: 'Colour print (page)', category: 'Services', price: 100, cost: 30, tracksStock: false },
  { barcode: null, name: 'Spiral binding', category: 'Services', price: 350, cost: 120, tracksStock: false },
];
