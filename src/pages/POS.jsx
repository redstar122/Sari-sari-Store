import { useEffect, useRef, useState } from 'react';
import {
  ScanBarcode,
  Search,
  Minus,
  Plus,
  ShoppingBasket,
  Banknote,
  CircleCheck,
  PackageSearch,
  Activity,
} from 'lucide-react';
import Cart from '../components/Cart.jsx';
import StockBadge from '../components/StockBadge.jsx';
import ReceiptModal from '../components/ReceiptModal.jsx';
import DsaTag from '../components/DsaTag.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatCurrency, roundMoney } from '../utils/formatCurrency.js';
import { computeCartTotal, countCartUnits } from '../utils/cartActions.js';
import { formatTime } from '../utils/dateUtils.js';

const QUICK_CASH = [20, 50, 100, 200, 500, 1000];

/**
 * POS / CASHIER SCREEN
 *  Barcode → HashTable.get()  |  Add to cart → Stack.push()
 *  Undo → Stack.pop()         |  Checkout → HashTable.update() + MinHeap.updateKey()
 */
export default function POS() {
  const {
    products,
    cart,
    settings,
    dsaLog,
    lookupBarcode,
    peekProduct,
    addToCart,
    undoLastAction,
    checkout,
  } = useStore();

  const [barcodeInput, setBarcodeInput] = useState('');
  const [nameQuery, setNameQuery] = useState('');
  const [selectedBarcode, setSelectedBarcode] = useState(null);
  const [qtyInput, setQtyInput] = useState('1');
  const [cashInput, setCashInput] = useState('');
  const [completedSale, setCompletedSale] = useState(null);

  const barcodeRef = useRef(null);
  const qtyRef = useRef(null);

  // Always read the LATEST product data from the HashTable (stock may have changed).
  const selected = selectedBarcode ? peekProduct(selectedBarcode) : null;
  const inCartQty = selected ? cart.find((i) => i.barcode === selected.barcode)?.qty ?? 0 : 0;
  const available = selected ? selected.stock - inCartQty : 0;

  const total = computeCartTotal(cart);
  const units = countCartUnits(cart);
  const cashValue = Number(cashInput);
  const cashIsNumber = cashInput.trim() !== '' && Number.isFinite(cashValue);
  const change = cashIsNumber ? roundMoney(cashValue - total) : null;

  // Name search is a simple linear filter (text search can't use a hash key).
  const nameMatches =
    nameQuery.trim().length >= 2
      ? products.filter((p) => p.name.toLowerCase().includes(nameQuery.trim().toLowerCase())).slice(0, 6)
      : [];

  // Keyboard shortcuts: Ctrl/Cmd+Z = Undo (when not typing), F2 = focus barcode box.
  useEffect(() => {
    function handleKey(event) {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !typing) {
        event.preventDefault();
        undoLastAction();
      }
      if (event.key === 'F2') {
        event.preventDefault();
        barcodeRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  /** Looks up a barcode through the HashTable and selects the product. */
  function selectByBarcode(code) {
    const product = lookupBarcode(code);
    if (product) {
      setSelectedBarcode(product.barcode);
      setQtyInput('1');
      setNameQuery('');
      // Move focus to the quantity box so the cashier can press Enter to add.
      setTimeout(() => qtyRef.current?.select(), 0);
    }
  }

  function handleBarcodeSubmit(event) {
    event.preventDefault();
    selectByBarcode(barcodeInput);
  }

  function handleAddToCart(event) {
    event?.preventDefault();
    if (!selected) return;
    const added = addToCart(selected.barcode, qtyInput);
    if (added) {
      setQtyInput('1');
      setBarcodeInput('');
      barcodeRef.current?.focus();
    }
  }

  function stepQty(delta) {
    const current = parseInt(qtyInput, 10);
    const next = Number.isFinite(current) ? current + delta : 1;
    setQtyInput(String(Math.max(1, next)));
  }

  function handleCheckout() {
    const sale = checkout(cashInput);
    if (sale) {
      setCompletedSale(sale);
      setCashInput('');
    }
  }

  function startNewSale() {
    setCompletedSale(null);
    setSelectedBarcode(null);
    setBarcodeInput('');
    setTimeout(() => barcodeRef.current?.focus(), 0);
  }

  const recentOps = dsaLog.slice(0, 5);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* ================= LEFT: scan + product ================= */}
      <div className="space-y-5 xl:col-span-7">
        {/* Scanner */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between bg-emerald-800 px-5 py-3 text-white">
            <div className="flex items-center gap-2">
              <ScanBarcode size={20} className="text-mango-300" />
              <h2 className="font-bold">Scan Product</h2>
            </div>
            <span className="hidden sm:block">
              <DsaTag tone="dark">HashTable.get(barcode) · O(1)</DsaTag>
            </span>
          </div>
          <div className="space-y-3 p-5">
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <ScanBarcode size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  ref={barcodeRef}
                  autoFocus
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scan or type barcode, then press Enter"
                  inputMode="numeric"
                  aria-label="Barcode"
                  className="input h-12 pl-11 font-mono text-base tracking-wider"
                />
              </div>
              <button type="submit" className="btn-primary h-12 px-5">Find</button>
            </form>

            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder="…or search by product name (e.g. kopiko)"
                aria-label="Search product by name"
                className="input pl-10"
              />
              {nameMatches.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lift">
                  {nameMatches.map((p) => (
                    <li key={p.barcode}>
                      <button type="button" onClick={() => selectByBarcode(p.barcode)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-cream-50">
                        <span className="font-medium">{p.name}</span>
                        <span className="shrink-0 font-mono text-xs text-ink-soft">{p.barcode}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {nameQuery.trim().length >= 2 && nameMatches.length === 0 && (
                <p className="mt-1 text-xs text-ink-soft">No product name matches “{nameQuery}”.</p>
              )}
            </div>
          </div>
        </section>

        {/* Selected product */}
        <section className="card p-5">
          {!selected ? (
            <div className="flex items-center gap-4 text-ink-soft">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-cream-100 text-mango-600">
                <PackageSearch size={28} />
              </div>
              <div>
                <p className="font-semibold text-ink">No product selected</p>
                <p className="text-sm">Scan a barcode, search by name, or tap a Quick Pick below.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAddToCart} className="grid gap-5 md:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-ink-soft">{selected.category}</span>
                  <StockBadge product={selected} />
                </div>
                <h3 className="text-xl font-bold leading-tight">{selected.name}</h3>
                <p className="mt-1 font-mono text-xs text-ink-soft">{selected.barcode}</p>
                <div className="mt-4 flex flex-wrap gap-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Price</p>
                    <p className="text-3xl font-extrabold tabular-nums text-emerald-700">{formatCurrency(selected.price)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Available</p>
                    <p className={`text-3xl font-extrabold tabular-nums ${available <= 0 ? 'text-red-600' : 'text-ink'}`}>{available}</p>
                    <p className="text-xs text-ink-soft">
                      {selected.stock} in stock{inCartQty > 0 ? ` · ${inCartQty} in cart` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-end gap-3 md:w-56">
                <div>
                  <label className="label" htmlFor="pos-qty">Quantity</label>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => stepQty(-1)} className="btn-secondary h-11 w-11 p-0" aria-label="Decrease quantity">
                      <Minus size={16} />
                    </button>
                    <input
                      id="pos-qty"
                      ref={qtyRef}
                      value={qtyInput}
                      onChange={(e) => setQtyInput(e.target.value)}
                      className="input h-11 text-center text-lg font-bold tabular-nums"
                      inputMode="numeric"
                    />
                    <button type="button" onClick={() => stepQty(1)} className="btn-secondary h-11 w-11 p-0" aria-label="Increase quantity">
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
                <button type="submit" className="btn-primary h-12 text-base">
                  <ShoppingBasket size={18} /> Add to Cart
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Quick picks */}
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Quick Pick</h2>
            <p className="text-xs text-ink-soft">Tap a product to look up its barcode</p>
          </div>
          <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
            {products.map((p) => (
              <button
                key={p.barcode}
                type="button"
                onClick={() => selectByBarcode(p.barcode)}
                disabled={p.stock === 0}
                className={`rounded-xl border px-3 py-2.5 text-left transition hover:border-emerald-500 hover:bg-emerald-50/50 disabled:cursor-not-allowed disabled:opacity-45 ${
                  selectedBarcode === p.barcode ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20' : 'border-stone-200'
                }`}
              >
                <p className="line-clamp-2 text-xs font-semibold leading-snug">{p.name}</p>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-700">{formatCurrency(p.price)}</span>
                  <span className={p.stock === 0 ? 'font-semibold text-red-600' : p.stock <= p.reorderLevel ? 'font-semibold text-mango-600' : 'text-ink-soft'}>
                    {p.stock === 0 ? 'Out' : `${p.stock} left`}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* ================= RIGHT: cart + payment ================= */}
      <div className="space-y-5 xl:col-span-5">
        <Cart />

        <section className="card p-5">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-ink-soft">
              <span>Subtotal ({units} item{units === 1 ? '' : 's'})</span>
              <span className="tabular-nums">{formatCurrency(total)}</span>
            </div>
            <div className="flex items-end justify-between border-t border-dashed border-stone-300 pt-3">
              <span className="text-base font-bold">TOTAL</span>
              <span className="text-3xl font-extrabold tabular-nums text-emerald-700">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="mt-4">
            <label className="label" htmlFor="cash">Cash received</label>
            <div className="relative">
              <Banknote size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                id="cash"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCheckout()}
                placeholder="0.00"
                inputMode="decimal"
                className="input h-12 pl-11 text-lg font-bold tabular-nums"
              />
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              <button type="button" className="btn-secondary px-1 py-1.5 text-xs" onClick={() => setCashInput(total.toFixed(2))} disabled={total === 0}>
                Exact
              </button>
              {QUICK_CASH.map((amount) => (
                <button key={amount} type="button" className="btn-secondary px-1 py-1.5 text-xs tabular-nums" onClick={() => setCashInput(String(amount))}>
                  ₱{amount}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`mt-4 flex items-center justify-between rounded-xl px-4 py-3 ${
              change === null ? 'bg-stone-100 text-ink-soft' : change < 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'
            }`}
          >
            <span className="text-sm font-semibold">{change !== null && change < 0 ? 'Kulang (short by)' : 'Change (Sukli)'}</span>
            <span className="text-2xl font-extrabold tabular-nums">
              {change === null ? '—' : formatCurrency(Math.abs(change))}
            </span>
          </div>

          <button type="button" onClick={handleCheckout} className="btn-primary mt-4 h-14 w-full text-lg">
            <CircleCheck size={20} /> Checkout {total > 0 && <span className="tabular-nums">· {formatCurrency(total)}</span>}
          </button>
        </section>

        {/* Behind the scenes — shows the DSA calls as they happen */}
        <section className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Activity size={16} className="text-emerald-700" />
            <h2 className="text-sm font-bold">Behind the Scenes</h2>
            <span className="text-xs text-ink-soft">latest data-structure operations</span>
          </div>
          {recentOps.length === 0 ? (
            <p className="text-xs text-ink-soft">Scan a barcode to see the HashTable, Stack and MinHeap at work.</p>
          ) : (
            <ul className="space-y-1.5">
              {recentOps.map((op) => (
                <li key={op.id} className="flex items-start gap-2 text-xs">
                  <span className="w-14 shrink-0 tabular-nums text-stone-400">{formatTime(op.time)}</span>
                  <span className={`w-16 shrink-0 font-semibold ${op.structure === 'Stack' ? 'text-mango-600' : op.structure === 'MinHeap' ? 'text-red-600' : 'text-emerald-700'}`}>
                    {op.structure}
                  </span>
                  <span className="min-w-0 break-all">
                    <code className="font-mono text-ink">{op.operation}</code>
                    <span className="text-ink-soft"> → {op.result}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {completedSale && (
        <ReceiptModal sale={completedSale} storeName={settings.storeName} success onClose={startNewSale} onNewSale={startNewSale} />
      )}
    </div>
  );
}
