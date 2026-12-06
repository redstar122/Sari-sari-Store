import { CircleCheck, Receipt } from 'lucide-react';
import Modal from './Modal.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';
import { formatDateTime } from '../utils/dateUtils.js';

/**
 * Shows a completed transaction as a receipt.
 * Used after checkout (success = true) and in Sales History ("View").
 */
export default function ReceiptModal({ sale, storeName, success = false, onClose, onNewSale }) {
  if (!sale) return null;

  return (
    <Modal
      open
      onClose={onClose}
      icon={success ? CircleCheck : Receipt}
      title={success ? 'Payment Successful!' : 'Transaction Details'}
      subtitle={sale.id}
      footer={
        success ? (
          <button type="button" className="btn-primary w-full sm:w-auto" onClick={onNewSale ?? onClose} autoFocus>
            Start New Sale
          </button>
        ) : (
          <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
        )
      }
    >
      {success && (
        <div className="mb-4 rounded-2xl bg-emerald-700 px-5 py-4 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">Change</p>
          <p className="text-4xl font-extrabold tabular-nums">{formatCurrency(sale.change)}</p>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-dashed border-stone-300 bg-cream-50">
        <div className="awning-sm" />
        <div className="px-4 py-3 text-center">
          <p className="font-bold">{storeName}</p>
          <p className="text-xs text-ink-soft">{formatDateTime(sale.date)}</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-dashed border-stone-300 text-xs text-ink-soft">
              <th className="px-4 py-2 text-left font-semibold">Item</th>
              <th className="px-2 py-2 text-right font-semibold">Qty</th>
              <th className="px-4 py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {sale.items.map((item) => (
              <tr key={item.barcode}>
                <td className="px-4 py-1.5">
                  <p className="font-medium leading-tight">{item.name}</p>
                  <p className="text-xs text-ink-soft">{formatCurrency(item.price)} each</p>
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">{item.qty}</td>
                <td className="px-4 py-1.5 text-right tabular-nums">{formatCurrency(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="space-y-1 border-t border-dashed border-stone-300 px-4 py-3 text-sm">
          <Row label={`Items (${sale.itemCount} pcs)`} value={formatCurrency(sale.total)} />
          <Row label="TOTAL" value={formatCurrency(sale.total)} bold />
          <Row label="Cash received" value={formatCurrency(sale.cash)} />
          <Row label="Change" value={formatCurrency(sale.change)} bold />
        </div>
        <p className="border-t border-dashed border-stone-300 py-2 text-center text-xs text-ink-soft">Salamat po! Balik po kayo.</p>
      </div>
    </Modal>
  );
}

function Row({ label, value, bold }) {
  return (
    <div className={`flex justify-between ${bold ? 'text-base font-bold' : 'text-ink-soft'}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
