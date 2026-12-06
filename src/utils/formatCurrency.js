/**
 * Formats a number as Philippine Peso, e.g. 1234.5 → "₱1,234.50"
 */
const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
});

export function formatCurrency(amount) {
  const value = Number(amount);
  return pesoFormatter.format(Number.isFinite(value) ? value : 0);
}

/** Rounds money to 2 decimal places to avoid floating-point noise (0.1 + 0.2). */
export function roundMoney(amount) {
  return Math.round(Number(amount) * 100) / 100;
}
