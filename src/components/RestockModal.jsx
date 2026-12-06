import { useState } from 'react';
import { PackagePlus } from 'lucide-react';
import Modal from './Modal.jsx';
import StockBadge from './StockBadge.jsx';
import { useStore } from '../context/StoreContext.jsx';

/** Adds stock to a product. Calls restockProduct() → HashTable.update + MinHeap.updateKey. */
export default function RestockModal({ product, onClose }) {
  const { restockProduct } = useStore();
  const [qty, setQty] = useState('');
  const [error, setError] = useState('');

  if (!product) return null;

  function handleSubmit(event) {
    event.preventDefault();
    const result = restockProduct(product.barcode, qty);
    if (result.ok) onClose();
    else setError(result.error);
  }

  const quickAmounts = [6, 12, 24, 48];

  return (
    <Modal
      open
      onClose={onClose}
      icon={PackagePlus}
      title="Restock Product"
      subtitle={product.name}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="restock-form" className="btn-primary">Add Stock</button>
        </>
      }
    >
      <form id="restock-form" onSubmit={handleSubmit} noValidate>
        <div className="mb-4 flex items-center justify-between rounded-xl bg-cream-100 px-4 py-3 text-sm">
          <div>
            <p className="text-ink-soft">Current stock</p>
            <p className="text-xl font-bold tabular-nums">{product.stock}</p>
          </div>
          <div className="text-right">
            <p className="text-ink-soft">Reorder level</p>
            <p className="font-semibold tabular-nums">{product.reorderLevel}</p>
          </div>
          <StockBadge product={product} />
        </div>
        <label className="label" htmlFor="restock-qty">Quantity to add</label>
        <input
          id="restock-qty"
          autoFocus
          inputMode="numeric"
          className={`input text-lg ${error ? 'input-error' : ''}`}
          placeholder="e.g. 24"
          value={qty}
          onChange={(e) => {
            setQty(e.target.value);
            setError('');
          }}
        />
        {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
        <div className="mt-3 flex gap-2">
          {quickAmounts.map((n) => (
            <button key={n} type="button" className="btn-secondary flex-1 px-2 py-1.5" onClick={() => { setQty(String(n)); setError(''); }}>
              +{n}
            </button>
          ))}
        </div>
      </form>
    </Modal>
  );
}
