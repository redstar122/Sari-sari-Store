import { formatCurrency } from '../utils/formatCurrency.js';
import { lastNDays, toDateKey } from '../utils/dateUtils.js';

/**
 * Simple bar chart of sales for the last 7 days, built with plain divs
 * (no chart library). Values come from the real sales history.
 */
export default function SalesChart({ sales }) {
  const days = lastNDays(7);

  // Add up the totals for each day.
  const totals = days.map((day) => {
    const key = toDateKey(day);
    let sum = 0;
    for (const sale of sales) {
      if (toDateKey(sale.date) === key) sum += sale.total;
    }
    return Math.round(sum * 100) / 100;
  });

  let max = 0;
  for (const t of totals) if (t > max) max = t;
  const weekTotal = totals.reduce((a, b) => a + b, 0);
  const todayKey = toDateKey(new Date());

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <p className="text-sm text-ink-soft">Last 7 days</p>
        <p className="text-sm">
          <span className="text-ink-soft">Week total: </span>
          <span className="font-bold tabular-nums">{formatCurrency(weekTotal)}</span>
        </p>
      </div>
      <div className="flex h-48 items-end gap-2 sm:gap-3">
        {days.map((day, i) => {
          const value = totals[i];
          const height = value === 0 ? 0 : Math.max(4, Math.round((value / max) * 100));
          const isTodayBar = toDateKey(day) === todayKey;
          return (
            <div key={toDateKey(day)} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className={`text-[11px] font-semibold tabular-nums ${value > 0 ? 'text-ink' : 'text-stone-400'}`}>
                {value > 0 ? `₱${Math.round(value).toLocaleString('en-PH')}` : '—'}
              </span>
              <div className="relative flex w-full flex-1 items-end border-b-2 border-stone-200">
                <div
                  title={`${day.toDateString()}: ${formatCurrency(value)}`}
                  className={`w-full rounded-t-lg transition-all duration-500 ${isTodayBar ? 'bg-mango-400' : 'bg-emerald-600 group-hover:bg-emerald-700'}`}
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className={`text-xs ${isTodayBar ? 'font-bold text-ink' : 'text-ink-soft'}`}>
                {isTodayBar ? 'Today' : day.toLocaleDateString('en-PH', { weekday: 'short' })}
              </span>
            </div>
          );
        })}
      </div>
      {max === 0 && (
        <p className="mt-3 text-center text-xs text-ink-soft">No sales recorded yet. Complete a checkout in the POS to see the chart grow.</p>
      )}
    </div>
  );
}
