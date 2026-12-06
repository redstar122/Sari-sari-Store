import {
  LayoutDashboard,
  ScanBarcode,
  Package,
  TriangleAlert,
  Receipt,
  Tags,
  Binary,
  Settings,
  Store,
  X,
} from 'lucide-react';

/** The pages shown in the sidebar navigation. */
export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', label: 'POS / Cashier', icon: ScanBarcode },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'lowstock', label: 'Low Stock Alerts', icon: TriangleAlert },
  { id: 'sales', label: 'Sales History', icon: Receipt },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'dsa', label: 'DSA Inspector', icon: Binary },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ currentPage, onNavigate, storeName, lowStockCount, cartUnits, mobileOpen, onCloseMobile }) {
  return (
    <>
      {/* Dark overlay behind the drawer on small screens */}
      {mobileOpen && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={onCloseMobile} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-emerald-950 text-emerald-50 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="awning shrink-0" />

        <div className="flex items-center gap-3 px-5 pb-5 pt-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mango-400 text-emerald-950 shadow-md">
            <Store size={24} strokeWidth={2.2} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight text-white" title={storeName}>{storeName}</p>
            <p className="text-xs text-emerald-300">POS &amp; Inventory</p>
          </div>
          <button type="button" className="rounded-lg p-1 text-emerald-300 hover:bg-white/10 lg:hidden" onClick={onCloseMobile} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            let badge = null;
            if (item.id === 'lowstock' && lowStockCount > 0) {
              badge = <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">{lowStockCount}</span>;
            }
            if (item.id === 'pos' && cartUnits > 0) {
              badge = <span className="rounded-full bg-mango-400 px-2 py-0.5 text-[11px] font-bold text-emerald-950">{cartUnits}</span>;
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active ? 'bg-emerald-800 text-white shadow-inner' : 'text-emerald-100/80 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon size={19} className={active ? 'text-mango-300' : 'text-emerald-400 group-hover:text-emerald-200'} />
                <span className="flex-1 text-left">{item.label}</span>
                {badge}
              </button>
            );
          })}
        </nav>

        <div className="m-3 rounded-xl bg-white/5 p-3 text-xs text-emerald-200">
          <p className="font-semibold text-emerald-50">Powered by custom DSA</p>
          <p className="mt-1 leading-relaxed text-emerald-300">HashTable · MinHeap · Stack</p>
        </div>
      </aside>
    </>
  );
}
