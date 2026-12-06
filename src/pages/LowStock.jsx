import { useState } from 'react';
import { TriangleAlert, PackagePlus, PackageX, PackageCheck, Flame, CircleCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StockBadge from '../components/StockBadge.jsx';
import RestockModal from '../components/RestockModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import DsaTag from '../components/DsaTag.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { getStockStatus } from '../utils/stockStatus.js';

/**
 * LOW STOCK ALERTS
 *  - The top card is MinHeap.peek(): the product with the lowest stock.
 *  - The list comes from the heap in ascending stock order (heap sort on a copy)
 *    and keeps only products at or below their reorder level.
 */
export default function LowStock() {
  const { products, peekProduct, getLowestStockProduct, getLowStockProducts } = useStore();
  const [restocking, setRestocking] = useState(null);

  const lowest = getLowestStockProduct();
  const alerts = getLowStockProducts();

  let outCount = 0;
  let lowCount = 0;
  let inCount = 0;
  for (const p of products) {
    const status = getStockStatus(p);
    if (status === 'out') outCount++;
    else if (status === 'low') lowCount++;
    else inCount++;
  }

  return (
    <div>
      <PageHeader title="Low Stock Alerts" description="Items closest to running out are always listed first." />

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryTile icon={PackageX} label="Out of Stock" value={outCount} className="border-red-200 bg-red-50 text-red-700" />
        <SummaryTile icon={TriangleAlert} label="Low Stock" value={lowCount} className="border-mango-300 bg-mango-100/60 text-mango-600" />
        <SummaryTile icon={PackageCheck} label="In Stock" value={inCount} className="border-emerald-200 bg-emerald-50 text-emerald-700" />
      </div>

      {/* MinHeap.peek() hero card */}
      {lowest && (
        <section className="card mb-6 overflow-hidden">
          <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
            <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ${lowest.stock === 0 ? 'bg-red-600' : 'bg-mango-400'} text-white`}>
              <Flame size={32} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Lowest stock right now</p>
                <DsaTag>MinHeap.peek() · O(1)</DsaTag>
              </div>
              <p className="mt-1 text-xl font-bold">
                {lowest.name}: <span className={lowest.stock === 0 ? 'text-red-600' : 'text-mango-600'}>{lowest.stock} left</span>
              </p>
              <p className="text-sm text-ink-soft">Reorder level: {lowest.reorderLevel} · Category: {lowest.category}</p>
            </div>
            <button type="button" className="btn-primary" onClick={() => setRestocking(lowest)}>
              <PackagePlus size={18} /> Restock now
            </button>
          </div>
        </section>
      )}

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-5 py-3.5">
          <h2 className="font-bold">Products at or below reorder level ({alerts.length})</h2>
          <DsaTag tone="yellow">ordered by MinHeap.extractMin()</DsaTag>
        </div>

        {alerts.length === 0 ? (
          <EmptyState icon={CircleCheck} title="Everything is well stocked" message="No product is at or below its reorder level right now." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">#</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Stock level</th>
                  <th className="px-5 py-3 text-right">Current</th>
                  <th className="px-5 py-3 text-right">Reorder Lvl</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {alerts.map((p, index) => {
                  const status = getStockStatus(p);
                  const percent = p.reorderLevel === 0 ? 0 : Math.min(100, Math.round((p.stock / p.reorderLevel) * 100));
                  return (
                    <tr key={p.barcode} className={status === 'out' ? 'bg-red-50/40' : ''}>
                      <td className="px-5 py-3 font-semibold tabular-nums text-ink-soft">{index + 1}</td>
                      <td className="px-5 py-3">
                        <p className="font-medium">{p.name}</p>
                        <p className="font-mono text-xs text-ink-soft">{p.barcode}</p>
                      </td>
                      <td className="w-48 px-5 py-3">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200">
                          <div className={`h-full rounded-full ${status === 'out' ? 'bg-red-500' : 'bg-mango-500'}`} style={{ width: `${percent}%` }} />
                        </div>
                        <p className="mt-1 text-[11px] text-ink-soft">{percent}% of reorder level</p>
                      </td>
                      <td className={`px-5 py-3 text-right text-base font-bold tabular-nums ${status === 'out' ? 'text-red-600' : 'text-mango-600'}`}>{p.stock}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-ink-soft">{p.reorderLevel}</td>
                      <td className="px-5 py-3"><StockBadge product={p} /></td>
                      <td className="px-5 py-3 text-right">
                        <button type="button" className="btn-primary px-3 py-1.5 text-xs" onClick={() => setRestocking(p)}>
                          <PackagePlus size={14} /> Restock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {restocking && <RestockModal product={peekProduct(restocking.barcode) ?? restocking} onClose={() => setRestocking(null)} />}
    </div>
  );
}

function SummaryTile({ icon: Icon, label, value, className }) {
  return (
    <div className={`flex items-center gap-4 rounded-2xl border p-4 ${className}`}>
      <Icon size={28} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{label}</p>
        <p className="text-3xl font-extrabold tabular-nums">{value}</p>
      </div>
    </div>
  );
}
