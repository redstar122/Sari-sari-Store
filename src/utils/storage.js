/**
 * LocalStorage helpers — used ONLY to save and load data between visits.
 * The data structures (HashTable, MinHeap) are rebuilt from this saved
 * product list every time the app starts.
 */

const KEYS = {
  products: 'sarisari.products',
  sales: 'sarisari.sales',
  settings: 'sarisari.settings',
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    // Corrupted data should never crash the app.
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (e.g. private mode) — ignore safely.
  }
}

/** Returns the saved product array, or null if nothing valid is saved yet. */
export function loadProducts() {
  const products = readJSON(KEYS.products, null);
  return Array.isArray(products) ? products : null;
}

export function saveProducts(products) {
  writeJSON(KEYS.products, products);
}

export function loadSales() {
  const sales = readJSON(KEYS.sales, []);
  return Array.isArray(sales) ? sales : [];
}

export function saveSales(sales) {
  writeJSON(KEYS.sales, sales);
}

export function loadSettings(defaults) {
  const settings = readJSON(KEYS.settings, null);
  return settings && typeof settings === 'object' ? { ...defaults, ...settings } : { ...defaults };
}

export function saveSettings(settings) {
  writeJSON(KEYS.settings, settings);
}
