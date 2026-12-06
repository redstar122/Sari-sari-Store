import { useState } from 'react';
import { PackagePlus, Pencil } from 'lucide-react';
import Modal from './Modal.jsx';
import { CATEGORIES } from '../utils/sampleData.js';
import { useStore } from '../context/StoreContext.jsx';

const EMPTY_FORM = { name: '', barcode: '', category: 'Food', price: '', stock: '', reorderLevel: '' };

/**
 * Add / Edit product form.
 * Validation messages come from validateProductForm() and the HashTable
 * duplicate-barcode check inside the store.
 * The parent gives this component a new `key` each time it opens,
 * so the form always starts fresh.
 */
export default function ProductFormModal({ open, product, onClose }) {
  const { addProduct, editProduct } = useStore();
  const isEdit = Boolean(product);

  const [form, setForm] = useState(() =>
    product
      ? { ...product, price: String(product.price), stock: String(product.stock), reorderLevel: String(product.reorderLevel) }
      : EMPTY_FORM,
  );
  const [errors, setErrors] = useState({});

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const result = isEdit ? editProduct(product.barcode, form) : addProduct(form);
    if (result.ok) {
      onClose();
    } else {
      setErrors(result.errors);
    }
  }

  const field = (name, label, props = {}) => (
    <div>
      <label className="label" htmlFor={`pf-${name}`}>{label}</label>
      <input
        id={`pf-${name}`}
        className={`input ${errors[name] ? 'input-error' : ''}`}
        value={form[name]}
        onChange={(e) => updateField(name, e.target.value)}
        {...props}
      />
      {errors[name] && <p className="mt-1 text-xs font-medium text-red-600">{errors[name]}</p>}
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={isEdit ? Pencil : PackagePlus}
      title={isEdit ? 'Edit Product' : 'Add New Product'}
      subtitle={isEdit ? 'Changes update the HashTable and MinHeap instantly.' : 'The barcode becomes the HashTable key.'}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="product-form" className="btn-primary">{isEdit ? 'Save Changes' : 'Add Product'}</button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">{field('name', 'Product name', { placeholder: 'e.g. Lucky Me! Pancit Canton 80g', autoFocus: true })}</div>
        {field('barcode', 'Barcode', { placeholder: 'e.g. 4800016644283', inputMode: 'numeric' })}
        <div>
          <label className="label" htmlFor="pf-category">Category</label>
          <select id="pf-category" className={`input ${errors.category ? 'input-error' : ''}`} value={form.category} onChange={(e) => updateField('category', e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {errors.category && <p className="mt-1 text-xs font-medium text-red-600">{errors.category}</p>}
        </div>
        {field('price', 'Selling price (₱)', { placeholder: '0.00', inputMode: 'decimal' })}
        {field('stock', 'Stock quantity', { placeholder: '0', inputMode: 'numeric' })}
        {field('reorderLevel', 'Reorder level', { placeholder: 'Alert when stock reaches…', inputMode: 'numeric' })}
        <p className="self-end text-xs text-ink-soft sm:pb-3">
          A product is <b>Low Stock</b> when its stock is at or below the reorder level.
        </p>
      </form>
    </Modal>
  );
}
