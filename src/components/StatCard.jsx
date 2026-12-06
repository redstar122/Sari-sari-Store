/** Dashboard statistic tile. */
const TONES = {
  green: 'bg-emerald-50 text-emerald-700',
  yellow: 'bg-mango-100 text-mango-600',
  red: 'bg-red-50 text-red-600',
  sky: 'bg-sky-50 text-sky-700',
  stone: 'bg-stone-100 text-ink-soft',
};

export default function StatCard({ icon: Icon, label, value, hint, tone = 'green', onClick }) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`card flex items-start gap-4 p-4 text-left ${onClick ? 'transition hover:-translate-y-0.5 hover:shadow-lift' : ''}`}
    >
      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${TONES[tone]}`}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
        <p className="mt-1 truncate text-2xl font-bold tabular-nums text-ink">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>}
      </div>
    </Wrapper>
  );
}
