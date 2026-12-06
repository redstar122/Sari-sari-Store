/**
 * Demo data: realistic sari-sari store products with Philippine Peso prices.
 * Barcodes are SAMPLE 13-digit codes using the Philippine "480" prefix.
 * Some items are intentionally LOW or OUT of stock so the MinHeap and
 * Low-Stock Alerts can be demonstrated right away.
 */

export const CATEGORIES = [
  'Food',
  'Beverages',
  'Snacks',
  'Canned Goods',
  'Personal Care',
  'Household',
  'Other',
];

const SAMPLE_PRODUCTS = [
  { barcode: '4800016644283', name: 'Lucky Me! Pancit Canton Original 80g', category: 'Food', price: 16, stock: 48, reorderLevel: 20 },
  { barcode: '4800016644290', name: 'Lucky Me! Pancit Canton Chilimansi 80g', category: 'Food', price: 16, stock: 6, reorderLevel: 20 },
  { barcode: '4800016652011', name: 'Lucky Me! Instant Mami Beef 55g', category: 'Food', price: 14, stock: 3, reorderLevel: 15 },
  { barcode: '4800194152303', name: 'Kopiko Brown Coffee 3-in-1 25g', category: 'Beverages', price: 9, stock: 2, reorderLevel: 15 },
  { barcode: '4800194150101', name: 'Great Taste White 3-in-1 30g', category: 'Beverages', price: 9, stock: 40, reorderLevel: 15 },
  { barcode: '4801981116072', name: 'Coca-Cola Mismo 290ml', category: 'Beverages', price: 20, stock: 24, reorderLevel: 12 },
  { barcode: '4801981116089', name: 'Royal Tru-Orange Mismo 290ml', category: 'Beverages', price: 20, stock: 18, reorderLevel: 12 },
  { barcode: '4800361339063', name: 'Milo Activ-Go Sachet 22g', category: 'Beverages', price: 10, stock: 35, reorderLevel: 15 },
  { barcode: '4800361410014', name: 'Bear Brand Fortified Powdered Milk 33g', category: 'Beverages', price: 13, stock: 4, reorderLevel: 10 },
  { barcode: '4800092330046', name: 'Piattos Cheese 40g', category: 'Snacks', price: 22, stock: 9, reorderLevel: 10 },
  { barcode: '4800092113014', name: 'SkyFlakes Crackers 25g', category: 'Snacks', price: 8, stock: 60, reorderLevel: 20 },
  { barcode: '4800092220156', name: 'Nova Country Cheddar 40g', category: 'Snacks', price: 22, stock: 15, reorderLevel: 8 },
  { barcode: '4800024561018', name: 'Ligo Sardines in Tomato Sauce 155g', category: 'Canned Goods', price: 27, stock: 30, reorderLevel: 10 },
  { barcode: '4800024570027', name: 'Argentina Corned Beef 150g', category: 'Canned Goods', price: 42, stock: 14, reorderLevel: 8 },
  { barcode: '4800010010011', name: 'Dinorado Rice (per kilo)', category: 'Food', price: 58, stock: 25, reorderLevel: 10 },
  { barcode: '4800010020027', name: 'Refined White Sugar 1/4 kg', category: 'Food', price: 25, stock: 20, reorderLevel: 10 },
  { barcode: '4800010030033', name: 'Golden Fiesta Cooking Oil 250ml', category: 'Food', price: 38, stock: 5, reorderLevel: 8 },
  { barcode: '4800888147012', name: 'Safeguard Pure White Soap 60g', category: 'Personal Care', price: 30, stock: 0, reorderLevel: 6 },
  { barcode: '4800888155017', name: 'Palmolive Shampoo Sachet 12ml', category: 'Personal Care', price: 8, stock: 50, reorderLevel: 20 },
  { barcode: '4800888172014', name: 'Colgate Toothpaste 22ml', category: 'Personal Care', price: 25, stock: 12, reorderLevel: 6 },
  { barcode: '4800047820017', name: 'Surf Powder Detergent 65g', category: 'Household', price: 10, stock: 40, reorderLevel: 15 },
  { barcode: '4800047830023', name: 'Joy Dishwashing Liquid 20ml', category: 'Household', price: 8, stock: 22, reorderLevel: 10 },
  { barcode: '4800500100015', name: 'Eveready AA Battery (2 pcs)', category: 'Other', price: 30, stock: 8, reorderLevel: 5 },
];

/** Returns a FRESH copy so the original sample list is never modified. */
export function createSampleProducts() {
  return SAMPLE_PRODUCTS.map((product) => ({ ...product }));
}

export const DEFAULT_SETTINGS = {
  storeName: "Aling Nena's Sari-Sari Store",
};
