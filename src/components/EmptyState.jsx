/** Friendly placeholder for empty tables/lists. */
export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-cream-100 text-mango-600">
          <Icon size={24} />
        </div>
      )}
      <p className="font-semibold text-ink">{title}</p>
      {message && <p className="mt-1 max-w-xs text-sm text-ink-soft">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
