import React, { useEffect, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { formatINR } from '../utils/format';

export default function SalesReturnModal({ invoice, onSubmitReturn, onClose }) {
  const [returnQtys, setReturnQtys] = useState({});
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [refundMode, setRefundMode] = useState('Adjust in Khata');
  const [reason, setReason] = useState('Defective / Extra Material Returned');

  useEffect(() => {
    if (invoice) {
      const init = {};
      invoice.items.forEach((it, idx) => { init[idx] = 0; });
      setReturnQtys(init);
      setRefundMode(invoice.customerId ? 'Adjust in Khata' : 'Cash Refund');
    }
  }, [invoice]);

  if (!invoice) return null;

  const returnedItems = invoice.items
    .map((it, idx) => {
      const q = Math.min(Number(it.qty || 0), Math.max(0, Number(returnQtys[idx] || 0)));
      return { ...it, returnQty: q, returnTotal: q * Number(it.rate || 0) };
    })
    .filter((it) => it.returnQty > 0);

  const subReturn = returnedItems.reduce((s, it) => s + it.returnTotal, 0);
  const gstReturn = invoice.gstEnabled ? Math.round((subReturn * Number(invoice.gstRate || 0)) / 100) : 0;
  const totalCredit = subReturn + gstReturn;

  const handleConfirm = (e) => {
    e.preventDefault();
    if (returnedItems.length === 0) return;
    onSubmitReturn({
      invoiceId: invoice.id,
      date,
      customerId: invoice.customerId || null,
      customerName: invoice.customerName,
      refundMode,
      reason,
      items: returnedItems,
      subtotal: subReturn,
      gstAmount: gstReturn,
      totalCredit,
    });
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
      <form onSubmit={handleConfirm} className="bg-white shadow-sm border border-amber-400 rounded-2xl p-6 w-full max-w-lg space-y-4 shadow-2xl">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-base font-extrabold text-amber-700 flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Sales Return / Credit Note</h3>
            <p className="text-[11px] text-stone-500">Bill: {invoice.id} • Party: {invoice.customerName}</p>
          </div>
          <button type="button" onClick={onClose}><X className="w-5 h-5 text-stone-500" /></button>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto">
          {invoice.items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-12 items-center gap-2 bg-[#FFFDF5] border border-amber-200 rounded-xl p-2.5 text-xs">
              <div className="col-span-6">
                <p className="font-bold text-stone-900 truncate">{it.name}</p>
                <p className="text-[10px] text-stone-500">Sold: {it.qty} {it.unit} × {formatINR(it.rate)}</p>
              </div>
              <div className="col-span-3">
                <label className="text-[9px] text-stone-500 block">Return Qty</label>
                <input
                  type="number"
                  min="0"
                  max={it.qty}
                  value={returnQtys[idx] ?? 0}
                  onChange={(e) => setReturnQtys((p) => ({ ...p, [idx]: e.target.value }))}
                  className="w-full bg-white shadow-sm border border-amber-300 focus:border-amber-400 rounded-lg px-2 py-1 text-center text-stone-900 font-bold outline-none"
                />
              </div>
              <p className="col-span-3 text-right font-extrabold text-amber-700">
                {formatINR(Math.min(Number(it.qty || 0), Math.max(0, Number(returnQtys[idx] || 0))) * Number(it.rate || 0))}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-stone-500 block mb-1">Return Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" />
          </div>
          <div>
            <label className="text-[10px] text-stone-500 block mb-1">Adjustment / Refund Mode</label>
            <select value={refundMode} onChange={(e) => setRefundMode(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900">
              {invoice.customerId && <option>Adjust in Khata</option>}
              <option>Cash Refund</option>
              <option>UPI Refund</option>
              <option>Bank Refund</option>
            </select>
          </div>
        </div>

        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Return Reason..." className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />

        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex justify-between items-center text-xs">
          <div>
            <p className="text-stone-700">Credit Note Total {invoice.gstEnabled ? `(incl. ${invoice.gstRate}% GST)` : ''}</p>
            <p className="text-[10px] text-emerald-700">Stock automatically wapas Inventory me jud jayega!</p>
          </div>
          <p className="text-xl font-black text-amber-700">{formatINR(totalCredit)}</p>
        </div>

        <button type="submit" disabled={returnedItems.length === 0} className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-black font-extrabold text-xs">
          Save Sales Return &amp; Update Stock/Khata
        </button>
      </form>
    </div>
  );
}
