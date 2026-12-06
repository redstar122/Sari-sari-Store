import { Minus, Plus, ShoppingCart, Trash2, Undo2, Eraser } from 'lucide-react';
import EmptyState from './EmptyState.jsx';
import DsaTag from './DsaTag.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';
import { describeCartAction } from '../utils/cartActions.js';

/** Shopping cart table with +/- controls, remove (void), clear and Undo. */
export default function Cart() {
  const { cart, cartStack, changeCartQty, removeFromCart, clearCart, undoLastAction, peekProduct } = useStore();
  const lastAction = cartStack.peek();

  return (
    <div className="card flex min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-stone-200 px-4 py-3">
        <ShoppingCart size={18} className="text-emerald-700" />
        <h2 className="font-bold">Cart</h2>
        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-ink-soft">
          {cart.length} line{cart.length === 1 ? '' : 's'}
        </span>
        <div className="ml-auto flex gap-1.5">
          <button type="button" onClick={clearCart} className="btn-ghost px-2.5 py-1.5 text-xs" title="Clear (void) the whole cart">
            <Eraser size={15} /> Clear
          </button>
          <button type="button" onClick={undoLastAction} className="btn-accent px-3 py-1.5 text-xs" title="Undo last cart action (Ctrl+Z)">
            <Undo2 size={15} /> Undo
            <span className="rounded bg-emerald-950/10 px-1 tabular-nums">{cartStack.size()}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-stone-100 bg-cream-50 px-4 py-2 text-xs text-ink-soft">
        <DsaTag tone="yellow">Stack.peek()</DsaTag>
        <span className="truncate">{lastAction ? `Next undo → ${describeCartAction(lastAction)}` : 'Nothing to undo yet'}</span>
      </div>

      <div className="min-h-[220px] flex-1 overflow-y-auto">
        {cart.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="Cart is empty" message="Scan a barcode or pick a product to start a sale." />
        ) : (
          <table className="w-full text-sm">
            <thead className="table-head sticky top-0">
              <tr>
                <th className="px-4 py-2">Item</th>
                <th className="px-2 py-2 text-center">Qty</th>
                <th className="px-4 py-2 text-right">Subtotal</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {cart.map((item) => {
                const product = peekProduct(item.barcode);
                const atMax = product ? item.qty >= product.stock : true;
                return (
                  <tr key={item.barcode} className="animate-pop-in">
                    <td className="px-4 py-2.5">
                      <p className="font-medium leading-tight">{item.name}</p>
                      <p className="text-xs text-ink-soft">{formatCurrency(item.price)} each</p>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="mx-auto flex w-fit items-center rounded-lg border border-stone-200">
                        <button type="button" onClick={() => changeCartQty(item.barcode, -1)} className="p-1.5 text-ink-soft hover:text-ink" aria-label={`Decrease ${item.name}`}>
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center font-semibold tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => changeCartQty(item.barcode, 1)}
                          className={`p-1.5 ${atMax ? 'text-stone-300' : 'text-ink-soft hover:text-ink'}`}
                          aria-label={`Increase ${item.name}`}
                          title={atMax ? 'No more stock available' : 'Add one'}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatCurrency(item.price * item.qty)}</td>
                    <td className="pr-3">
                      <button type="button" onClick={() => removeFromCart(item.barcode)} className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${item.name}`} title="Void item">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
