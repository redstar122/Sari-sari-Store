import { PackagePlus, Pencil, Trash2 } from 'lucide-react';
import StockBadge from './StockBadge.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';
import { getStockStatus } from '../utils/stockStatus.js';

/** Inventory table with Restock / Edit / Delete buttons on every row. */
export default function ProductTable({ products, onRestock, onEdit, onDelete, highlightBarcode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-sm">
        <thead className="table-head">
          <tr>
            <th className="px-4 py-3">Product</th>
            <th className="px-4 py-3">Barcode</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3 text-right">Price</th>
            <th className="px-4 py-3 text-right">Stock</th>
            <th className="px-4 py-3 text-right">Reorder Lvl</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {products.map((product) => {
            const status = getStockStatus(product);
            return (
              <tr
                key={product.barcode}
                className={`transition hover:bg-cream-50 ${product.barcode === highlightBarcode ? 'animate-flash bg-mango-100/40' : ''}`}
              >
                <td className="px-4 py-3 font-medium text-ink">{product.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-soft">{product.barcode}</td>
                <td className="px-4 py-3">
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-ink-soft">{product.category}</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(product.price)}</td>
                <td className={`px-4 py-3 text-right font-bold tabular-nums ${status === 'out' ? 'text-red-600' : status === 'low' ? 'text-mango-600' : ''}`}>
                  {product.stock}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-ink-soft">{product.reorderLevel}</td>
                <td className="px-4 py-3"><StockBadge product={product} /></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button type="button" onClick={() => onRestock(product)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100" title="Restock">
                      <PackagePlus size={14} /> Restock
                    </button>
                    <button type="button" onClick={() => onEdit(product)} className="rounded-lg p-1.5 text-ink-soft hover:bg-stone-100 hover:text-ink" title="Edit" aria-label={`Edit ${product.name}`}>
                      <Pencil size={16} />
                    </button>
                    <button type="button" onClick={() => onDelete(product)} className="rounded-lg p-1.5 text-ink-soft hover:bg-red-50 hover:text-red-600" title="Delete" aria-label={`Delete ${product.name}`}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
