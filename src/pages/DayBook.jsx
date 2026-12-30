import React, { useMemo, useState } from 'react';
import {
  Wallet, ArrowDownLeft, ArrowUpRight, Printer, Calendar, CreditCard, BookOpen, Landmark,
  X, Clock, User, Tag, Eye, Pencil, Trash2, Check, FileText, Info, Plus, Columns2, ListFilter,
} from 'lucide-react';
import { formatINR } from '../utils/format';

function getCurrentTime24() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function time24To12(t24) {
  if (!t24 || !String(t24).includes(':')) return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const [hStr, mStr] = String(t24).split(':');
  let h = Number(hStr);
  const m = String(mStr || '00').slice(0, 2).padStart(2, '0');
  if (isNaN(h)) return String(t24);
  const ampm = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

function time12To24(tStr) {
  if (!tStr || tStr === '—') return getCurrentTime24();
  const clean = String(tStr).trim().toLowerCase();
  const match = clean.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/);
  if (!match) return getCurrentTime24();
  let h = Number(match[1]);
  const m = match[2];
  const mer = match[3];
  if (mer === 'pm' && h < 12) h += 12;
  if (mer === 'am' && h === 12) h = 0;
  return `${String(Math.min(23, Math.max(0, h))).padStart(2, '0')}:${m}`;
}

export default function DayBook({
  shopProfile, invoices, customers, expenses, suppliers, salesReturns, directCashIns = [],
  onViewBill, onEditBill, onDeleteInvoice,
  onSaveExpense, onDeleteExpense,
  onRecordJama, onEditLedgerRow, onDeleteLedgerRow,
  onAddDirectCashIn, onEditDirectCashIn, onDeleteDirectCashIn,
  onEditSupplierLedgerRow, onDeleteSupplierLedgerRow,
  onDeleteSalesReturn,
  onGoToTab,
}) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'all' | 'Cash' | 'UPI' | 'Bank' | 'Udhaar'

  const [selectedEntry, setSelectedEntry] = useState(null);
  const [editState, setEditState] = useState(null); // { sourceType, ...fields }

  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expForm, setExpForm] = useState({
    title: '', amount: '', category: 'Staff / Misc', mode: 'Cash',
    date: new Date().toISOString().slice(0, 10), time24: getCurrentTime24(),
  });

  const [showAddJama, setShowAddJama] = useState(false);
  const [jamaForm, setJamaForm] = useState({
    partyId: 'DIRECT', partyName: '', amount: '', mode: 'Cash', note: '',
    date: new Date().toISOString().slice(0, 10), time24: getCurrentTime24(),
  });

  const entries = useMemo(() => {
    const list = [];

    // 1. Sales Invoices for the date
    (invoices || []).forEach((inv) => {
      if (inv.date !== selectedDate) return;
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

    // 2. Customer Khata Jama received on this date (preserving exact true ledgerIndex!)
    (customers || []).forEach((c) => {
      (c.ledger || []).forEach((l, ledgerIndex) => {
        if (l.date !== selectedDate || Number(l.jama || 0) <= 0 || String(l.id || '').startsWith('CN/')) return;
        const mode = l.mode || (String(l.particular || '').includes('UPI') ? 'UPI' : String(l.particular || '').includes('Bank') ? 'Bank' : 'Cash');
        const actualCash = l.cashReceived !== undefined ? Number(l.cashReceived) : Number(l.jama || 0);
        if (actualCash > 0) {
          list.push({
            id: `${c.id}-${ledgerIndex}`,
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
            raw: { customer: c, row: l, ledgerIndex },
          });
        }
      });
    });

    // 3. Shop Expenses / Direct Purchases on this date
    (expenses || []).forEach((ex) => {
      if (ex.date !== selectedDate || ex.mode === 'Udhaar') return;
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

    // 4. Supplier Khata Payments made on this date (preserving exact true ledgerIndex!)
    (suppliers || []).forEach((sup) => {
      (sup.ledger || []).forEach((l, ledgerIndex) => {
        if (l.date !== selectedDate || Number(l.paid || 0) <= 0) return;
        const normMode = l.mode === 'Bank Transfer' ? 'Bank' : (l.mode || 'Cash');
        list.push({
          id: `${sup.id}-${ledgerIndex}`,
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
          raw: { supplier: sup, row: l, ledgerIndex },
        });
      });
    });

    // 5. Cash / UPI Sales Return Refunds on this date
    (salesReturns || []).forEach((sr) => {
      if (sr.date !== selectedDate || sr.refundMode === 'Adjust in Khata') return;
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

    // 6. Direct Cash / UPI / Bank Jama (Opening Galla / Misc Cash In)
    (directCashIns || []).forEach((dc) => {
      if (dc.date !== selectedDate) return;
      const normMode = dc.mode === 'Bank Transfer' ? 'Bank' : (dc.mode || 'Cash');
      list.push({
        id: dc.id,
        source: 'Direct Jama (Manual Entry)',
        sourceType: 'direct_in',
        type: 'IN',
        mode: normMode,
        partyName: dc.partyName || 'Direct / Opening Cash',
        partyPhone: '',
        date: dc.date,
        time: dc.createdTime || '—',
        refId: dc.id,
        label: `Direct Jama (${dc.partyName || 'Galla'}): ${dc.note || 'Amount Received'}`,
        note: dc.note || 'Direct Cash / UPI Jama',
        amount: Number(dc.amount || 0),
        raw: dc,
      });
    });

    return list;
  }, [selectedDate, invoices, customers, expenses, suppliers, salesReturns, directCashIns]);

  const cashEntries = useMemo(() => entries.filter((e) => e.mode === 'Cash'), [entries]);
  const upiEntries = useMemo(() => entries.filter((e) => e.mode === 'UPI'), [entries]);
  const bankEntries = useMemo(() => entries.filter((e) => e.mode === 'Bank'), [entries]);
  const udhaarEntries = useMemo(() => entries.filter((e) => e.mode === 'Udhaar'), [entries]);

  const visibleEntries = useMemo(() => {
    if (viewMode === 'Cash') return cashEntries;
    if (viewMode === 'UPI') return upiEntries;
    if (viewMode === 'Bank') return bankEntries;
    if (viewMode === 'Udhaar') return udhaarEntries;
    return entries;
  }, [viewMode, entries, cashEntries, upiEntries, bankEntries, udhaarEntries]);

  const sumBy = (type, mode) => entries.filter((e) => e.type === type && e.mode === mode).reduce((s, e) => s + e.amount, 0);

  const cashIn = sumBy('IN', 'Cash');
  const cashOut = sumBy('OUT', 'Cash');
  const gallaNetCash = cashIn - cashOut;

  const upiIn = sumBy('IN', 'UPI');
  const upiOut = sumBy('OUT', 'UPI');
  const upiNet = upiIn - upiOut;

  const bankIn = sumBy('IN', 'Bank');
  const bankOut = sumBy('OUT', 'Bank');
  const bankNet = bankIn - bankOut;

  const udhaarToday = entries.filter((e) => e.type === 'UDHAAR').reduce((s, e) => s + e.amount, 0);

  const openQuickAddJama = (defaultMode = 'Cash') => {
    setJamaForm({
      partyId: 'DIRECT', partyName: '', amount: '', mode: defaultMode, note: '',
      date: selectedDate, time24: getCurrentTime24(),
    });
    setShowAddJama(true);
  };

  const openQuickAddExpense = (defaultMode = 'Cash') => {
    setExpForm({
      title: '', amount: '', category: 'Staff / Misc', mode: defaultMode,
      date: selectedDate, time24: getCurrentTime24(),
    });
    setShowAddExpense(true);
  };

  const handleQuickExpenseSubmit = (e) => {
    e.preventDefault();
    if (!expForm.title.trim() || !expForm.amount) return;
    onSaveExpense?.({
      id: `EXP-${Date.now().toString().slice(-4)}`,
      date: expForm.date || selectedDate,
      createdTime: time24To12(expForm.time24),
      title: expForm.title.trim(),
      category: expForm.category,
      amount: Number(expForm.amount),
      mode: expForm.mode,
    }, false);
    setShowAddExpense(false);
  };

  const handleQuickJamaSubmit = (e) => {
    e.preventDefault();
    const amt = Number(jamaForm.amount || 0);
    if (amt <= 0) return;
    const d = jamaForm.date || selectedDate;
    const t = time24To12(jamaForm.time24);
    if (jamaForm.partyId && jamaForm.partyId !== 'DIRECT') {
      onRecordJama?.(jamaForm.partyId, amt, jamaForm.mode, d, jamaForm.note.trim(), t);
    } else {
      onAddDirectCashIn?.({
        id: `JIN-${Date.now().toString().slice(-4)}`,
        date: d,
        createdTime: t,
        partyName: jamaForm.partyName.trim() || (jamaForm.mode === 'UPI' ? 'Direct UPI Jama' : 'Direct / Opening Galla'),
        amount: amt,
        mode: jamaForm.mode,
        note: jamaForm.note.trim() || `Direct ${jamaForm.mode} Received`,
      });
    }
    setShowAddJama(false);
  };

  const startEditEntry = (entry) => {
    if (!entry) return;
    if (entry.sourceType === 'invoice') {
      onEditBill?.(entry.raw);
      setSelectedEntry(null);
      return;
    }
    if (entry.sourceType === 'expense') {
      setSelectedEntry(entry);
      setEditState({
        sourceType: 'expense',
        id: entry.raw.id,
        title: entry.raw.title || '',
        amount: String(entry.raw.amount || ''),
        category: entry.raw.category || 'Staff / Misc',
        mode: entry.raw.mode === 'Bank Transfer' ? 'Bank' : (entry.raw.mode || 'Cash'),
        date: entry.raw.date || selectedDate,
        time24: time12To24(entry.raw.createdTime),
      });
    } else if (entry.sourceType === 'direct_in') {
      setSelectedEntry(entry);
      setEditState({
        sourceType: 'direct_in',
        id: entry.raw.id,
        partyName: entry.raw.partyName || '',
        note: entry.raw.note || '',
        amount: String(entry.raw.amount || ''),
        mode: entry.raw.mode === 'Bank Transfer' ? 'Bank' : (entry.raw.mode || 'Cash'),
        date: entry.raw.date || selectedDate,
        time24: time12To24(entry.raw.createdTime),
      });
    } else if (entry.sourceType === 'khata') {
      setSelectedEntry(entry);
      setEditState({
        sourceType: 'khata',
        customerId: entry.raw.customer.id,
        ledgerIndex: entry.raw.ledgerIndex,
        row: entry.raw.row,
        particular: entry.raw.row.particular || '',
        amount: String(entry.raw.row.cashReceived !== undefined ? entry.raw.row.cashReceived : entry.raw.row.jama || ''),
        mode: entry.mode || 'Cash',
        date: entry.raw.row.date || selectedDate,
        time24: time12To24(entry.raw.row.createdTime),
      });
    } else if (entry.sourceType === 'supplier') {
      setSelectedEntry(entry);
      setEditState({
        sourceType: 'supplier',
        supplierId: entry.raw.supplier.id,
        ledgerIndex: entry.raw.ledgerIndex,
        row: entry.raw.row,
        particular: entry.raw.row.particular || '',
        amount: String(entry.raw.row.paid || ''),
        mode: entry.mode || 'Cash',
        date: entry.raw.row.date || selectedDate,
        time24: time12To24(entry.raw.row.createdTime),
      });
    } else {
      // For sales return, open details popup (can delete)
      setSelectedEntry(entry);
      setEditState(null);
    }
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editState) return;
    const amt = Math.max(0, Number(editState.amount || 0));
    const time12 = time24To12(editState.time24);

    if (editState.sourceType === 'expense') {
      onSaveExpense?.({
        ...selectedEntry.raw,
        title: editState.title.trim(),
        amount: amt,
        category: editState.category,
        mode: editState.mode,
        date: editState.date,
        createdTime: time12,
      }, true);
    } else if (editState.sourceType === 'direct_in') {
      onEditDirectCashIn?.({
        ...selectedEntry.raw,
        partyName: editState.partyName.trim() || 'Direct Jama',
        note: editState.note.trim(),
        amount: amt,
        mode: editState.mode,
        date: editState.date,
        createdTime: time12,
      });
    } else if (editState.sourceType === 'khata') {
      onEditLedgerRow?.(editState.customerId, editState.ledgerIndex, {
        ...editState.row,
        particular: editState.particular.trim(),
        jama: amt,
        cashReceived: amt,
        mode: editState.mode,
        date: editState.date,
        createdTime: time12,
      });
    } else if (editState.sourceType === 'supplier') {
      onEditSupplierLedgerRow?.(editState.supplierId, editState.ledgerIndex, {
        ...editState.row,
        particular: editState.particular.trim(),
        paid: amt,
        mode: editState.mode,
        date: editState.date,
        createdTime: time12,
      });
    }

    setEditState(null);
    setSelectedEntry(null);
  };

  const handleDeleteEntry = (entry) => {
    if (!entry) return;
    if (entry.sourceType === 'expense') onDeleteExpense?.(entry.raw.id);
    else if (entry.sourceType === 'direct_in') onDeleteDirectCashIn?.(entry.raw.id);
    else if (entry.sourceType === 'khata') onDeleteLedgerRow?.(entry.raw.customer.id, entry.raw.ledgerIndex);
    else if (entry.sourceType === 'supplier') onDeleteSupplierLedgerRow?.(entry.raw.supplier.id, entry.raw.ledgerIndex);
    else if (entry.sourceType === 'invoice') onDeleteInvoice?.(entry.raw.id);
    else if (entry.sourceType === 'return') onDeleteSalesReturn?.(entry.raw.id);
    setSelectedEntry(null);
    setEditState(null);
  };

  // Compact reusable panel for Split Cash & Split UPI columns
  const renderModeColumn = (modeKey, title, accent, list, totalIn, totalOut) => {
    const isCash = modeKey === 'Cash';
    const net = totalIn - totalOut;
    return (
      <div className={`bg-white rounded-2xl border-2 shadow-sm overflow-hidden flex flex-col ${
        isCash ? 'border-amber-300' : 'border-emerald-300'
      }`}>
        {/* Panel Header */}
        <div className={`p-4 flex flex-wrap items-center justify-between gap-2 border-b ${
          isCash ? 'bg-amber-50/90 border-amber-200' : 'bg-emerald-50/90 border-emerald-200'
        }`}>
          <div>
            <h3 className={`text-sm font-black flex items-center gap-1.5 ${isCash ? 'text-amber-950' : 'text-emerald-950'}`}>
              {isCash ? <Wallet className="w-4 h-4 text-amber-700" /> : <CreditCard className="w-4 h-4 text-emerald-700" />}
              {title}
            </h3>
            <p className="text-[11px] font-semibold text-stone-600 mt-0.5">
              In: <strong className="text-emerald-700">{formatINR(totalIn)}</strong> • Out: <strong className="text-red-600">{formatINR(totalOut)}</strong> • Net: <strong className={isCash ? 'text-amber-900' : 'text-emerald-900'}>{formatINR(net)}</strong>
            </p>
          </div>
          <div className="no-print flex gap-1.5">
            <button
              type="button"
              onClick={() => openQuickAddJama(modeKey)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> {modeKey} Jama
            </button>
            <button
              type="button"
              onClick={() => openQuickAddExpense(modeKey)}
              className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-extrabold text-[11px] flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> {modeKey} Kharch
            </button>
          </div>
        </div>

        {/* Entries List */}
        <div className="divide-y divide-amber-100 flex-1 max-h-[58vh] overflow-y-auto">
          {list.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-stone-500 space-y-2">
              <p>{selectedDate} ko koi <strong>{modeKey}</strong> entry nahi hai.</p>
              <p className="text-[11px]">Upar <strong>+ {modeKey} Jama</strong> ya <strong>+ {modeKey} Kharch</strong> se manually add karein.</p>
            </div>
          ) : (
            list.map((e) => (
              <div
                key={e.id}
                onClick={() => { setSelectedEntry(e); setEditState(null); }}
                className="p-3 hover:bg-amber-50/80 cursor-pointer transition flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                      e.type === 'IN' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                    }`}>
                      {e.type === 'IN' ? 'IN' : 'OUT'}
                    </span>
                    <span className="text-[10px] font-mono text-stone-500">{e.time}</span>
                    <span className="text-xs font-extrabold text-stone-900 truncate">{e.partyName}</span>
                  </div>
                  <p className="text-[11px] text-stone-600 truncate mt-0.5">{e.label}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-sm font-black underline decoration-dotted ${
                    e.type === 'IN' ? 'text-emerald-700' : 'text-red-600'
                  }`}>
                    {e.type === 'IN' ? '+' : '-'}{formatINR(e.amount)}
                  </span>
                  <div className="no-print flex items-center gap-1">
                    {e.sourceType !== 'return' && (
                      <button
                        type="button"
                        title="Edit Entry"
                        onClick={(ev) => { ev.stopPropagation(); startEditEntry(e); }}
                        className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-400 text-amber-900"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Delete Entry"
                      onClick={(ev) => { ev.stopPropagation(); handleDeleteEntry(e); }}
                      className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-amber-700 shrink-0" />
          <div>
            <p className="text-xs font-extrabold text-stone-900">Aaj Ka Hisaab — Alag Cash &amp; UPI Hisaab + Manual Edit / Delete</p>
            <p className="text-[11px] text-stone-500">Kisi bhi amount par click karke poori detail dekhein, ya seedha Edit / Delete icon dabayein</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-[#FFFDF5] border border-amber-400 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold" />
          <button onClick={() => setSelectedDate(new Date().toISOString().slice(0, 10))} className="px-3 py-2 rounded-xl bg-[#FAF3DC] hover:bg-amber-200/70 text-stone-800 text-xs font-bold">Today</button>
          <button onClick={() => openQuickAddJama('Cash')} className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1 shadow-sm">
            <Plus className="w-3.5 h-3.5" /> Cash Jama
          </button>
          <button onClick={() => openQuickAddJama('UPI')} className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1 shadow-sm">
            <Plus className="w-3.5 h-3.5" /> UPI Jama
          </button>
          <button onClick={() => openQuickAddExpense(viewMode === 'UPI' ? 'UPI' : (viewMode === 'Bank' ? 'Bank' : 'Cash'))} className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs flex items-center gap-1 shadow-sm">
            <Plus className="w-3.5 h-3.5" /> Add Expense
          </button>
          <button onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-extrabold text-xs flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Clickable Summary Cards (Clicking filters directly!) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div
          onClick={() => setViewMode(viewMode === 'Cash' ? 'split' : 'Cash')}
          className={`cursor-pointer rounded-2xl p-4 transition border-2 ${
            viewMode === 'Cash'
              ? 'bg-gradient-to-br from-amber-200 to-amber-50 border-amber-600 shadow-md'
              : 'bg-gradient-to-br from-amber-100/80 to-[#FFFDF5] border-amber-300 hover:border-amber-500'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5"><Wallet className="w-4 h-4" /> Galla (Net Cash)</p>
            <span className="text-[10px] font-bold bg-white/80 text-amber-900 px-2 py-0.5 rounded-full">{cashEntries.length} items</span>
          </div>
          <p className="text-2xl font-black text-amber-800 mt-2">{formatINR(gallaNetCash)}</p>
          <p className="text-[11px] text-stone-700 mt-1 font-medium">In: {formatINR(cashIn)} • Out: {formatINR(cashOut)}</p>
        </div>

        <div
          onClick={() => setViewMode(viewMode === 'UPI' ? 'split' : 'UPI')}
          className={`cursor-pointer rounded-2xl p-4 transition border-2 ${
            viewMode === 'UPI'
              ? 'bg-emerald-50 border-emerald-600 shadow-md'
              : 'bg-white border-emerald-200 hover:border-emerald-500 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5"><CreditCard className="w-4 h-4" /> Net UPI Collection</p>
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">{upiEntries.length} items</span>
          </div>
          <p className="text-2xl font-black text-stone-900 mt-2">{formatINR(upiNet)}</p>
          <p className="text-[11px] text-stone-600 mt-1 font-medium">In: {formatINR(upiIn)} • Out: {formatINR(upiOut)}</p>
        </div>

        <div
          onClick={() => setViewMode(viewMode === 'Bank' ? 'split' : 'Bank')}
          className={`cursor-pointer rounded-2xl p-4 transition border-2 ${
            viewMode === 'Bank'
              ? 'bg-sky-50 border-sky-600 shadow-md'
              : 'bg-white border-sky-200 hover:border-sky-500 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-sky-800 flex items-center gap-1.5"><Landmark className="w-4 h-4" /> Net Bank Transfer</p>
            <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">{bankEntries.length} items</span>
          </div>
          <p className="text-2xl font-black text-stone-900 mt-2">{formatINR(bankNet)}</p>
          <p className="text-[11px] text-stone-600 mt-1 font-medium">In: {formatINR(bankIn)} • Out: {formatINR(bankOut)}</p>
        </div>

        <div
          onClick={() => setViewMode(viewMode === 'Udhaar' ? 'split' : 'Udhaar')}
          className={`cursor-pointer rounded-2xl p-4 transition border-2 ${
            viewMode === 'Udhaar'
              ? 'bg-amber-100 border-amber-600 shadow-md'
              : 'bg-white border-amber-200 hover:border-amber-400 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> Udhaar Given</p>
            <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">{udhaarEntries.length} bills</span>
          </div>
          <p className="text-2xl font-black text-amber-900 mt-2">{formatINR(udhaarToday)}</p>
          <p className="text-[11px] text-stone-600 mt-1 font-medium">Added to Party Khata Book</p>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-[#FAF3DC] border border-amber-200 rounded-2xl p-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'split', label: 'Cash | UPI Split', icon: Columns2, count: cashEntries.length + upiEntries.length },
            { id: 'Cash', label: 'Cash Only', icon: Wallet, count: cashEntries.length },
            { id: 'UPI', label: 'UPI Only', icon: CreditCard, count: upiEntries.length },
            { id: 'Bank', label: 'Bank Only', icon: Landmark, count: bankEntries.length },
            { id: 'Udhaar', label: 'Udhaar Only', icon: BookOpen, count: udhaarEntries.length },
            { id: 'all', label: 'All Combined', icon: ListFilter, count: entries.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                  active
                    ? (tab.id === 'UPI' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-amber-400 text-stone-950 shadow-sm')
                    : 'bg-white text-stone-700 border border-amber-200 hover:bg-amber-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${active ? 'bg-black/15' : 'bg-amber-100 text-stone-700'}`}>{tab.count}</span>
              </button>
            );
          })}
        </div>
        {(bankEntries.length > 0 || udhaarEntries.length > 0) && viewMode === 'split' && (
          <span className="text-[11px] font-bold text-stone-600 px-2">
            + Bank ({bankEntries.length}) &amp; Udhaar ({udhaarEntries.length}) — tab ya card par click karein
          </span>
        )}
      </div>

      {/* Main View: Split Side-by-Side Cash vs UPI (Hidden in print so full table prints cleanly) */}
      {viewMode === 'split' && (
        <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4">
          {renderModeColumn('Cash', 'Cash Hisaab (Galla)', 'amber', cashEntries, cashIn, cashOut)}
          {renderModeColumn('UPI', 'UPI Hisaab (PhonePe / GPay / Paytm)', 'emerald', upiEntries, upiIn, upiOut)}
        </div>
      )}

      {/* Full Combined / Single-Mode Table (Always visible on Print) */}
      <div className={`bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto ${viewMode === 'split' ? 'hidden print-only' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-extrabold text-stone-900">
              {shopProfile.name} — {viewMode === 'all' || viewMode === 'split' ? 'Complete Day Book Log' : `${viewMode} Ledger`} ({selectedDate})
            </h3>
            <p className="text-[10px] text-amber-800 font-semibold no-print">Tip: Row ya amount par click karke details popup kholein, ya Edit / Delete icon dabayein</p>
          </div>
          <div className="no-print flex items-center gap-2">
            {(viewMode === 'Cash' || viewMode === 'UPI' || viewMode === 'Bank') && (
              <>
                <button onClick={() => openQuickAddJama(viewMode)} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] flex items-center gap-1">
                  <Plus className="w-3 h-3" /> Add {viewMode} Jama
                </button>
                <button onClick={() => openQuickAddExpense(viewMode)} className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-extrabold text-[11px] flex items-center gap-1">
                  <Plus className="w-3 h-3" /> Add {viewMode} Expense
                </button>
              </>
            )}
            <span className="text-xs text-stone-500 font-bold">{(viewMode === 'split' ? entries : visibleEntries).length} Entries</span>
          </div>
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
              <th className="no-print py-2.5 px-2 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {(viewMode === 'split' ? entries : visibleEntries).length === 0 ? (
              <tr><td colSpan={8} className="py-10 text-center text-stone-500">Is filter / date ({selectedDate}) par koi entry nahi hai.</td></tr>
            ) : (
              (viewMode === 'split' ? entries : visibleEntries).map((e) => (
                <tr
                  key={e.id}
                  onClick={() => { setSelectedEntry(e); setEditState(null); }}
                  className="cursor-pointer hover:bg-amber-50/90 transition"
                >
                  <td className="py-3 px-2 whitespace-nowrap">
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
                  <td className="py-3 px-2 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      e.mode === 'Cash' ? 'bg-amber-100 text-amber-900'
                        : e.mode === 'UPI' ? 'bg-emerald-100 text-emerald-800'
                          : e.mode === 'Bank' ? 'bg-sky-100 text-sky-800'
                            : 'bg-orange-100 text-orange-800'
                    }`}>{e.mode}</span>
                  </td>
                  <td className="py-3 px-2 text-right font-extrabold text-emerald-700 underline decoration-dotted">{e.type === 'IN' ? formatINR(e.amount) : '—'}</td>
                  <td className="py-3 px-2 text-right font-extrabold text-red-600 underline decoration-dotted">{e.type === 'OUT' ? formatINR(e.amount) : (e.type === 'UDHAAR' ? <span className="text-amber-800">{formatINR(e.amount)}</span> : '—')}</td>
                  <td className="no-print py-3 px-2 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      title="View Full Details"
                      onClick={(ev) => { ev.stopPropagation(); setSelectedEntry(e); setEditState(null); }}
                      className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-400 text-amber-900 inline-flex"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {e.sourceType !== 'return' && (
                      <button
                        type="button"
                        title="Edit Entry"
                        onClick={(ev) => { ev.stopPropagation(); startEditEntry(e); }}
                        className="p-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 inline-flex"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Delete Entry"
                      onClick={(ev) => { ev.stopPropagation(); handleDeleteEntry(e); }}
                      className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 inline-flex"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Transaction Full Detail & Universal Edit Popup Modal */}
      {selectedEntry && (
        <div className="no-print fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => { setSelectedEntry(null); setEditState(null); }}>
          <div className="bg-white border-2 border-amber-400 rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* Popup Header */}
            <div className="bg-[#FAF3DC] border-b border-amber-200 px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-700" />
                <div>
                  <h3 className="text-sm font-black text-stone-900">{editState ? 'Edit Entry Details' : 'Transaction Full Details'}</h3>
                  <p className="text-[10px] text-stone-600 font-semibold">{selectedEntry.source} • Ref: {selectedEntry.refId}</p>
                </div>
              </div>
              <button onClick={() => { setSelectedEntry(null); setEditState(null); }} className="p-1.5 rounded-lg bg-white border border-amber-200 text-stone-600 hover:bg-amber-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            {editState ? (
              <form onSubmit={handleSaveEdit} className="p-5 space-y-3 text-xs">
                {editState.sourceType === 'expense' && (
                  <>
                    <div>
                      <label className="text-[10px] text-stone-500 font-bold block mb-1">Description / Kis cheez ka kharch</label>
                      <input autoFocus required value={editState.title} onChange={(e) => setEditState({ ...editState, title: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold" />
                    </div>
                    <div>
                      <label className="text-[10px] text-stone-500 font-bold block mb-1">Category</label>
                      <select value={editState.category} onChange={(e) => setEditState({ ...editState, category: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-semibold">
                        <option>Staff / Misc</option><option>Transport</option><option>Utility</option><option>Supplier Purchase</option>
                      </select>
                    </div>
                  </>
                )}

                {editState.sourceType === 'direct_in' && (
                  <>
                    <div>
                      <label className="text-[10px] text-stone-500 font-bold block mb-1">Kisne Diya / Source</label>
                      <input autoFocus required value={editState.partyName} onChange={(e) => setEditState({ ...editState, partyName: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold" />
                    </div>
                    <div>
                      <label className="text-[10px] text-stone-500 font-bold block mb-1">Note / Particular</label>
                      <input value={editState.note} onChange={(e) => setEditState({ ...editState, note: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
                    </div>
                  </>
                )}

                {(editState.sourceType === 'khata' || editState.sourceType === 'supplier') && (
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Particular / Note</label>
                    <input autoFocus required value={editState.particular} onChange={(e) => setEditState({ ...editState, particular: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold" />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Amount (₹)</label>
                    <input required type="number" min="1" value={editState.amount} onChange={(e) => setEditState({ ...editState, amount: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-sm text-stone-900 font-black" />
                  </div>
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Payment Mode (Cash / UPI / Bank)</label>
                    <select value={editState.mode} onChange={(e) => setEditState({ ...editState, mode: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-extrabold">
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Bank">Bank</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Date</label>
                    <input type="date" value={editState.date} onChange={(e) => setEditState({ ...editState, date: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-bold" />
                  </div>
                  <div>
                    <label className="text-[10px] text-stone-500 font-bold block mb-1">Exact Time</label>
                    <input type="time" value={editState.time24} onChange={(e) => setEditState({ ...editState, time24: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-bold" />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditState(null)} className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 font-bold">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Save Changes</button>
                </div>
              </form>
            ) : (
              <div className="p-5 space-y-4">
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

                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-amber-200">
                  {selectedEntry.sourceType === 'invoice' && (
                    <button
                      onClick={() => { onViewBill?.(selectedEntry.raw); setSelectedEntry(null); }}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" /> Open Full Bill / PDF
                    </button>
                  )}

                  {selectedEntry.sourceType !== 'return' && (
                    <button
                      onClick={() => startEditEntry(selectedEntry)}
                      className="px-3.5 py-2 rounded-xl bg-sky-100 border border-sky-300 hover:bg-sky-200 text-sky-900 font-extrabold text-xs flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" /> {selectedEntry.sourceType === 'invoice' ? 'Edit Bill' : 'Edit Entry'}
                    </button>
                  )}

                  {selectedEntry.sourceType === 'khata' && (
                    <button
                      onClick={() => { onGoToTab?.('khata'); setSelectedEntry(null); }}
                      className="px-3 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs"
                    >
                      Khata Book
                    </button>
                  )}

                  {selectedEntry.sourceType === 'supplier' && (
                    <button
                      onClick={() => { onGoToTab?.('suppliers'); setSelectedEntry(null); }}
                      className="px-3 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs"
                    >
                      Supplier Khata
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteEntry(selectedEntry)}
                    className="px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 font-extrabold text-xs flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>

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
          <form onSubmit={handleQuickExpenseSubmit} onClick={(e) => e.stopPropagation()} className="bg-white border-2 border-red-400 rounded-2xl p-5 w-full max-w-sm max-h-[92vh] overflow-y-auto space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-red-700 flex items-center gap-1.5"><ArrowUpRight className="w-4 h-4" /> Add Daily Expense (Kharch / OUT)</h3>
              <button type="button" onClick={() => setShowAddExpense(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 bg-[#FAF3DC] p-1 rounded-xl border border-amber-200">
              {['Cash', 'UPI', 'Bank'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setExpForm({ ...expForm, mode: m })}
                  className={`py-1.5 rounded-lg text-xs font-extrabold ${
                    expForm.mode === m ? 'bg-red-600 text-white shadow-sm' : 'text-stone-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <input autoFocus required placeholder="Kis cheez ka kharch? (Chai, Auto, Bijli, Rent...)" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold" />
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" min="1" placeholder="Amount (₹)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="bg-[#FFFDF5] border border-red-300 rounded-xl px-3 py-2 text-sm text-red-600 font-black" />
              <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-semibold">
                <option>Staff / Misc</option><option>Transport</option><option>Utility</option><option>Supplier Purchase</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900 font-bold" />
              <input type="time" value={expForm.time24} onChange={(e) => setExpForm({ ...expForm, time24: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900 font-bold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs">
              Save {expForm.mode} Expense (OUT)
            </button>
          </form>
        </div>
      )}

      {/* Quick Add Jama (IN) Modal */}
      {showAddJama && (
        <div className="no-print fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowAddJama(false)}>
          <form onSubmit={handleQuickJamaSubmit} onClick={(e) => e.stopPropagation()} className="bg-white border-2 border-emerald-500 rounded-2xl p-5 w-full max-w-sm max-h-[92vh] overflow-y-auto space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-emerald-800 flex items-center gap-1.5"><ArrowDownLeft className="w-4 h-4" /> Add New Jama (Paisa Aaya / IN)</h3>
              <button type="button" onClick={() => setShowAddJama(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 bg-[#FAF3DC] p-1 rounded-xl border border-amber-200">
              {['Cash', 'UPI', 'Bank'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setJamaForm({ ...jamaForm, mode: m })}
                  className={`py-1.5 rounded-lg text-xs font-extrabold ${
                    jamaForm.mode === m
                      ? (m === 'Cash' ? 'bg-amber-400 text-stone-950 shadow-sm' : m === 'UPI' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-sky-600 text-white shadow-sm')
                      : 'text-stone-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div>
              <label className="text-[10px] text-stone-500 font-bold block mb-1">Kisne Diya? (Saved Party ya Direct Galla)</label>
              <select value={jamaForm.partyId} onChange={(e) => setJamaForm({ ...jamaForm, partyId: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold">
                <option value="DIRECT">Direct {jamaForm.mode} / Opening Galla / Walk-in</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} (Khata Jama)</option>)}
              </select>
            </div>
            {jamaForm.partyId === 'DIRECT' && (
              <input placeholder="Kisne diya / Source (e.g. Opening Cash, Counter Sale)" value={jamaForm.partyName} onChange={(e) => setJamaForm({ ...jamaForm, partyName: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input autoFocus required type="number" min="1" placeholder="Amount (₹)" value={jamaForm.amount} onChange={(e) => setJamaForm({ ...jamaForm, amount: e.target.value })} className="bg-[#FFFDF5] border border-emerald-400 rounded-xl px-3 py-2 text-sm text-emerald-700 font-black" />
              <input placeholder="Note / Remark" value={jamaForm.note} onChange={(e) => setJamaForm({ ...jamaForm, note: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={jamaForm.date} onChange={(e) => setJamaForm({ ...jamaForm, date: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900 font-bold" />
              <input type="time" value={jamaForm.time24} onChange={(e) => setJamaForm({ ...jamaForm, time24: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900 font-bold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs">
              Save {jamaForm.mode} Jama (IN)
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
