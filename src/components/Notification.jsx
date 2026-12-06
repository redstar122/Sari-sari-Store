import { CircleCheck, CircleAlert, TriangleAlert, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

const STYLES = {
  success: { icon: CircleCheck, bar: 'bg-emerald-600', iconColor: 'text-emerald-600' },
  error: { icon: CircleAlert, bar: 'bg-red-600', iconColor: 'text-red-600' },
  warning: { icon: TriangleAlert, bar: 'bg-mango-500', iconColor: 'text-mango-600' },
  info: { icon: Info, bar: 'bg-sky-600', iconColor: 'text-sky-600' },
};

/** Toast notifications shown in the top-right corner. */
export default function Notification() {
  const { notifications, dismissNotification } = useStore();

  return (
    <div className="pointer-events-none fixed right-3 top-3 z-[60] flex w-[min(380px,calc(100vw-1.5rem))] flex-col gap-2" aria-live="polite">
      {notifications.map((n) => {
        const style = STYLES[n.type] ?? STYLES.info;
        const Icon = style.icon;
        return (
          <div key={n.id} role={n.type === 'error' ? 'alert' : 'status'} className="animate-pop-in pointer-events-auto flex overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lift">
            <div className={`w-1.5 shrink-0 ${style.bar}`} />
            <div className="flex flex-1 items-start gap-3 px-3.5 py-3">
              <Icon size={20} className={`mt-0.5 shrink-0 ${style.iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{n.title}</p>
                {n.message && <p className="mt-0.5 text-sm text-ink-soft">{n.message}</p>}
              </div>
              <button type="button" onClick={() => dismissNotification(n.id)} className="rounded p-0.5 text-stone-400 hover:text-ink" aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
