import { useState } from 'react';
import { Hash, Network, Layers, Activity, Search, ArrowRight, ArrowDown } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import DsaTag from '../components/DsaTag.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { describeCartAction } from '../utils/cartActions.js';
import { formatTime } from '../utils/dateUtils.js';

/**
 * DSA INSPECTOR — a live look inside the three custom data structures.
 * Useful during the defense to show exactly what each structure holds.
 */
export default function DSAInspector() {
  const { productTable, stockHeap, cartStack, dsaLog } = useStore();

  return (
    <div className="space-y-6">
      <PageHeader
        title="DSA Inspector"
        description="Live view of the custom HashTable, MinHeap and Stack used by the system (read-only)."
      />
      <HashTablePanel productTable={productTable} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <MinHeapPanel stockHeap={stockHeap} productTable={productTable} />
        </div>
        <StackPanel cartStack={cartStack} />
      </div>
      <LogPanel dsaLog={dsaLog} />
    </div>
  );
}

function PanelTitle({ icon: Icon, title, tag, color }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}>
        <Icon size={18} />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {tag && <span className="text-sm text-ink-soft">{tag}</span>}
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-xl bg-cream-100 px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="text-xl font-bold tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-ink-soft">{sub}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  HASH TABLE                                                         */
/* ------------------------------------------------------------------ */
function HashTablePanel({ productTable }) {
  const [input, setInput] = useState('4800194152303');
  const [trace, setTrace] = useState(null);

  const buckets = productTable.getBucketSnapshot();
  const loadFactor = productTable.loadFactor();
  let longestChain = 0;
  let emptyBuckets = 0;
  let collisions = 0;
  for (const chain of buckets) {
    if (chain.length > longestChain) longestChain = chain.length;
    if (chain.length === 0) emptyBuckets++;
    if (chain.length > 1) collisions += chain.length - 1;
  }

  function runTrace(event) {
    event.preventDefault();
    const key = input.trim();
    if (key === '') return;
    setTrace({ key, ...productTable.traceLookup(key) });
  }

  return (
    <section className="card p-5">
      <PanelTitle icon={Hash} title="HashTable" tag="barcode → product · separate chaining" color="bg-emerald-50 text-emerald-700" />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Items (n)" value={productTable.size()} />
        <Stat label="Capacity" value={productTable.capacity} sub="buckets" />
        <Stat label="Load factor" value={loadFactor.toFixed(2)} sub="resize when > 0.75" />
        <Stat label="Resizes" value={productTable.resizeCount} sub="since app start" />
        <Stat label="Longest chain" value={longestChain} sub={`${collisions} collision${collisions === 1 ? '' : 's'}`} />
        <Stat label="Empty buckets" value={emptyBuckets} />
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200">
        <div className={`h-full rounded-full ${loadFactor > 0.75 ? 'bg-red-500' : 'bg-emerald-600'}`} style={{ width: `${Math.min(100, loadFactor * 100)}%` }} />
      </div>
      <p className="mt-1 text-[11px] text-ink-soft">Load factor bar — when it passes 75% the table doubles its capacity and rehashes every key.</p>

      {/* Lookup tracer */}
      <form onSubmit={runTrace} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input value={input} onChange={(e) => setInput(e.target.value)} className="input pl-10 font-mono" placeholder="Barcode to trace" aria-label="Barcode to trace" />
        </div>
        <button type="submit" className="btn-primary">Trace get()</button>
      </form>
      {trace && (
        <div className={`mt-3 rounded-xl border px-4 py-3 text-sm ${trace.found ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}>
          <p>
            <code className="font-mono">hash("{trace.key}")</code> = polynomial rolling hash mod {productTable.capacity} ={' '}
            <b>bucket {trace.bucketIndex}</b>
          </p>
          <p className="mt-1">
            Compared {trace.comparedKeys.length} key{trace.comparedKeys.length === 1 ? '' : 's'} in the chain
            {trace.comparedKeys.length > 0 && (
              <>: <span className="font-mono text-xs">{trace.comparedKeys.join(' → ')}</span></>
            )}
          </p>
          <p className="mt-1 font-semibold">{trace.found ? `Found: ${trace.value.name}` : 'Not found → POS shows "Unknown Barcode"'}</p>
        </div>
      )}

      {/* Buckets */}
      <div className="mt-5 grid max-h-[420px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 md:grid-cols-2">
        {buckets.map((chain, index) => (
          <div
            key={index}
            className={`flex min-h-10 items-center gap-2 rounded-lg border px-2 py-1.5 ${
              trace && trace.bucketIndex === index ? 'border-mango-500 bg-mango-100/50' : 'border-stone-200'
            }`}
          >
            <span className="w-8 shrink-0 text-right font-mono text-xs font-bold text-ink-soft">[{index}]</span>
            {chain.length === 0 ? (
              <span className="text-xs text-stone-400">null</span>
            ) : (
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                {chain.map((node, i) => (
                  <span key={node.key} className="flex items-center gap-1">
                    {i > 0 && <ArrowRight size={12} className="text-stone-400" />}
                    <span
                      title={`${node.key} — ${node.value.name}`}
                      className={`max-w-[160px] truncate rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        trace && trace.found && trace.key === node.key ? 'bg-emerald-700 text-white' : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {node.value.name}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  MIN HEAP                                                           */
/* ------------------------------------------------------------------ */
function MinHeapPanel({ stockHeap, productTable }) {
  const items = stockHeap.toArray();
  const nameOf = (key) => productTable.get(key)?.name ?? key;

  // Split the array into tree levels: 1, 2, 4, 8 … nodes (show first 4 levels).
  const levels = [];
  let start = 0;
  let width = 1;
  while (start < items.length && levels.length < 4) {
    levels.push(items.slice(start, start + width).map((item, i) => ({ ...item, index: start + i })));
    start += width;
    width *= 2;
  }

  return (
    <section className="card h-full p-5">
      <PanelTitle icon={Network} title="MinHeap" tag="ordered by stock · root = lowest" color="bg-red-50 text-red-600" />
      <div className="mb-4 flex flex-wrap gap-2">
        <DsaTag>size = {stockHeap.size()}</DsaTag>
        <DsaTag>positionMap = custom HashTable</DsaTag>
        <DsaTag>parent(i) = ⌊(i−1)/2⌋ · children = 2i+1, 2i+2</DsaTag>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-ink-soft">The heap is empty.</p>
      ) : (
        <div className="space-y-3 overflow-x-auto rounded-xl bg-cream-50 p-4">
          {levels.map((level, depth) => (
            <div key={depth} className="flex min-w-[560px] justify-around">
              {level.map((node) => (
                <div key={node.key} className="flex flex-col items-center" title={`[${node.index}] ${nameOf(node.key)} — stock ${node.priority}`}>
                  <div
                    className={`grid h-11 w-11 place-items-center rounded-full border-2 text-sm font-bold tabular-nums ${
                      node.index === 0 ? 'border-red-500 bg-red-50 text-red-700' : 'border-emerald-600/40 bg-white text-ink'
                    }`}
                  >
                    {node.priority}
                  </div>
                  <span className="mt-1 max-w-[72px] truncate text-[10px] text-ink-soft">{nameOf(node.key)}</span>
                </div>
              ))}
            </div>
          ))}
          {items.length > 15 && <p className="text-center text-[11px] text-ink-soft">+ {items.length - 15} more nodes in deeper levels (see array below)</p>}
        </div>
      )}

      <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-ink-soft">Array representation</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <div key={item.key} title={nameOf(item.key)} className={`rounded-lg border px-2 py-1 text-center ${i === 0 ? 'border-red-300 bg-red-50' : 'border-stone-200 bg-white'}`}>
            <p className="font-mono text-[10px] text-stone-400">[{i}]</p>
            <p className="text-sm font-bold tabular-nums">{item.priority}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  STACK                                                              */
/* ------------------------------------------------------------------ */
function StackPanel({ cartStack }) {
  const actions = cartStack.toArray(); // top → bottom
  return (
    <section className="card h-full p-5">
      <PanelTitle icon={Layers} title="Stack" tag="cart undo · LIFO" color="bg-mango-100 text-mango-600" />
      <div className="mb-4 flex flex-wrap gap-2">
        <DsaTag tone="yellow">size = {cartStack.size()}</DsaTag>
        <DsaTag tone="yellow">isEmpty() = {String(cartStack.isEmpty())}</DsaTag>
      </div>
      {actions.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-stone-300 px-4 py-10 text-center text-sm text-ink-soft">
          Stack is empty.
          <br />
          Add items in the POS to push actions.
        </div>
      ) : (
        <div className="flex flex-col items-stretch gap-1.5">
          <p className="flex items-center gap-1 text-xs font-semibold text-mango-600">
            <ArrowDown size={14} className="rotate-180" /> TOP — next Undo pops this
          </p>
          {actions.map((action, i) => (
            <div
              key={i}
              className={`rounded-lg border px-3 py-2 text-sm ${i === 0 ? 'border-mango-400 bg-mango-100 font-semibold' : 'border-stone-200 bg-white'}`}
            >
              <span className="mr-2 font-mono text-[11px] text-ink-soft">{action.type}</span>
              {describeCartAction(action)}
            </div>
          ))}
          <div className="mt-1 h-1 rounded-full bg-stone-300" />
          <p className="text-center text-[11px] text-ink-soft">bottom</p>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  OPERATION LOG                                                      */
/* ------------------------------------------------------------------ */
function LogPanel({ dsaLog }) {
  return (
    <section className="card p-5">
      <PanelTitle icon={Activity} title="Operation Log" tag="most recent first" color="bg-sky-50 text-sky-700" />
      {dsaLog.length === 0 ? (
        <p className="text-sm text-ink-soft">No operations yet. Use the POS or Inventory and come back here.</p>
      ) : (
        <div className="max-h-80 overflow-y-auto rounded-xl bg-ink p-4 font-mono text-xs leading-relaxed text-emerald-100">
          {dsaLog.map((op) => (
            <div key={op.id} className="flex gap-3">
              <span className="shrink-0 text-stone-500">{formatTime(op.time)}</span>
              <span className={`w-16 shrink-0 ${op.structure === 'Stack' ? 'text-mango-300' : op.structure === 'MinHeap' ? 'text-red-300' : 'text-emerald-300'}`}>
                {op.structure}
              </span>
              <span className="break-all text-white">{op.operation}</span>
              <span className="text-stone-400">→ {op.result}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
