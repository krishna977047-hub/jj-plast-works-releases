import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, MessageCircle, Mail, Phone, MapPin, User, Tag,   Printer, UserPlus, Pencil, Trash2, CheckCircle2, X, Clock, TrendingUp,
  ShieldCheck, ShieldAlert, FileDown, Lock, Copy, Check, ArrowUpRight,
} from 'lucide-react';
import { formatINR, openWhatsApp, openEmail, copyTextSafely } from '../utils/format';
import { computePartyMetrics } from '../utils/partyMetrics';

const EMPTY_PARTY = { id: '', name: '', phone: '', whatsapp: '', email: '', state: 'Madhya Pradesh (23)', type: 'Wholesale', city: 'Jabalpur' };

export default function KhataBook({
  shopProfile, customers, invoices = [], items = [], onSaveCustomer, onDeleteCustomer,
  onRecordJama, onClearHisaab, onEditLedgerRow, onDeleteLedgerRow, onNotify, adminLocked, initialSelectedId = '', onOpenWaCopy, onShareLiveKhata,
}) {
  const [selectedId, setSelectedId] = useState(initialSelectedId || customers[0]?.id || '');
  const [copiedRem, setCopiedRem] = useState(false);
  const [sharingKhata, setSharingKhata] = useState(false);

  useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }, [initialSelectedId]);
  const [rangeDays, setRangeDays] = useState(30); // 10 | 30 | 90 | 0 (All)
  const [stmtFrom, setStmtFrom] = useState('');
  const [stmtTo, setStmtTo] = useState('');
  const [waTemplate, setWaTemplate] = useState('gentle'); // gentle | overdue | cleared

  const [showPartyModal, setShowPartyModal] = useState(false);
  const [editingPartyId, setEditingPartyId] = useState(null);
  const [partyForm, setPartyForm] = useState(EMPTY_PARTY);

  const [showJamaModal, setShowJamaModal] = useState(false);
  const [jamaForm, setJamaForm] = useState({ amount: '', mode: 'UPI', date: new Date().toISOString().slice(0, 10), note: '' });

  const [showClearModal, setShowClearModal] = useState(false);
  const [clearForm, setClearForm] = useState({ received: '', mode: 'Cash', date: new Date().toISOString().slice(0, 10) });

  const [editLedgerState, setEditLedgerState] = useState(null);

  const selected = customers.find((c) => c.id === selectedId) || customers[0];

  const getTotals = (cust) => {
    const udhaar = (cust.ledger || []).reduce((s, l) => s + Number(l.udhaar || 0), 0);
    const jama = (cust.ledger || []).reduce((s, l) => s + Number(l.jama || 0), 0);
    return { udhaar, jama, due: Math.max(0, udhaar - jama) };
  };

  const selectedMetrics = useMemo(
    () => (selected ? computePartyMetrics(selected, invoices, items, rangeDays) : null),
    [selected, invoices, items, rangeDays]
  );

  const filteredLedger = useMemo(() => {
    if (!selected) return [];
    return (selected.ledger || [])
      .map((row, origIdx) => ({ row, origIdx }))
      .filter(({ row: r }) => {
        if (stmtFrom && (r.date || '') < stmtFrom) return false;
        if (stmtTo && (r.date || '') > stmtTo) return false;
        return true;
      });
  }, [selected, stmtFrom, stmtTo]);

  const openAddParty = () => { setEditingPartyId(null); setPartyForm(EMPTY_PARTY); setShowPartyModal(true); };
  const openEditParty = (cust) => {
    setEditingPartyId(cust.id);
    setPartyForm({
      id: cust.id, name: cust.name || '', phone: cust.phone || '', whatsapp: cust.whatsapp || cust.phone || '',
      email: cust.email || '', state: cust.state || 'Madhya Pradesh',
      type: cust.type || 'Wholesale', city: cust.city || 'Jabalpur',
    });
    setShowPartyModal(true);
  };

  const handlePartySubmit = (e) => {
    e.preventDefault();
    if (!partyForm.name.trim()) return;
    const existing = editingPartyId ? customers.find((c) => c.id === editingPartyId) : null;
    const id = editingPartyId || `CUST-${Date.now()}`;
    onSaveCustomer({
      id,
      name: partyForm.name.trim(),
      phone: partyForm.phone.trim(),
      whatsapp: partyForm.whatsapp.trim() || partyForm.phone.trim(),
      email: partyForm.email.trim(),
      state: partyForm.state.trim() || 'Madhya Pradesh (23)',
      type: partyForm.type || 'Wholesale',
      city: partyForm.city.trim() || 'Jabalpur',
      creditLimit: existing?.creditLimit || 50000,
      runningSheet: existing?.runningSheet || [],
      ledger: existing?.ledger || [],
    }, !!editingPartyId);
    setSelectedId(id);
    setShowPartyModal(false);
  };

  const openJamaModal = () => {
    if (!selected) return;
    setJamaForm({ amount: '', mode: 'UPI', date: new Date().toISOString().slice(0, 10), note: '' });
    setShowJamaModal(true);
  };

  const submitJama = (e) => {
    e.preventDefault();
    const amt = Number(jamaForm.amount || 0);
    if (!selected || amt <= 0) return;
    onRecordJama(selected.id, amt, jamaForm.mode, jamaForm.date, jamaForm.note.trim());
    setShowJamaModal(false);
  };

  const openClearModal = () => {
    if (!selected) return;
    const { due } = getTotals(selected);
    if (due <= 0) { onNotify?.('Hisaab pehle se ₹0 clear hai!', 'info'); return; }
    setClearForm({ received: String(due), mode: 'Cash', date: new Date().toISOString().slice(0, 10) });
    setShowClearModal(true);
  };

  const submitClear = (e) => {
    e.preventDefault();
    if (!selected) return;
    const { due } = getTotals(selected);
    const rec = Math.max(0, Number(clearForm.received || 0));
    const disc = Math.max(0, due - rec);
    onClearHisaab(selected.id, rec, disc, clearForm.mode, clearForm.date);
    setShowClearModal(false);
  };

  const submitEditLedger = (e) => {
    e.preventDefault();
    if (!selected || !editLedgerState) return;
    onEditLedgerRow(selected.id, editLedgerState.idx, {
      ...editLedgerState.row,
      udhaar: Number(editLedgerState.row.udhaar || 0),
      jama: Number(editLedgerState.row.jama || 0),
    });
    setEditLedgerState(null);
  };

  const totals = selected ? getTotals(selected) : { udhaar: 0, jama: 0, due: 0 };

  const buildReminderMessage = () => {
    if (!selected) return '';
    const upiLine = shopProfile.upiId ? `\nUPI ID: *${shopProfile.upiId}*` : '';
    if (waTemplate === 'overdue') {
      return `Namaste ${selected.name} ji, *${shopProfile.name}* se urgent reminder hai ki aapka *${formatINR(totals.due)}* payment kaafi dino se pending hai. Kripya aaj payment clear karne ka kasht karein.${upiLine}\nDhanyavaad — ${shopProfile.phone}`;
    }
    if (waTemplate === 'cleared') {
      return `Namaste ${selected.name} ji! Aapka *${shopProfile.name}* ke saath hisaab clear ho gaya hai. Aapke bharose aur samay par payment ke liye bahut dhanyavaad! Agle order ke liye hamesha ready hain.`;
    }
    return `Namaste ${selected.name} ji, *${shopProfile.name}* ki taraf se polite reminder hai ki aapka *${formatINR(totals.due)}* balance pending hai. Suvidha anusar payment kar dijiye.${upiLine}\nDhanyavaad!`;
  };

  const handleSaveStatementPdf = async () => {
    if (!selected) return;
    if (window.jjPlastAPI?.saveInvoicePDF) {
      const res = await window.jjPlastAPI.saveInvoicePDF(`Khata_${selected.name.replace(/\s+/g, '_')}.pdf`, 'A4');
      if (res?.ok) onNotify?.(`Party Statement PDF saved!\n${res.path}`, 'success');
    } else {
      window.print();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="no-print lg:col-span-4 bg-white border border-amber-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-stone-900">Parties ({customers.length})</h2>
          <button onClick={openAddParty} className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-extrabold flex items-center gap-1">
            <UserPlus className="w-3.5 h-3.5" /> Add Party
          </button>
        </div>
        <div className="space-y-2 max-h-[68vh] overflow-y-auto">
          {customers.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-8">Abhi koi party add nahi hai.</p>
          ) : customers.map((c) => {
            const t = getTotals(c);
            const m = computePartyMetrics(c, invoices, items, 30);
            return (
              <div key={c.id} onClick={() => setSelectedId(c.id)} className={`cursor-pointer p-3.5 rounded-xl border transition ${selected?.id === c.id ? 'bg-amber-100/80 border-amber-500 shadow-sm' : 'bg-[#FFFDF5] border-amber-200 hover:border-amber-400'}`}>
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-stone-900 truncate">{c.name}</p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-stone-600 mt-0.5">
                      {c.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3 text-sky-600" /> {c.phone}</span>}
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                        m.trustTone === 'red' ? 'bg-red-100 text-red-700' : m.trustTone === 'amber' ? 'bg-amber-200 text-amber-900' : m.trustTone === 'emerald' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'
                      }`}>{m.speedLabel}</span>
                    </div>
                  </div>
                  <p className={`text-sm font-black shrink-0 ${t.due > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{formatINR(t.due)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!selected ? (
        <div className="lg:col-span-8 bg-white border border-dashed border-amber-300 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-sm font-extrabold text-stone-800">Khata Book abhi bilkul clean (₹0) hai</p>
          <p className="text-xs text-stone-500 max-w-sm">Apni pehli Party / School add karke unka Udhaar, Cash Flow, Profit &amp; Payment Speed track karein.</p>
          <button onClick={openAddParty} className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" /> + Add First Party
          </button>
        </div>
      ) : (
        <div className="lg:col-span-8 bg-white border border-amber-200 rounded-2xl p-5 shadow-sm space-y-5">
          {/* Header & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-stone-900">{selected.name}</h2>
                <button onClick={() => openEditParty(selected)} className="no-print p-1 rounded bg-amber-100 text-amber-800 hover:bg-amber-400 hover:text-stone-950" title="Edit Party"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => onDeleteCustomer(selected.id, selected.name)} className="no-print p-1 rounded bg-red-50 text-red-600 hover:bg-red-100" title="Delete Party"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
                {selected.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-sky-600" /> {selected.phone}</span>}
                {(selected.whatsapp || selected.phone) && <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold"><MessageCircle className="w-3.5 h-3.5" /> {selected.whatsapp || selected.phone}</span>}
                {selected.email && <span className="inline-flex items-center gap-1 text-amber-800"><Mail className="w-3.5 h-3.5" /> {selected.email}</span>}
              </div>
            </div>

            <div className="no-print flex flex-wrap gap-1.5">
              <button onClick={openJamaModal} className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1"><Plus className="w-4 h-4" /> Record Jama</button>
              <button onClick={openClearModal} className="px-3 py-2 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 hover:bg-emerald-500 hover:text-white font-extrabold text-xs flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Hisaab Clear</button>
              <button onClick={handleSaveStatementPdf} className="px-3 py-2 rounded-xl bg-purple-100 border border-purple-300 text-purple-900 hover:bg-purple-200 text-xs font-bold flex items-center gap-1"><FileDown className="w-3.5 h-3.5" /> Statement PDF</button>
              <button onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-[#FFFDF5] border border-amber-300 text-stone-800 text-xs font-bold flex items-center gap-1"><Printer className="w-3.5 h-3.5" /> Print</button>
            </div>
          </div>

          {/* PARTY TRUST, PROFIT & PAYMENT SPEED METER */}
          {selectedMetrics && (
            <div className="bg-[#FFFDF5] border-2 border-amber-300 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {selectedMetrics.trustTone === 'red' ? <ShieldAlert className="w-5 h-5 text-red-600" /> : <ShieldCheck className="w-5 h-5 text-emerald-600" />}
                  <h3 className="text-xs font-black uppercase tracking-wider text-stone-900">Party Trust, Profit &amp; Payment Speed Meter</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                    selectedMetrics.trustTone === 'red' ? 'bg-red-100 text-red-700' : selectedMetrics.trustTone === 'amber' ? 'bg-amber-200 text-amber-950' : selectedMetrics.trustTone === 'emerald' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                  }`}>{selectedMetrics.trustLabel}</span>
                </div>
                <div className="no-print flex bg-white border border-amber-200 rounded-xl p-0.5 text-[10px] font-bold">
                  {[
                    { d: 10, l: '10 Days' },
                    { d: 30, l: '1 Month' },
                    { d: 90, l: '3 Months' },
                    { d: 0, l: 'All Time' },
                  ].map((opt) => (
                    <button key={opt.d} onClick={() => setRangeDays(opt.d)} className={`px-2.5 py-1 rounded-lg ${rangeDays === opt.d ? 'bg-amber-400 text-stone-950 font-extrabold' : 'text-stone-600'}`}>
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="bg-white border border-amber-200 rounded-xl p-3">
                  <p className="text-[10px] text-stone-500 font-semibold">Sales ({rangeDays ? `${rangeDays}d` : 'All'})</p>
                  <p className="text-base font-black text-stone-900 mt-0.5">{formatINR(selectedMetrics.totalSale)}</p>
                  <p className="text-[10px] text-stone-500">{selectedMetrics.billCount} bills</p>
                </div>
                <div className="bg-white border border-emerald-200 rounded-xl p-3">
                  <p className="text-[10px] text-emerald-700 font-semibold">Cash / UPI Flow</p>
                  <p className="text-base font-black text-emerald-700 mt-0.5">{formatINR(selectedMetrics.cashFlow)}</p>
                  <p className="text-[10px] text-stone-500">Actual received</p>
                </div>
                <div className="bg-white border border-amber-200 rounded-xl p-3">
                  <p className="text-[10px] text-amber-800 font-semibold flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Est. Profit {adminLocked && <Lock className="w-2.5 h-2.5" />}</p>
                  <p className="text-base font-black text-amber-700 mt-0.5">{adminLocked ? '₹••••' : formatINR(selectedMetrics.estProfit)}</p>
                  <p className="text-[10px] text-stone-500">From this party</p>
                </div>
                <div className="bg-white border border-amber-200 rounded-xl p-3">
                  <p className="text-[10px] text-stone-500 font-semibold flex items-center gap-1"><Clock className="w-3 h-3" /> Payment Speed</p>
                  <p className={`text-sm font-black mt-0.5 ${
                    selectedMetrics.speedTone === 'red' ? 'text-red-600' : selectedMetrics.speedTone === 'amber' ? 'text-amber-700' : 'text-emerald-700'
                  }`}>{selectedMetrics.speedLabel}</p>
                  <p className="text-[10px] text-stone-500">{selectedMetrics.maxPendingDays > 0 ? `Oldest unpaid: ${selectedMetrics.maxPendingDays}d` : 'No overdue bill'}</p>
                </div>
              </div>
            </div>
          )}

          {/* WhatsApp Reminder Template Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-[#FAF3DC] border border-amber-200 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-extrabold text-stone-800">Reminder Template:</span>
              <select value={waTemplate} onChange={(e) => setWaTemplate(e.target.value)} className="bg-white border border-amber-300 rounded-lg px-2.5 py-1 text-xs font-bold text-stone-800">
                <option value="gentle">Polite Payment Reminder</option>
                <option value="overdue">Urgent / Overdue Reminder</option>
                <option value="cleared">Hisaab Clear Thank You</option>
              </select>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={async () => {
                  const ok = await copyTextSafely(buildReminderMessage());
                  if (ok) {
                    setCopiedRem(true);
                    onNotify?.('Reminder copy ho gaya! WhatsApp me paste karein.', 'success');
                    setTimeout(() => setCopiedRem(false), 2200);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-extrabold flex items-center gap-1"
              >
                {copiedRem ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copiedRem ? 'Copied!' : 'Copy Reminder'}
              </button>
              {onShareLiveKhata && (
                <button
                  disabled={sharingKhata}
                  onClick={async () => {
                    setSharingKhata(true);
                    try { await onShareLiveKhata(selected, totals); } finally { setSharingKhata(false); }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold flex items-center gap-1"
                  title="Party ke liye Live Online Khata Statement Link banayein aur Copy karein"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> {sharingKhata ? 'Sharing...' : 'Live Khata Link'}
                </button>
              )}
              {onOpenWaCopy && (
                <button
                  onClick={() => onOpenWaCopy({
                    mode: 'saman',
                    customerId: selected.id,
                    partyName: selected.name,
                    partyPhone: selected.whatsapp || selected.phone || '',
                    oldBalance: totals.due,
                  })}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-stone-900 text-xs font-bold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5 text-amber-700" /> Saman WA
                </button>
              )}
              <button onClick={() => { const res = openWhatsApp(selected.whatsapp || selected.phone, buildReminderMessage()); onNotify?.(res.message, res.ok ? 'info' : 'error'); }} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5" /> Send WhatsApp
              </button>
              <button onClick={() => { if (!selected.email) { openEditParty(selected); onNotify?.('Pehle Party ka Email add karein.', 'info'); return; } openEmail(selected.email, `Account Update — ${shopProfile.name}`, buildReminderMessage().replace(/\*/g, '')); }} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> Send Email
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3.5"><p className="text-[11px] text-stone-500 font-semibold">Total Udhaar</p><p className="text-xl font-black text-stone-900 mt-1">{formatINR(totals.udhaar)}</p></div>
            <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3.5"><p className="text-[11px] text-stone-500 font-semibold">Total Jama</p><p className="text-xl font-black text-emerald-700 mt-1">{formatINR(totals.jama)}</p></div>
            <div className="bg-amber-100 border border-amber-400 rounded-xl p-3.5"><p className="text-[11px] text-amber-900 font-bold">Net Balance Due</p><p className="text-xl font-black text-amber-800 mt-1">{formatINR(totals.due)}</p></div>
          </div>

          {/* Date-Range Statement Filter */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-stone-700">Ledger Entries ({filteredLedger.length})</span>
            <div className="flex items-center gap-1.5">
              <span className="text-stone-500">From:</span>
              <input type="date" value={stmtFrom} onChange={(e) => setStmtFrom(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-lg px-2 py-1 text-xs text-stone-900" />
              <span className="text-stone-500">To:</span>
              <input type="date" value={stmtTo} onChange={(e) => setStmtTo(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-lg px-2 py-1 text-xs text-stone-900" />
              {(stmtFrom || stmtTo) && <button onClick={() => { setStmtFrom(''); setStmtTo(''); }} className="text-amber-800 font-bold underline ml-1">Clear</button>}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="text-stone-500 border-b border-amber-200 bg-[#FFFDF5]"><th className="py-2 px-2">DATE</th><th className="py-2 px-2">PARTICULAR</th><th className="py-2 px-2 text-right">UDHAAR</th><th className="py-2 px-2 text-right">JAMA</th><th className="no-print py-2 px-2 text-right">EDIT / DEL</th></tr></thead>
              <tbody className="divide-y divide-amber-100">
                {filteredLedger.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-stone-500">Is date range me koi ledger entry nahi hai.</td></tr>
                ) : (
                  filteredLedger.map(({ row, origIdx }) => (
                    <tr key={origIdx} className="hover:bg-amber-50/50">
                      <td className="py-3 px-2 text-stone-500">{row.date}</td>
                      <td className="py-3 px-2 text-stone-900 font-medium">{row.particular}</td>
                      <td className="py-3 px-2 text-right text-red-600 font-bold">{row.udhaar > 0 ? formatINR(row.udhaar) : '—'}</td>
                      <td className="py-3 px-2 text-right text-emerald-700 font-bold">{row.jama > 0 ? formatINR(row.jama) : '—'}</td>
                      <td className="no-print py-3 px-2 text-right space-x-1.5 whitespace-nowrap">
                        <button onClick={() => setEditLedgerState({ idx: origIdx, row: { ...row } })} className="p-1 rounded bg-amber-100 text-amber-800 hover:bg-amber-400 inline-flex"><Pencil className="w-3 h-3" /></button>
                        <button onClick={() => onDeleteLedgerRow(selected.id, origIdx)} className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 inline-flex"><Trash2 className="w-3 h-3" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Party Modal */}
      {showPartyModal && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handlePartySubmit} className="bg-white border-2 border-amber-400 rounded-2xl p-6 w-full max-w-md space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-extrabold text-stone-900">{editingPartyId ? 'Edit Party Details' : 'Add New Party / School'}</h3>
              <button type="button" onClick={() => setShowPartyModal(false)}><X className="w-5 h-5 text-stone-500" /></button>
            </div>
            <div className="relative"><User className="w-4 h-4 text-amber-600 absolute left-3 top-2.5" /><input autoFocus required placeholder="Party / School Name" value={partyForm.name} onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-sm text-stone-900" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative"><Phone className="w-3.5 h-3.5 text-sky-600 absolute left-3 top-2.5" /><input placeholder="Mobile Number" value={partyForm.phone} onChange={(e) => { const v = e.target.value; setPartyForm((f) => ({ ...f, phone: v, whatsapp: !f.whatsapp || f.whatsapp === f.phone ? v : f.whatsapp })); }} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
              <div className="relative"><MessageCircle className="w-3.5 h-3.5 text-emerald-600 absolute left-3 top-2.5" /><input placeholder="WhatsApp Number" value={partyForm.whatsapp} onChange={(e) => setPartyForm({ ...partyForm, whatsapp: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
            </div>
            <div className="relative"><Mail className="w-3.5 h-3.5 text-amber-600 absolute left-3 top-2.5" /><input type="email" placeholder="Email Address (Optional)" value={partyForm.email} onChange={(e) => setPartyForm({ ...partyForm, email: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" /></div>
            <input placeholder="State (e.g. Madhya Pradesh)" value={partyForm.state} onChange={(e) => setPartyForm({ ...partyForm, state: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <div className="grid grid-cols-2 gap-2">
              <div className="relative"><Tag className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-2.5" /><select value={partyForm.type} onChange={(e) => setPartyForm({ ...partyForm, type: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2 py-2 text-xs text-stone-900"><option>Wholesale</option><option>School</option><option>Retail</option><option>Corporate</option></select></div>
              <div className="relative"><MapPin className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-2.5" /><input placeholder="City / Area" value={partyForm.city} onChange={(e) => setPartyForm({ ...partyForm, city: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-sm">{editingPartyId ? 'Save Party Changes' : 'Add Party'}</button>
          </form>
        </div>
      )}

      {/* Jama Modal */}
      {showJamaModal && selected && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={submitJama} className="bg-white border-2 border-amber-400 rounded-2xl p-6 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex justify-between items-center"><h3 className="text-sm font-extrabold text-stone-900">Record Payment Received (Jama)</h3><button type="button" onClick={() => setShowJamaModal(false)}><X className="w-4 h-4 text-stone-500" /></button></div>
            <p className="text-xs text-stone-600">Party: <strong>{selected.name}</strong> (Due: <strong className="text-amber-700">{formatINR(totals.due)}</strong>)</p>
            <input autoFocus required type="number" min="1" placeholder="Amount Received (₹)" value={jamaForm.amount} onChange={(e) => setJamaForm({ ...jamaForm, amount: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-sm text-emerald-700 font-extrabold" />
            <div className="grid grid-cols-2 gap-2">
              <select value={jamaForm.mode} onChange={(e) => setJamaForm({ ...jamaForm, mode: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold"><option>UPI</option><option>Cash</option><option>Bank</option></select>
              <input type="date" value={jamaForm.date} onChange={(e) => setJamaForm({ ...jamaForm, date: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900" />
            </div>
            <input placeholder="Note / Reference (Optional)" value={jamaForm.note} onChange={(e) => setJamaForm({ ...jamaForm, note: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs">Save Jama Entry</button>
          </form>
        </div>
      )}

      {/* Hisaab Clear Modal */}
      {showClearModal && selected && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={submitClear} className="bg-white border-2 border-emerald-500 rounded-2xl p-5 w-full max-w-sm max-h-[92vh] overflow-y-auto space-y-3 shadow-2xl">
            <div className="flex justify-between items-center"><h3 className="text-sm font-extrabold text-emerald-800">Hisaab Clear (Full Settlement ₹0)</h3><button type="button" onClick={() => setShowClearModal(false)}><X className="w-4 h-4 text-stone-500" /></button></div>
            <p className="text-xs text-stone-600">Total Pending: <strong className="text-amber-700">{formatINR(totals.due)}</strong></p>
            <div><label className="text-[10px] text-stone-500 block mb-1">Final Cash / UPI Received (₹)</label><input autoFocus required type="number" min="0" value={clearForm.received} onChange={(e) => setClearForm({ ...clearForm, received: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-sm text-emerald-700 font-extrabold" /></div>
            <p className="text-[11px] text-amber-800 font-semibold">Baaki Chhoot / Settlement Discount: <strong>{formatINR(Math.max(0, totals.due - Number(clearForm.received || 0)))}</strong></p>
            <div className="grid grid-cols-2 gap-2">
              <select value={clearForm.mode} onChange={(e) => setClearForm({ ...clearForm, mode: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900"><option>Cash</option><option>UPI</option><option>Bank</option></select>
              <input type="date" value={clearForm.date} onChange={(e) => setClearForm({ ...clearForm, date: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs">Clear Hisaab to ₹0</button>
          </form>
        </div>
      )}

      {/* Edit Ledger Row Modal */}
      {editLedgerState && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={submitEditLedger} className="bg-white border-2 border-amber-400 rounded-2xl p-6 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex justify-between items-center"><h3 className="text-sm font-extrabold text-stone-900">Edit Ledger Entry</h3><button type="button" onClick={() => setEditLedgerState(null)}><X className="w-4 h-4 text-stone-500" /></button></div>
            <input autoFocus required value={editLedgerState.row.particular} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, particular: e.target.value } }))} placeholder="Particular" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <input type="date" value={editLedgerState.row.date} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, date: e.target.value } }))} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-stone-500">Udhaar (₹)</label><input type="number" value={editLedgerState.row.udhaar} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, udhaar: e.target.value } }))} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-red-600 font-bold" /></div>
              <div><label className="text-[10px] text-stone-500">Jama (₹)</label><input type="number" value={editLedgerState.row.jama} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, jama: e.target.value } }))} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-emerald-700 font-bold" /></div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs">Save Changes</button>
          </form>
        </div>
      )}
    </div>
  );
}
