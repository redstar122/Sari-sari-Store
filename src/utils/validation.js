/**
 * Input validation helpers.
 * Each function returns { ok: true, value } or { ok: false, error: "message" }
 * so the UI can show a friendly message instead of crashing.
 */

/**
 * Validates a quantity typed by the cashier/owner.
 * Rejects: empty, letters, decimals, zero and negative numbers.
 */
export function parseWholeQuantity(input, label = 'Quantity') {
  const text = String(input ?? '').trim();

  if (text === '') {
    return { ok: false, error: `${label} is required.` };
  }
  // Must look like a number at all (letters like "abc" or "2x" fail here)
  if (!/^-?\d*\.?\d+$/.test(text)) {
    return { ok: false, error: `${label} must be a number (letters are not allowed).` };
  }
  const value = Number(text);
  if (value < 0) {
    return { ok: false, error: `${label} cannot be negative.` };
  }
  if (!Number.isInteger(value)) {
    return { ok: false, error: `${label} must be a whole number (no decimals).` };
  }
  if (value === 0) {
    return { ok: false, error: `${label} must be at least 1.` };
  }
  if (value > 100000) {
    return { ok: false, error: `${label} is too large.` };
  }
  return { ok: true, value };
}

/** Validates a peso amount (price or cash). Allows up to 2 decimals. */
export function parseMoney(input, label = 'Amount', { allowZero = false } = {}) {
  const text = String(input ?? '').trim();
  if (text === '') {
    return { ok: false, error: `${label} is required.` };
  }
  if (!/^-?\d*\.?\d+$/.test(text)) {
    return { ok: false, error: `${label} must be a valid number.` };
  }
  const value = Number(text);
  if (value < 0) {
    return { ok: false, error: `${label} cannot be negative.` };
  }
  if (!allowZero && value === 0) {
    return { ok: false, error: `${label} must be greater than ₱0.00.` };
  }
  if (!/^\d*\.?\d{0,2}$/.test(text)) {
    return { ok: false, error: `${label} can only have up to 2 decimal places.` };
  }
  if (value > 1000000) {
    return { ok: false, error: `${label} is too large.` };
  }
  return { ok: true, value };
}

/** Validates a whole number that may be ZERO (stock on hand, reorder level). */
export function parseNonNegativeInteger(input, label) {
  const text = String(input ?? '').trim();
  if (text === '') return { ok: false, error: `${label} is required.` };
  if (!/^-?\d*\.?\d+$/.test(text)) return { ok: false, error: `${label} must be a number.` };
  const value = Number(text);
  if (value < 0) return { ok: false, error: `${label} cannot be negative.` };
  if (!Number.isInteger(value)) return { ok: false, error: `${label} must be a whole number.` };
  if (value > 100000) return { ok: false, error: `${label} is too large.` };
  return { ok: true, value };
}

/** Barcodes: 4–14 digits only. */
export function validateBarcode(input) {
  const text = String(input ?? '').trim();
  if (text === '') return { ok: false, error: 'Barcode is required.' };
  if (!/^\d+$/.test(text)) return { ok: false, error: 'Barcode must contain digits only.' };
  if (text.length < 4 || text.length > 14) {
    return { ok: false, error: 'Barcode must be 4 to 14 digits long.' };
  }
  return { ok: true, value: text };
}

/**
 * Validates the whole Add/Edit Product form.
 * Returns { ok, errors, product } — errors is keyed by field name.
 * (Duplicate-barcode checking is done by the HashTable in the store.)
 */
export function validateProductForm(form) {
  const errors = {};

  const name = String(form.name ?? '').trim();
  if (name === '') errors.name = 'Product name cannot be blank.';
  else if (name.length > 60) errors.name = 'Product name is too long (max 60 characters).';

  const barcode = validateBarcode(form.barcode);
  if (!barcode.ok) errors.barcode = barcode.error;

  if (!form.category) errors.category = 'Please choose a category.';

  const price = parseMoney(form.price, 'Selling price');
  if (!price.ok) errors.price = price.error;

  const stock = parseNonNegativeInteger(form.stock, 'Stock quantity');
  if (!stock.ok) errors.stock = stock.error;

  const reorderLevel = parseNonNegativeInteger(form.reorderLevel, 'Reorder level');
  if (!reorderLevel.ok) errors.reorderLevel = reorderLevel.error;

  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors) return { ok: false, errors };

  return {
    ok: true,
    errors: {},
    product: {
      name,
      barcode: barcode.value,
      category: form.category,
      price: price.value,
      stock: stock.value,
      reorderLevel: reorderLevel.value,
    },
  };
}
