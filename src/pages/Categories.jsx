import { UtensilsCrossed, CupSoda, Cookie, Soup, SprayCan, House, Shapes, ArrowRight } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { CATEGORIES } from '../utils/sampleData.js';
import { formatCurrency } from '../utils/formatCurrency.js';

const CATEGORY_STYLE = {
  Food: { icon: UtensilsCrossed, color: 'bg-orange-50 text-orange-600' },
  Beverages: { icon: CupSoda, color: 'bg-sky-50 text-sky-600' },
  Snacks: { icon: Cookie, color: 'bg-mango-100 text-mango-600' },
  'Canned Goods': { icon: Soup, color: 'bg-red-50 text-red-600' },
  'Personal Care': { icon: SprayCan, color: 'bg-pink-50 text-pink-600' },
  Household: { icon: House, color: 'bg-emerald-50 text-emerald-700' },
  Other: { icon: Shapes, color: 'bg-stone-100 text-ink-soft' },
};

/**
 * PRODUCT CATEGORIES — summary card per category.
 * Clicking a card opens the Inventory page filtered to that category.
 */
export default function Categories({ onNavigate }) {
  const { products } = useStore();

  const summaries = CATEGORIES.map((category) => {
    let count = 0;
    let units = 0;
    let value = 0;
    let low = 0;
    for (const p of products) {
      if (p.category !== category) continue;
      count++;
      units += p.stock;
      value += p.price * p.stock;
      if (p.stock <= p.reorderLevel) low++;
    }
    return { category, count, units, value, low };
  });

  return (
    <div>
      <PageHeader title="Product Categories" description="Pick a category to see its products in the Inventory." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map((s) => {
          const style = CATEGORY_STYLE[s.category];
          const Icon = style.icon;
          return (
            <button
              key={s.category}
              type="button"
              onClick={() => onNavigate('inventory', { category: s.category })}
              className="card group flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="flex items-start justify-between">
                <div className={`grid h-12 w-12 place-items-center rounded-2xl ${style.color}`}>
                  <Icon size={24} />
                </div>
                {s.low > 0 && (
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">{s.low} low</span>
                )}
              </div>
              <h2 className="mt-4 text-lg font-bold">{s.category}</h2>
              <p className="text-sm text-ink-soft">
                {s.count} product{s.count === 1 ? '' : 's'} · {s.units.toLocaleString('en-PH')} units
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">Stock value</p>
                  <p className="font-bold tabular-nums">{formatCurrency(s.value)}</p>
                </div>
                <ArrowRight size={18} className="text-stone-400 transition group-hover:translate-x-1 group-hover:text-emerald-700" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
