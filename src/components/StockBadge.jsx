import { getStockStatus, STATUS_LABELS } from '../utils/stockStatus.js';

const STYLES = {
  in: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  low: 'bg-mango-100 text-mango-600 ring-mango-500/30',
  out: 'bg-red-50 text-red-700 ring-red-600/20',
};
const DOTS = { in: 'bg-emerald-500', low: 'bg-mango-500', out: 'bg-red-500' };

/** Colored pill: In Stock (green) / Low Stock (yellow) / Out of Stock (red). */
export default function StockBadge({ product }) {
  const status = getStockStatus(product);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STYLES[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
