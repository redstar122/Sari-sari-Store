import { useState } from 'react';
import { Search, Receipt, Eye, CalendarDays, X } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import ReceiptModal from '../components/ReceiptModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';
import { formatDateTime, toDateKey } from '../utils/dateUtils.js';

/** SALES HISTORY — list of completed transactions with search and date filter. */
export default function SalesHistory() {
  const { sales, settings } = useStore();
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [viewing, setViewing] = useState(null);

  const q = query.trim().toLowerCase();
  const filtered = sales.filter((sale) => {
    const matchesText =
      q === '' || sale.id.toLowerCase().includes(q) || sale.items.some((item) => item.name.toLowerCase().includes(q));
    const day = toDateKey(sale.date); // "YYYY-MM-DD" strings compare correctly
    const afterFrom = fromDate === '' || day >= fromDate;
    const beforeTo = toDate === '' || day <= toDate;
    return matchesText && afterFrom && beforeTo;
  });

  let filteredTotal = 0;
  let filteredItems = 0;
  for (const sale of filtered) {
    filteredTotal += sale.total;
    filteredItems += sale.itemCount;
  }

  const today = toDateKey(new Date());
  const hasFilters = query !== '' || fromDate !== '' || toDate !== '';
  const invalidRange = fromDate !== '' && toDate !== '' && fromDate > toDate;

  function showToday() {
    setFromDate(today);
    setToDate(today);
  }

  function clearFilters() {
    setQuery('');
    setFromDate('');
    setToDate('');
  }

  return (
    <div>
      <PageHeader title="Sales History" description="Every completed checkout is saved here." />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Summary label="Transactions" value={filtered.length} />
        <Summary label="Items sold" value={filteredItems} />
        <Summary label="Total revenue" value={formatCurrency(filteredTotal)} accent />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-stone-200 p-4 lg:flex-row lg:items-end">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search transaction ID or product name…" className="input pl-10" aria-label="Search sales" />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="label" htmlFor="from-date">From</label>
              <input id="from-date" type="date" value={fromDate} max={toDate || undefined} onChange={(e) => setFromDate(e.target.value)} className="input w-40" />
            </div>
            <div>
              <label className="label" htmlFor="to-date">To</label>
              <input id="to-date" type="date" value={toDate} min={fromDate || undefined} onChange={(e) => setToDate(e.target.value)} className="input w-40" />
            </div>
            <button type="button" className="btn-secondary" onClick={showToday}>
              <CalendarDays size={16} /> Today
            </button>
            {hasFilters && (
              <button type="button" className="btn-ghost" onClick={clearFilters}>
                <X size={16} /> Clear
              </button>
            )}
          </div>
        </div>
        {invalidRange && <p className="border-b border-stone-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700">“From” date is after the “To” date, so no transactions can match.</p>}

        {filtered.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={sales.length === 0 ? 'No transactions yet' : 'No matching transactions'}
            message={sales.length === 0 ? 'Complete a checkout in the POS and it will show up here.' : 'Try another search or date range.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3 text-right">Items</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Payment</th>
                  <th className="px-4 py-3 text-right">Change</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((sale) => (
                  <tr key={sale.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{sale.id}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatDateTime(sale.date)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{sale.itemCount}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-700">{formatCurrency(sale.total)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(sale.cash)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(sale.change)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setViewing(sale)} className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-stone-200">
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewing && <ReceiptModal sale={viewing} storeName={settings.storeName} onClose={() => setViewing(null)} />}
    </div>
  );
}

function Summary({ label, value, accent }) {
  return (
    <div className={`card p-4 ${accent ? 'border-emerald-700 bg-emerald-700 text-white' : ''}`}>
      <p className={`text-xs font-semibold uppercase tracking-wide ${accent ? 'text-emerald-100' : 'text-ink-soft'}`}>{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
