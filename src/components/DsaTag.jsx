/**
 * Small code-style tag that tells the audience which data structure
 * powers a UI element, e.g. <DsaTag>MinHeap.peek()</DsaTag>.
 */
export default function DsaTag({ children, tone = 'green' }) {
  const tones = {
    green: 'bg-emerald-50 text-emerald-800 ring-emerald-700/15',
    yellow: 'bg-mango-100 text-mango-600 ring-mango-500/25',
    dark: 'bg-white/10 text-emerald-100 ring-white/20',
  };
  return (
    <code className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium ring-1 ring-inset ${tones[tone]}`}>
      {children}
    </code>
  );
}
