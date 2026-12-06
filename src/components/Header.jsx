import { useEffect, useState } from 'react';
import { Menu, ShoppingCart, CalendarDays } from 'lucide-react';

/** Top bar: mobile menu button, live date/time and a shortcut to the cart. */
export default function Header({ pageLabel, onOpenMenu, cartUnits, onGoToPOS }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const dateText = now.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const timeText = now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-stone-200 bg-cream-50/90 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onOpenMenu} className="rounded-lg p-2 text-ink-soft hover:bg-stone-200/60 lg:hidden" aria-label="Open menu">
        <Menu size={20} />
      </button>
      <p className="text-sm font-semibold text-ink lg:hidden">{pageLabel}</p>

      <div className="ml-auto flex items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-2 text-sm text-ink-soft md:flex">
          <CalendarDays size={16} className="text-emerald-700" />
          <span>{dateText}</span>
          <span className="font-semibold tabular-nums text-ink">{timeText}</span>
        </div>
        <button type="button" onClick={onGoToPOS} className="relative inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
          <ShoppingCart size={17} />
          <span className="hidden sm:inline">Cart</span>
          {cartUnits > 0 && (
            <span className="rounded-full bg-mango-400 px-1.5 text-xs font-bold tabular-nums text-emerald-950">{cartUnits}</span>
          )}
        </button>
      </div>
    </header>
  );
}
