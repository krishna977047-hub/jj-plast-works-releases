import React, { useMemo, useState } from 'react';
import {
  Wallet, ArrowDownLeft, ArrowUpRight, Printer, Calendar, CreditCard, BookOpen, Landmark,
  X, Clock, User, Tag, Eye, Pencil, Trash2, Check, FileText, Info, Plus,
} from 'lucide-react';
import { formatINR } from '../utils/format';

export default function DayBook({
  shopProfile, invoices, customers, expenses, suppliers, salesReturns, directCashIns = [],
  onViewBill, onEditBill, onSaveExpense, onDeleteExpense, onRecordJama, onAddDirectCashIn, onDeleteDirectCashIn, onGoToTab,
}) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expForm, setExpForm] = useState({ title: '', amount: '', category: 'Staff / Misc', mode: 'Cash', date: new Date().toISOString().slice(0, 10) });
  const [showAddJama, setShowAddJama] = useState(false);
  const [jamaForm, setJamaForm] = useState({ partyId: 'DIRECT', partyName: '', amount: '', mode: 'Cash', note: '', date: new Date().toISOString().slice(0, 10) });

  const entries = useMemo(() => {
    const list = [];

    // 1. Sales Invoices for the date
    invoices
      .filter((inv) => inv.date === selectedDate)
      .forEach((inv) => {
        const timeStr = inv.createdTime || '—';
        if (inv.paymentMode === 'Partial') {
          const paid = Number(inv.paidAmount || 0);
          const due = Math.max(0, Number(inv.grandTotal || 0) - paid);
          if (paid > 0) {
            list.push({
              id: `${inv.id}-P`,
              source: 'POS Billing (Part Payment)',
              sourceType: 'invoice',
              type: 'IN',
              mode: inv.paidMode || 'Cash',
              partyName: inv.customerName || 'Walk-in Customer',
              partyPhone: inv.customerPhone || '',
              date: inv.date,
              time: timeStr,
              refId: inv.id,
              label: `Bill ${inv.id} (Part Paid) — ${inv.customerName}`,
              note: `Total Bill: ${formatINR(inv.grandTotal)} • Paid: ${formatINR(paid)} • Baaki Udhaar: ${formatINR(due)}`,
              amount: paid,
              raw: inv,
            });
          }
          if (due > 0) {
            list.push({
              id: `${inv.id}-U`,
              source: 'POS Billing (Balance Udhaar)',
              sourceType: 'invoice',
              type: 'UDHAAR',
              mode: 'Udhaar',
              partyName: inv.customerName || 'Walk-in Customer',
              partyPhone: inv.customerPhone || '',
              date: inv.date,
              time: timeStr,
              refId: inv.id,
              label: `Bill ${inv.id} (Balance Udhaar) — ${inv.customerName}`,
              note: `Total Bill: ${formatINR(inv.grandTotal)} • Paid: ${formatINR(paid)} • Udhaar: ${formatINR(due)}`,
              amount: due,
              raw: inv,
            });
          }
        } else if (inv.paymentMode === 'Udhaar') {
          list.push({
            id: inv.id,
            source: 'POS Billing (Credit / Udhaar)',
            sourceType: 'invoice',
            type: 'UDHAAR',
            mode: 'Udhaar',
            partyName: inv.customerName || 'Walk-in Customer',
            partyPhone: inv.customerPhone || '',
            date: inv.date,
            time: timeStr,
            refId: inv.id,
            label: `Credit Bill ${inv.id} — ${inv.customerName}`,
            note: `${(inv.items || []).length} items • Added to Party Khata`,
            amount: Number(inv.grandTotal || 0),
            raw: inv,
          });
        } else {
          list.push({
            id: inv.id,
            source: 'POS Billing (Direct Sale)',
            sourceType: 'invoice',
            type: 'IN',
            mode: inv.paymentMode || 'Cash',
            partyName: inv.customerName || 'Walk-in Customer',
            partyPhone: inv.customerPhone || '',
            date: inv.date,
            time: timeStr,
            refId: inv.id,
            label: `Bill ${inv.id} — ${inv.customerName}`,
            note: `${(inv.items || []).length} items • Full Paid via ${inv.paymentMode || 'Cash'}`,
            amount: Number(inv.grandTotal || 0),
            raw: inv,
          });
        }
      });

    // 2. Customer Khata Jama received on this date (exclude Credit Notes)
    customers.forEach((c) => {
      (c.ledger || [])
        .filter((l) => l.date === selectedDate && Number(l.jama || 0) > 0 && !String(l.id || '').startsWith('CN/'))
        .forEach((l, idx) => {
          const mode = l.mode || (String(l.particular || '').includes('UPI') ? 'UPI' : String(l.particular || '').includes('Bank') ? 'Bank' : 'Cash');
          const actualCash = l.cashReceived !== undefined ? Number(l.cashReceived) : Number(l.jama || 0);
          if (actualCash > 0) {
            list.push({
              id: `${c.id}-${idx}`,
              source: 'Khata Book (Udhaar Vasooli / Jama)',
              sourceType: 'khata',
              type: 'IN',
              mode,
              partyName: c.name,
              partyPhone: c.phone || c.whatsapp || '',
              date: l.date,
              time: l.createdTime || '—',
              refId: l.id || 'KHATA-JAMA',
              label: `Khata Jama (${c.name}) — ${l.particular}`,
              note: l.particular,
              amount: actualCash,
              raw: { customer: c, row: l },
            });
          }
        });
    });

    // 3. Shop Expenses / Direct Purchases on this date
    expenses
      .filter((ex) => ex.date === selectedDate && ex.mode !== 'Udhaar')
      .forEach((ex) => {
        const normMode = ex.mode === 'Bank Transfer' ? 'Bank' : (ex.mode || 'Cash');
        list.push({
          id: ex.id,
          source: `Daily Expense (${ex.category || 'Shop Expense'})`,
          sourceType: 'expense',
          type: 'OUT',
          mode: normMode,
          partyName: ex.category || 'Shop Expense',
          partyPhone: '',
          date: ex.date,
          time: ex.createdTime || '—',
          refId: ex.id,
          label: `${ex.category}: ${ex.title}`,
          note: ex.title,
          amount: Number(ex.amount || 0),
          raw: ex,
        });
      });

    // 4. Supplier Khata Payments made on this date
    (suppliers || []).forEach((sup) => {
      (sup.ledger || [])
        .filter((l) => l.date === selectedDate && Number(l.paid || 0) > 0)
        .forEach((l, idx) => {
          const normMode = l.mode === 'Bank Transfer' ? 'Bank' : (l.mode || 'Cash');
          list.push({
            id: `${sup.id}-${idx}`,
            source: 'Supplier Khata (Payment Given)',
            sourceType: 'supplier',
            type: 'OUT',
            mode: normMode,
            partyName: sup.name,
            partyPhone: sup.phone || '',
            date: l.date,
            time: l.createdTime || '—',
            refId: l.id || 'SUP-PAY',
            label: `Supplier Paid (${sup.name}) — ${l.particular}`,
            note: l.particular,
            amount: Number(l.paid || 0),
            raw: { supplier: sup, row: l },
          });
        });
    });

    // 5. Cash / UPI Sales Return Refunds on this date
    (salesReturns || [])
      .filter((sr) => sr.date === selectedDate && sr.refundMode !== 'Adjust in Khata')
      .forEach((sr) => {
        const m = sr.refundMode.includes('UPI') ? 'UPI' : sr.refundMode.includes('Bank') ? 'Bank' : 'Cash';
        list.push({
          id: sr.id,
          source: 'Sales Return / Refund',
          sourceType: 'return',
          type: 'OUT',
          mode: m,
          partyName: sr.customerName || 'Customer',
          partyPhone: '',
          date: sr.date,
          time: sr.createdTime || '—',
          refId: sr.id,
          label: `Sales Return Refund (${sr.id}) — ${sr.customerName}`,
          note: sr.reason || `Return against ${sr.invoiceId}`,
          amount: Number(sr.totalCredit || 0),
          raw: sr,
        });
      });

    // 6. Direct Cash / UPI Jama (Opening Galla / Misc Cash In)
    (directCashIns || [])
      .filter((dc) => dc.date === selectedDate)
      .forEach((dc) => {
        list.push({
          id: dc.id,
          source: 'Direct Cash / Galla Jama',
          sourceType: 'direct_in',
          type: 'IN',
          mode: dc.mode || 'Cash',
          partyName: dc.partyName || 'Direct / Opening Cash',
          partyPhone: '',
          date: dc.date,
          time: dc.createdTime || '—',
          refId: dc.id,
          label: `Direct Jama (${dc.partyName || 'Galla'}): ${dc.note || 'Cash Received'}`,
          note: dc.note || 'Direct Cash / UPI Jama',
          amount: Number(dc.amount || 0),
          raw: dc,
        });
      });

    return list;
  }, [selectedDate, invoices, customers, expenses, suppliers, salesReturns, directCashIns]);

  const sumBy = (type, mode) => entries.filter((e) => e.type === type && e.mode === mode).reduce((s, e) => s + e.amount, 0);

  const cashIn = sumBy('IN', 'Cash');
  const cashOut = sumBy('OUT', 'Cash');
  const gallaNetCash = cashIn - cashOut;

  const upiIn = sumBy('IN', 'UPI');
  const upiOut = sumBy('OUT', 'UPI');
  const upiNet = upiIn - upiOut;

  const bankIn = sumBy('IN', 'Bank');
  const bankOut = sumBy('OUT', 'Bank');
  const udhaarToday = entries.filter((e) => e.type === 'UDHAAR').reduce((s, e) => s + e.amount, 0);

  const handleQuickExpenseSubmit = (e) => {
    e.preventDefault();
    if (!expForm.title.trim() || !expForm.amount) return;
    onSaveExpense?.({
      id: `EXP-${Date.now().toString().slice(-4)}`,
      date: expForm.date || selectedDate,
      title: expForm.title.trim(),
      category: expForm.category,
      amount: Number(expForm.amount),
      mode: expForm.mode,
    }, false);
    setExpForm({ title: '', amount: '', category: 'Staff / Misc', mode: 'Cash', date: selectedDate });
    setShowAddExpense(false);
  };

  const handleQuickJamaSubmit = (e) => {
    e.preventDefault();
    const amt = Number(jamaForm.amount || 0);
    if (amt <= 0) return;
    const d = jamaForm.date || selectedDate;
    if (jamaForm.partyId && jamaForm.partyId !== 'DIRECT') {
      onRecordJama?.(jamaForm.partyId, amt, jamaForm.mode, d, jamaForm.note.trim());
    } else {
      onAddDirectCashIn?.({
        id: `JIN-${Date.now().toString().slice(-4)}`,
        date: d,
        partyName: jamaForm.partyName.trim() || 'Direct / Opening Galla',
        amount: amt,
        mode: jamaForm.mode,
        note: jamaForm.note.trim() || 'Direct Cash/UPI Received',
      });
    }
    setJamaForm({ partyId: 'DIRECT', partyName: '', amount: '', mode: 'Cash', note: '', date: selectedDate });
    setShowAddJama(false);
  };

  const handleSaveExpenseEdit = (e) => {
    e.preventDefault();
    if (!editingExpense || !onSaveExpense) return;
    const updated = {
      ...editingExpense,
      title: editingExpense.title.trim(),
      amount: Number(editingExpense.amount || 0),
    };
    onSaveExpense(updated, true);
    setEditingExpense(null);
    setSelectedEntry(null);
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-amber-700" />
          <div>
            <p className="text-xs font-bold text-stone-900">Aaj Ka Hisaab — Cash Counter Closing</p>
            <p className="text-[11px] text-stone-500">Kisi bhi entry ya amount par click karein — poori detail (Party, Time, Mode, Edit) popup me khulegi</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-[#FFFDF5] border border-amber-400 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold" />
          <button onClick={() => setSelectedDate(new Date().toISOString().slice(0, 10))} className="px-3 py-2 rounded-xl bg-[#FAF3DC] hover:bg-amber-200/70 text-stone-800 text-xs font-bold">Today</button>
          <button
            onClick={() => { setJamaForm((f) => ({ ...f, date: selectedDate })); setShowAddJama(true); }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Jama (IN)
          </button>
          <button
            onClick={() => { setExpForm((f) => ({ ...f, date: selectedDate })); setShowAddExpense(true); }}
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Expense (OUT)
          </button>
          <button onClick={() => window.print()} className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5">
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      {/* Galla & Collection Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-amber-200/70 to-[#FFFDF5] border-2 border-amber-400/60 rounded-2xl p-5">
          <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5"><Wallet className="w-4 h-4" /> Galla (Net Cash in Hand)</p>
          <p className="text-3xl font-black text-amber-700 mt-2">{formatINR(gallaNetCash)}</p>
          <p className="text-[11px] text-stone-700 mt-2">In: {formatINR(cashIn)} • Out: {formatINR(cashOut)}</p>
        </div>

        <div className="bg-white shadow-sm border border-emerald-500/35 rounded-2xl p-5">
          <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5"><CreditCard className="w-4 h-4" /> Net UPI Collection</p>
          <p className="text-3xl font-black text-stone-900 mt-2">{formatINR(upiNet)}</p>
          <p className="text-[11px] text-stone-500 mt-2">In: {formatINR(upiIn)} • Out: {formatINR(upiOut)}</p>
        </div>

        <div className="bg-white shadow-sm border border-sky-500/30 rounded-2xl p-5">
          <p className="text-xs font-bold text-sky-700 flex items-center gap-1.5"><Landmark className="w-4 h-4" /> Net Bank Transfer</p>
          <p className="text-3xl font-black text-stone-900 mt-2">{formatINR(bankIn - bankOut)}</p>
          <p className="text-[11px] text-stone-500 mt-2">In: {formatINR(bankIn)} • Out: {formatINR(bankOut)}</p>
        </div>

        <div className="bg-white shadow-sm border border-amber-500/30 rounded-2xl p-5">
          <p className="text-xs font-bold text-amber-700 flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> Udhaar Given ({selectedDate})</p>
          <p className="text-3xl font-black text-amber-800 mt-2">{formatINR(udhaarToday)}</p>
          <p className="text-[11px] text-stone-500 mt-2">Added to Party Khata Book</p>
        </div>
      </div>

      {/* Itemized Day Book Ledger (Clickable Rows!) */}
      <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-extrabold text-stone-900">{shopProfile.name} — Day Book Log ({selectedDate})</h3>
            <p className="text-[10px] text-amber-700 font-semibold no-print">Tip: Kisi bhi row ya amount par click karke full details &amp; edit dekhein</p>
          </div>
          <span className="text-xs text-stone-500 font-bold">{entries.length} Entries</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-stone-500 border-b border-amber-200 bg-[#FFFDF5]">
              <th className="py-2.5 px-2">TYPE</th>
              <th className="py-2.5 px-2">TIME</th>
              <th className="py-2.5 px-2">PARTY / SOURCE</th>
              <th className="py-2.5 px-2">PARTICULAR / DESCRIPTION</th>
              <th className="py-2.5 px-2">MODE</th>
              <th className="py-2.5 px-2 text-right">IN (+)</th>
              <th className="py-2.5 px-2 text-right">OUT (-)</th>
              <th className="no-print py-2.5 px-2 text-right">DETAILS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {entries.length === 0 ? (
              <tr><td colSpan={8} className="py-10 text-center text-stone-500">Is date ({selectedDate}) par koi transaction entry nahi hai.</td></tr>
            ) : (
              entries.map((e, i) => (
                <tr
                  key={i}
                  onClick={() => { setSelectedEntry(e); setEditingExpense(null); }}
                  className="cursor-pointer hover:bg-amber-50/90 transition"
                >
                  <td className="py-3 px-2">
                    {e.type === 'IN' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]"><ArrowDownLeft className="w-3 h-3" /> JAMA / IN</span>
                    ) : e.type === 'OUT' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[10px]"><ArrowUpRight className="w-3 h-3" /> KHARCH / OUT</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-bold text-[10px]">UDHAAR</span>
                    )}
                  </td>
                  <td className="py-3 px-2 text-stone-500 font-mono text-[11px] whitespace-nowrap">{e.time}</td>
                  <td className="py-3 px-2">
                    <p className="font-bold text-stone-900">{e.partyName}</p>
                    <p className="text-[10px] text-stone-500">{e.source}</p>
                  </td>
                  <td className="py-3 px-2 font-medium text-stone-800">{e.label}</td>
                  <td className="py-3 px-2 text-stone-700 font-bold">{e.mode}</td>
                  <td className="py-3 px-2 text-right font-extrabold text-emerald-700 underline decoration-dotted">{e.type === 'IN' ? formatINR(e.amount) : '—'}</td>
                  <td className="py-3 px-2 text-right font-extrabold text-red-600 underline decoration-dotted">{e.type === 'OUT' ? formatINR(e.amount) : (e.type === 'UDHAAR' ? <span className="text-amber-800">{formatINR(e.amount)}</span> : '—')}</td>
                  <td className="no-print py-3 px-2 text-right">
                    <button
                      type="button"
                      onClick={(ev) => { ev.stopPropagation(); setSelectedEntry(e); setEditingExpense(null); }}
                      className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-400 text-amber-900 font-bold text-[10px] inline-flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Transaction Full Detail & Edit Popup Modal */}
      {selectedEntry && (
        <div className="no-print fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => { setSelectedEntry(null); setEditingExpense(null); }}>
          <div className="bg-white border-2 border-amber-400 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* Popup Header */}
            <div className="bg-[#FAF3DC] border-b border-amber-200 px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-700" />
                <div>
                  <h3 className="text-sm font-black text-stone-900">Transaction Full Details</h3>
                  <p className="text-[10px] text-stone-600 font-semibold">{selectedEntry.source} • Ref: {selectedEntry.refId}</p>
                </div>
              </div>
              <button onClick={() => { setSelectedEntry(null); setEditingExpense(null); }} className="p-1.5 rounded-lg bg-white border border-amber-200 text-stone-600 hover:bg-amber-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            {editingExpense ? (
              <form onSubmit={handleSaveExpenseEdit} className="p-5 space-y-3 text-xs">
                <h4 className="text-xs font-extrabold text-amber-800 uppercase">Edit Expense Entry</h4>
                <div>
                  <label className="text-[10px] text-stone-500 font-bold block mb-1">Description / Kis cheez ka kharch</label>
                  <input autoFocus required value={editingExpense.title} onChange={(e) => setEditingExpense({ ...editingExpense, title: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Amount (₹)</label>
                    <input required type="number" min="1" value={editingExpense.amount} onChange={(e) => setEditingExpense({ ...editingExpense, amount: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-sm text-red-600 font-black" />
                  </div>
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Date</label>
                    <input type="date" value={editingExpense.date} onChange={(e) => setEditingExpense({ ...editingExpense, date: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-bold" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Category</label>
                    <select value={editingExpense.category} onChange={(e) => setEditingExpense({ ...editingExpense, category: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900">
                      <option>Transport</option><option>Utility</option><option>Staff / Misc</option><option>Supplier Purchase</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Payment Mode</label>
                    <select value={editingExpense.mode} onChange={(e) => setEditingExpense({ ...editingExpense, mode: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-bold">
                      <option>Cash</option><option>UPI</option><option>Bank Transfer</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditingExpense(null)} className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 font-bold">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Save Changes</button>
                </div>
              </form>
            ) : (
              <div className="p-5 space-y-4">
                {/* Big Amount Banner */}
                <div className={`rounded-2xl p-4 border flex items-center justify-between ${
                  selectedEntry.type === 'IN'
                    ? 'bg-emerald-50 border-emerald-200'
                    : selectedEntry.type === 'OUT'
                      ? 'bg-red-50 border-red-200'
                      : 'bg-amber-50 border-amber-300'
                }`}>
                  <div>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                      selectedEntry.type === 'IN' ? 'bg-emerald-200 text-emerald-900' : selectedEntry.type === 'OUT' ? 'bg-red-200 text-red-900' : 'bg-amber-300 text-stone-950'
                    }`}>
                      {selectedEntry.type === 'IN' ? 'PAISA AAYA (JAMA / IN)' : selectedEntry.type === 'OUT' ? 'PAISA GAYA (KHARCH / OUT)' : 'UDHAAR BILL'}
                    </span>
                    <p className="text-xs font-bold text-stone-700 mt-1.5">Mode: <strong className="text-stone-950">{selectedEntry.mode}</strong></p>
                  </div>
                  <p className={`text-3xl font-black ${
                    selectedEntry.type === 'IN' ? 'text-emerald-700' : selectedEntry.type === 'OUT' ? 'text-red-600' : 'text-amber-800'
                  }`}>
                    {selectedEntry.type === 'OUT' ? '-' : '+'}{formatINR(selectedEntry.amount)}
                  </p>
                </div>

                {/* Key Info Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
                    <p className="text-[10px] text-stone-500 font-bold flex items-center gap-1"><User className="w-3 h-3 text-amber-700" /> {selectedEntry.type === 'OUT' ? 'Kise Diya / Category' : 'Kisne Diya (Party)'}</p>
                    <p className="font-extrabold text-stone-900 mt-1">{selectedEntry.partyName}</p>
                    {selectedEntry.partyPhone && <p className="text-[10px] text-stone-600 mt-0.5">Ph: {selectedEntry.partyPhone}</p>}
                  </div>
                  <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
                    <p className="text-[10px] text-stone-500 font-bold flex items-center gap-1"><Clock className="w-3 h-3 text-amber-700" /> Date &amp; Exact Time</p>
                    <p className="font-extrabold text-stone-900 mt-1">{selectedEntry.date}</p>
                    <p className="text-[11px] font-mono text-amber-800 font-bold mt-0.5">{selectedEntry.time !== '—' ? selectedEntry.time : 'Time not recorded (old entry)'}</p>
                  </div>
                  <div className="col-span-2 bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
                    <p className="text-[10px] text-stone-500 font-bold flex items-center gap-1"><Tag className="w-3 h-3 text-amber-700" /> Kahan Se Aaya / Particular</p>
                    <p className="font-bold text-stone-900 mt-1">{selectedEntry.label}</p>
                    {selectedEntry.note && selectedEntry.note !== selectedEntry.label && (
                      <p className="text-[11px] text-stone-600 mt-0.5">{selectedEntry.note}</p>
                    )}
                  </div>
                </div>

                {/* If Invoice, show item breakdown */}
                {selectedEntry.sourceType === 'invoice' && selectedEntry.raw?.items?.length > 0 && (
                  <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 space-y-1.5">
                    <p className="text-[10px] font-extrabold text-amber-900 uppercase flex items-center gap-1"><FileText className="w-3 h-3" /> Bill Items ({selectedEntry.raw.items.length})</p>
                    <div className="max-h-32 overflow-y-auto divide-y divide-amber-100 text-xs">
                      {selectedEntry.raw.items.map((it, idx) => (
                        <div key={idx} className="py-1 flex justify-between gap-2">
                          <span className="font-semibold text-stone-800 truncate">{idx + 1}. {it.name} ({it.qty} × {formatINR(it.rate)})</span>
                          <span className="font-bold text-stone-900 shrink-0">{formatINR(it.total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-amber-200">
                  {selectedEntry.sourceType === 'invoice' && (
                    <>
                      <button
                        onClick={() => { onViewBill?.(selectedEntry.raw); setSelectedEntry(null); }}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> Open Full Bill / PDF
                      </button>
                      <button
                        onClick={() => { onEditBill?.(selectedEntry.raw); setSelectedEntry(null); }}
                        className="px-3.5 py-2 rounded-xl bg-sky-100 border border-sky-300 hover:bg-sky-200 text-sky-900 font-extrabold text-xs flex items-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit Bill in POS
                      </button>
                    </>
                  )}

                  {selectedEntry.sourceType === 'expense' && (
                    <>
                      <button
                        onClick={() => setEditingExpense({ ...selectedEntry.raw })}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit Expense
                      </button>
                      <button
                        onClick={() => { onDeleteExpense?.(selectedEntry.raw.id); setSelectedEntry(null); }}
                        className="px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 font-extrabold text-xs flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </>
                  )}

                  {selectedEntry.sourceType === 'khata' && (
                    <button
                      onClick={() => { onGoToTab?.('khata'); setSelectedEntry(null); }}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Open in Khata Book
                    </button>
                  )}

                  {selectedEntry.sourceType === 'supplier' && (
                    <button
                      onClick={() => { onGoToTab?.('suppliers'); setSelectedEntry(null); }}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5"
                    >
                      Open in Supplier Khata
                    </button>
                  )}

                  {selectedEntry.sourceType === 'direct_in' && (
                    <button
                      onClick={() => { onDeleteDirectCashIn?.(selectedEntry.raw.id); setSelectedEntry(null); }}
                      className="px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 font-extrabold text-xs flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  )}

                  <button onClick={() => setSelectedEntry(null)} className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs">Close</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Add Expense (OUT) Modal */}
      {showAddExpense && (
        <div className="no-print fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowAddExpense(false)}>
          <form onSubmit={handleQuickExpenseSubmit} onClick={(e) => e.stopPropagation()} className="bg-white border-2 border-red-400 rounded-2xl p-6 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-red-700 flex items-center gap-1.5"><ArrowUpRight className="w-4 h-4" /> Add Daily Expense (Kharch / OUT)</h3>
              <button type="button" onClick={() => setShowAddExpense(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <input autoFocus required placeholder="Kis cheez ka kharch? (Chai, Auto, Bijli, Rent...)" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold" />
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" min="1" placeholder="Amount (₹)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="bg-[#FFFDF5] border border-red-300 rounded-xl px-3 py-2 text-sm text-red-600 font-black" />
              <input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900 font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-semibold">
                <option>Staff / Misc</option><option>Transport</option><option>Utility</option><option>Supplier Purchase</option>
              </select>
              <select value={expForm.mode} onChange={(e) => setExpForm({ ...expForm, mode: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-bold">
                <option>Cash</option><option>UPI</option><option>Bank Transfer</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs">Save Expense (OUT)</button>
          </form>
        </div>
      )}

      {/* Quick Add Jama (IN) Modal */}
      {showAddJama && (
        <div className="no-print fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowAddJama(false)}>
          <form onSubmit={handleQuickJamaSubmit} onClick={(e) => e.stopPropagation()} className="bg-white border-2 border-emerald-500 rounded-2xl p-6 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-emerald-800 flex items-center gap-1.5"><ArrowDownLeft className="w-4 h-4" /> Add New Jama (Paisa Aaya / IN)</h3>
              <button type="button" onClick={() => setShowAddJama(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <div>
              <label className="text-[10px] text-stone-500 font-bold block mb-1">Kisne Diya? (Saved Party ya Direct Galla)</label>
              <select value={jamaForm.partyId} onChange={(e) => setJamaForm({ ...jamaForm, partyId: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold">
                <option value="DIRECT">Direct Cash / Opening Galla / Walk-in</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} (Khata Jama)</option>)}
              </select>
            </div>
            {jamaForm.partyId === 'DIRECT' && (
              <input placeholder="Kisne diya / Source (e.g. Opening Cash, Counter Sale)" value={jamaForm.partyName} onChange={(e) => setJamaForm({ ...jamaForm, partyName: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input autoFocus required type="number" min="1" placeholder="Amount (₹)" value={jamaForm.amount} onChange={(e) => setJamaForm({ ...jamaForm, amount: e.target.value })} className="bg-[#FFFDF5] border border-emerald-400 rounded-xl px-3 py-2 text-sm text-emerald-700 font-black" />
              <input type="date" value={jamaForm.date} onChange={(e) => setJamaForm({ ...jamaForm, date: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900 font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={jamaForm.mode} onChange={(e) => setJamaForm({ ...jamaForm, mode: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-bold">
                <option>Cash</option><option>UPI</option><option>Bank</option>
              </select>
              <input placeholder="Note / Remark (Optional)" value={jamaForm.note} onChange={(e) => setJamaForm({ ...jamaForm, note: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs">Save Jama (IN)</button>
          </form>
        </div>
      )}
    </div>
  );
}
