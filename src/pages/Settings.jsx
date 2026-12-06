import { useState } from 'react';
import { Store, RotateCcw, Trash2, Database, Save } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { createSampleProducts } from '../utils/sampleData.js';

const SAMPLE_COUNT = createSampleProducts().length;

/** SETTINGS — store name, Reset Demo Data and clearing sales history. */
export default function Settings() {
  const { settings, products, sales, updateStoreName, resetDemoData, clearSalesHistory } = useStore();
  const [storeName, setStoreName] = useState(settings.storeName);
  const [confirm, setConfirm] = useState(null); // 'reset' | 'clear-sales' | null

  function handleSave(event) {
    event.preventDefault();
    updateStoreName(storeName);
  }

  function handleConfirm() {
    if (confirm === 'reset') resetDemoData();
    if (confirm === 'clear-sales') clearSalesHistory();
    setConfirm(null);
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" description="Store details and demo data controls." />

      <div className="space-y-5">
        <section className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Store size={18} className="text-emerald-700" />
            <h2 className="font-bold">Store details</h2>
          </div>
          <form onSubmit={handleSave} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label" htmlFor="store-name">Store name</label>
              <input id="store-name" value={storeName} onChange={(e) => setStoreName(e.target.value)} maxLength={50} className="input" />
            </div>
            <button type="submit" className="btn-primary">
              <Save size={16} /> Save
            </button>
          </form>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Database size={18} className="text-emerald-700" />
            <h2 className="font-bold">Saved data (LocalStorage)</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-cream-100 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Products</p>
              <p className="text-2xl font-bold tabular-nums">{products.length}</p>
            </div>
            <div className="rounded-xl bg-cream-100 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Transactions</p>
              <p className="text-2xl font-bold tabular-nums">{sales.length}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-ink-soft">
            Data is saved in this browser. On every start-up the HashTable and MinHeap are rebuilt from the saved product list.
          </p>
        </section>

        <section className="card border-red-200 p-5">
          <h2 className="font-bold text-red-700">Demo controls</h2>
          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">Reset Demo Data</p>
                <p className="text-sm text-ink-soft">Restores the {SAMPLE_COUNT} sample products and clears all sales and the cart.</p>
              </div>
              <button type="button" className="btn-danger shrink-0" onClick={() => setConfirm('reset')}>
                <RotateCcw size={16} /> Reset Demo Data
              </button>
            </div>
            <div className="flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">Clear Sales History</p>
                <p className="text-sm text-ink-soft">Deletes all transactions but keeps the products and stock.</p>
              </div>
              <button type="button" className="btn-secondary shrink-0 text-red-700" onClick={() => setConfirm('clear-sales')} disabled={sales.length === 0}>
                <Trash2 size={16} /> Clear Sales
              </button>
            </div>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirm !== null}
        title={confirm === 'reset' ? 'Reset all demo data?' : 'Clear sales history?'}
        message={
          confirm === 'reset'
            ? 'All products will go back to the original sample list and every transaction will be deleted. This cannot be undone.'
            : `All ${sales.length} transactions will be deleted. Products and stock are not changed. This cannot be undone.`
        }
        confirmLabel={confirm === 'reset' ? 'Reset' : 'Clear'}
        onConfirm={handleConfirm}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
