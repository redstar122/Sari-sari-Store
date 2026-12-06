import { useState } from 'react';
import { Plus, Search, PackageSearch, Zap } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import ProductTable from '../components/ProductTable.jsx';
import ProductFormModal from '../components/ProductFormModal.jsx';
import RestockModal from '../components/RestockModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { CATEGORIES } from '../utils/sampleData.js';
import { getStockStatus } from '../utils/stockStatus.js';

/**
 * INVENTORY MANAGEMENT
 * Add / Edit / Delete / Restock — every change updates the HashTable and MinHeap.
 * Search: an exact barcode uses HashTable.get() (O(1));
 *         partial text falls back to a simple linear filter.
 */
export default function Inventory({ initialCategory, initialStatus }) {
  const { products, peekProduct, deleteProduct } = useStore();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory ?? 'All');
  const [status, setStatus] = useState(initialStatus ?? 'all');

  const [formState, setFormState] = useState({ open: false, product: null, key: 0 });
  const [restocking, setRestocking] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // --- Search ---
  const trimmed = query.trim();
  const exactMatch = trimmed !== '' ? peekProduct(trimmed) : null; // HashTable.get()

  let visible;
  if (exactMatch) {
    visible = [exactMatch];
  } else {
    const q = trimmed.toLowerCase();
    visible = products.filter((p) => {
      const matchesText = q === '' || p.name.toLowerCase().includes(q) || p.barcode.includes(q);
      const matchesCategory = category === 'All' || p.category === category;
      const matchesStatus = status === 'all' || getStockStatus(p) === status;
      return matchesText && matchesCategory && matchesStatus;
    });
  }

  function openAdd() {
    setFormState((prev) => ({ open: true, product: null, key: prev.key + 1 }));
  }

  function openEdit(product) {
    setFormState((prev) => ({ open: true, product, key: prev.key + 1 }));
  }

  function confirmDelete() {
    deleteProduct(deleting.barcode);
    setDeleting(null);
  }

  return (
    <div>
      <PageHeader
        title="Inventory"
        description={`${products.length} products registered · every change updates the HashTable and MinHeap`}
        actions={
          <button type="button" className="btn-primary" onClick={openAdd}>
            <Plus size={18} /> Add Product
          </button>
        }
      />

      <div className="card overflow-hidden">
        {/* Toolbar */}
        <div className="space-y-3 border-b border-stone-200 p-4">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by product name or barcode…"
                className="input pl-10"
                aria-label="Search inventory"
              />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input md:w-48" aria-label="Filter by stock status">
              <option value="all">All stock statuses</option>
              <option value="in">In Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...CATEGORIES].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  category === c ? 'bg-emerald-700 text-white' : 'bg-stone-100 text-ink-soft hover:bg-stone-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {exactMatch && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Zap size={14} /> Exact barcode match found instantly with <code className="font-mono">HashTable.get("{trimmed}")</code>
            </p>
          )}
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No products found"
            message="Try a different search, category or status filter."
            action={<button type="button" className="btn-secondary" onClick={() => { setQuery(''); setCategory('All'); setStatus('all'); }}>Clear filters</button>}
          />
        ) : (
          <ProductTable
            products={visible}
            onRestock={setRestocking}
            onEdit={openEdit}
            onDelete={setDeleting}
            highlightBarcode={exactMatch?.barcode}
          />
        )}
        <div className="border-t border-stone-200 px-4 py-2.5 text-xs text-ink-soft">
          Showing {visible.length} of {products.length} products
        </div>
      </div>

      {formState.open && (
        <ProductFormModal
          key={formState.key}
          open
          product={formState.product}
          onClose={() => setFormState((prev) => ({ ...prev, open: false }))}
        />
      )}
      {restocking && <RestockModal product={peekProduct(restocking.barcode) ?? restocking} onClose={() => setRestocking(null)} />}
      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete product?"
        message={deleting ? `"${deleting.name}" (${deleting.barcode}) will be removed from the HashTable, the MinHeap and the inventory list. This cannot be undone.` : ''}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
