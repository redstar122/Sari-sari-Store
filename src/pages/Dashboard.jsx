import {
  Package,
  Wallet,
  TrendingUp,
  Receipt,
  TriangleAlert,
  ScanBarcode,
  ArrowRight,
  ChartColumn,
  Flame,
} from 'lucide-react';
import StatCard from '../components/StatCard.jsx';
import SalesChart from '../components/SalesChart.jsx';
import StockBadge from '../components/StockBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import DsaTag from '../components/DsaTag.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';
import { formatDateTime, isToday } from '../utils/dateUtils.js';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Magandang umaga';
  if (hour < 18) return 'Magandang hapon';
  return 'Magandang gabi';
}

/** Overview of the store. Every number is computed from real app data. */
export default function Dashboard({ onNavigate }) {
  const { products, sales, settings, getLowestStockProduct, getLowStockProducts } = useStore();

  // ----- Statistics (computed live from products and sales) -----
  let inventoryValue = 0;
  let totalUnits = 0;
  for (const p of products) {
    inventoryValue += p.price * p.stock;
    totalUnits += p.stock;
  }

  let todaySales = 0;
  let todayCount = 0;
  for (const sale of sales) {
    if (isToday(sale.date)) {
      todaySales += sale.total;
      todayCount++;
    }
  }

  const lowStock = getLowStockProducts(); // ordered by the MinHeap
  const lowest = getLowestStockProduct(); // MinHeap.peek()
  const recentSales = sales.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <section className="card relative overflow-hidden border-0 bg-emerald-800 text-white">
        <div className="awning" />
        <div className="flex flex-col gap-4 px-6 pb-6 pt-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-mango-300">{greeting()}! 👋</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{settings.storeName}</h1>
            <p className="mt-1 text-sm text-emerald-100">
              {todayCount === 0
                ? 'No sales yet today. Ready to open the tindahan?'
                : `${todayCount} sale${todayCount === 1 ? '' : 's'} today totaling ${formatCurrency(todaySales)}.`}
            </p>
          </div>
          <button type="button" onClick={() => onNavigate('pos')} className="btn-accent h-12 px-6 text-base">
            <ScanBarcode size={20} /> Open Cashier
          </button>
        </div>
      </section>

      {/* Stat cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Package} label="Total Products" value={products.length} hint={`${totalUnits.toLocaleString('en-PH')} units on hand`} onClick={() => onNavigate('inventory')} />
        <StatCard icon={Wallet} label="Inventory Value" value={formatCurrency(inventoryValue)} hint="Selling price × stock" tone="sky" />
        <StatCard icon={TrendingUp} label="Today's Sales" value={formatCurrency(todaySales)} hint={`${sales.length} transaction${sales.length === 1 ? '' : 's'} all-time`} tone="yellow" onClick={() => onNavigate('sales')} />
        <StatCard icon={Receipt} label="Transactions Today" value={todayCount} hint="Completed checkouts" tone="stone" onClick={() => onNavigate('sales')} />
        <StatCard icon={TriangleAlert} label="Low Stock Items" value={lowStock.length} hint="At or below reorder level" tone="red" onClick={() => onNavigate('lowstock')} />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Sales chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-2 flex items-center gap-2">
            <ChartColumn size={18} className="text-emerald-700" />
            <h2 className="font-bold">Sales Overview</h2>
          </div>
          <SalesChart sales={sales} />
        </div>

        {/* Most critical item from the heap */}
        <div className="card flex flex-col p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame size={18} className="text-red-600" />
              <h2 className="font-bold">Most Critical Item</h2>
            </div>
            <DsaTag>MinHeap.peek()</DsaTag>
          </div>
          {lowest ? (
            <div className="flex flex-1 flex-col">
              <div className={`flex-1 rounded-2xl p-4 ${lowest.stock === 0 ? 'bg-red-50' : lowest.stock <= lowest.reorderLevel ? 'bg-mango-100/60' : 'bg-emerald-50'}`}>
                <StockBadge product={lowest} />
                <p className="mt-3 text-lg font-bold leading-tight">{lowest.name}</p>
                <p className="mt-1 text-sm text-ink-soft">{lowest.category}</p>
                <div className="mt-4 flex items-end gap-2">
                  <span className={`text-5xl font-extrabold tabular-nums ${lowest.stock === 0 ? 'text-red-600' : 'text-ink'}`}>{lowest.stock}</span>
                  <span className="pb-2 text-sm text-ink-soft">left · reorder at {lowest.reorderLevel}</span>
                </div>
              </div>
              <button type="button" onClick={() => onNavigate('lowstock')} className="btn-secondary mt-4 w-full">
                View all alerts <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <EmptyState icon={Package} title="No products yet" message="Add products in Inventory." />
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent sales */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
            <h2 className="font-bold">Recent Sales</h2>
            <button type="button" onClick={() => onNavigate('sales')} className="text-sm font-semibold text-emerald-700 hover:underline">View all</button>
          </div>
          {recentSales.length === 0 ? (
            <EmptyState icon={Receipt} title="No sales yet" message="Completed transactions will appear here." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {recentSales.map((sale) => (
                <li key={sale.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-ink">{sale.id}</p>
                    <p className="text-xs text-ink-soft">{formatDateTime(sale.date)} · {sale.itemCount} item{sale.itemCount === 1 ? '' : 's'}</p>
                  </div>
                  <span className="font-bold tabular-nums text-emerald-700">{formatCurrency(sale.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Low stock alerts */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <h2 className="font-bold">Low-Stock Alerts</h2>
              <DsaTag tone="yellow">heap order</DsaTag>
            </div>
            <button type="button" onClick={() => onNavigate('lowstock')} className="text-sm font-semibold text-emerald-700 hover:underline">Manage</button>
          </div>
          {lowStock.length === 0 ? (
            <EmptyState icon={Package} title="All stocked up!" message="No product is at or below its reorder level." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.barcode} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-ink-soft">Reorder at {p.reorderLevel}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className={`text-sm font-bold tabular-nums ${p.stock === 0 ? 'text-red-600' : 'text-mango-600'}`}>{p.stock} left</span>
                    <StockBadge product={p} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
