/** Stock status rules used across the app. */
export const STOCK_STATUS = {
  OUT: 'out',
  LOW: 'low',
  IN: 'in',
};

export function getStockStatus(product) {
  if (product.stock <= 0) return STOCK_STATUS.OUT;
  if (product.stock <= product.reorderLevel) return STOCK_STATUS.LOW;
  return STOCK_STATUS.IN;
}

export const STATUS_LABELS = {
  out: 'Out of Stock',
  low: 'Low Stock',
  in: 'In Stock',
};
