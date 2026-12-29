import React, { useState } from 'react';
import {
  Plus, MessageCircle, Mail, Phone, MapPin, User, Tag, Building2,
  Printer, UserPlus, Pencil, Trash2, CheckCircle2, X,
} from 'lucide-react';
import { formatINR, openWhatsApp, openEmail } from '../utils/format';

const EMPTY_PARTY = { id: '', name: '', phone: '', whatsapp: '', email: '', gstin: '', state: 'Madhya Pradesh (23)', type: 'Wholesale', city: 'Jabalpur' };

export default function KhataBook({
  shopProfile, customers, onSaveCustomer, onDeleteCustomer,
  onRecordJama, onClearHisaab, onEditLedgerRow, onDeleteLedgerRow, onNotify,
}) {
  const [selectedId, setSelectedId] = useState(customers[0]?.id || '');
  const [showPartyModal, setShowPartyModal] = useState(false);
  const [editingPartyId, setEditingPartyId] = useState(null);
  const [partyForm, setPartyForm] = useState(EMPTY_PARTY);

  // Clean React modals (replacing prompt/alert)
  const [showJamaModal, setShowJamaModal] = useState(false);
  const [jamaForm, setJamaForm] = useState({ amount: '', mode: 'UPI', date: new Date().toISOString().slice(0, 10), note: '' });

  const [showClearModal, setShowClearModal] = useState(false);
  const [clearForm, setClearForm] = useState({ received: '', mode: 'Cash', date: new Date().toISOString().slice(0, 10) });

  const [editLedgerState, setEditLedgerState] = useState(null); // { idx, row }

  const selected = customers.find((c) => c.id === selectedId) || customers[0];

  const getTotals = (cust) => {
    const udhaar = (cust.ledger || []).reduce((s, l) => s + Number(l.udhaar || 0), 0);
    const jama = (cust.ledger || []).reduce((s, l) => s + Number(l.jama || 0), 0);
    return { udhaar, jama, due: Math.max(0, udhaar - jama) };
  };

  const openAddParty = () => {
    setEditingPartyId(null);
    setPartyForm(EMPTY_PARTY);
    setShowPartyModal(true);
  };

  const openEditParty = (cust) => {
    setEditingPartyId(cust.id);
    setPartyForm({
      id: cust.id,
      name: cust.name || '',
      phone: cust.phone || '',
      whatsapp: cust.whatsapp || cust.phone || '',
      email: cust.email || '',
      gstin: cust.gstin || '',
      state: cust.state || 'Madhya Pradesh (23)',
      type: cust.type || 'Wholesale',
      city: cust.city || 'Jabalpur',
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
      gstin: partyForm.gstin.trim().toUpperCase(),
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
    if (due <= 0) {
      onNotify?.('Hisaab pehle se ₹0 clear hai!', 'info');
      return;
    }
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
  const reminderText = selected ? `Namaste ${selected.name}, *${shopProfile.name}* ki taraf se reminder hai ki aapka *${formatINR(totals.due)}* balance pending hai. UPI ID: ${shopProfile.upiId || shopProfile.phone}` : '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="no-print lg:col-span-4 bg-[#141923] border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Parties ({customers.length})</h2>
          <button onClick={openAddParty} className="px-2.5 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black text-xs font-extrabold flex items-center gap-1">
            <UserPlus className="w-3.5 h-3.5" /> Add Party
          </button>
        </div>
        <div className="space-y-2 max-h-[65vh] overflow-y-auto">
          {customers.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">Abhi koi party add nahi hai.</p>
          ) : customers.map((c) => {
            const t = getTotals(c);
            return (
              <div key={c.id} onClick={() => setSelectedId(c.id)} className={`cursor-pointer p-3.5 rounded-xl border transition ${selected?.id === c.id ? 'bg-yellow-400/10 border-yellow-400' : 'bg-[#0D1017] border-slate-800 hover:border-slate-700'}`}>
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{c.name}</p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-400 mt-1">
                      {c.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3 text-sky-400" /> {c.phone}</span>}
                      {c.whatsapp && <span className="inline-flex items-center gap-1 text-emerald-400"><MessageCircle className="w-3 h-3" /> {c.whatsapp}</span>}
                    </div>
                    {c.email && <p className="text-[10px] text-amber-300/80 inline-flex items-center gap-1 mt-0.5 truncate"><Mail className="w-3 h-3 shrink-0" /> {c.email}</p>}
                  </div>
                  <p className={`text-sm font-extrabold shrink-0 ${t.due > 0 ? 'text-yellow-400' : 'text-emerald-400'}`}>{formatINR(t.due)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!selected ? (
        <div className="lg:col-span-8 bg-[#141923] border border-dashed border-slate-700 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-sm font-bold text-slate-200">Khata Book abhi bilkul clean (₹0) hai</p>
          <p className="text-xs text-slate-400 max-w-sm">Apni pehli Party / School add karke unka Udhaar, Jama aur WhatsApp/Email reminders manage karein.</p>
          <button onClick={openAddParty} className="px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" /> + Add First Party
          </button>
        </div>
      ) : (
        <div className="lg:col-span-8 bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">{selected.name}</h2>
                <button onClick={() => openEditParty(selected)} className="no-print p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black" title="Edit Party"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => onDeleteCustomer(selected.id, selected.name)} className="no-print p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20" title="Delete Party"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                {selected.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-sky-400" /> {selected.phone}</span>}
                {(selected.whatsapp || selected.phone) && <span className="inline-flex items-center gap-1 text-emerald-400"><MessageCircle className="w-3.5 h-3.5" /> {selected.whatsapp || selected.phone}</span>}
                {selected.email && <span className="inline-flex items-center gap-1 text-amber-300"><Mail className="w-3.5 h-3.5" /> {selected.email}</span>}
                {selected.gstin && <span className="inline-flex items-center gap-1 font-mono text-slate-300"><Building2 className="w-3.5 h-3.5 text-yellow-400" /> {selected.gstin}</span>}
                {selected.city && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {selected.city}</span>}
              </div>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <button onClick={openJamaModal} className="px-3 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1"><Plus className="w-4 h-4" /> Record Jama</button>
              <button onClick={openClearModal} className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 hover:bg-emerald-500 hover:text-black font-extrabold text-xs flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Hisaab Clear (₹0)</button>
              <button onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-[#0D1017] border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"><Printer className="w-3.5 h-3.5" /> Print</button>
              <button onClick={() => { const res = openWhatsApp(selected.whatsapp || selected.phone, reminderText); if (!res.ok) onNotify?.(res.message, 'error'); }} className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-black text-xs font-bold flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</button>
              <button onClick={() => { if (!selected.email) { openEditParty(selected); onNotify?.('Pehle Party ka Email add karein.', 'info'); return; } openEmail(selected.email, `Payment Reminder — ${shopProfile.name}`, reminderText.replace(/\*/g, '')); }} className="px-3 py-2 rounded-xl bg-blue-500/15 border border-blue-500/40 text-blue-300 hover:bg-blue-500 hover:text-white text-xs font-bold flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email</button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-3.5"><p className="text-[11px] text-slate-400">Total Udhaar</p><p className="text-xl font-extrabold text-white mt-1">{formatINR(totals.udhaar)}</p></div>
            <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-3.5"><p className="text-[11px] text-slate-400">Total Jama</p><p className="text-xl font-extrabold text-emerald-400 mt-1">{formatINR(totals.jama)}</p></div>
            <div className="bg-yellow-400/10 border border-yellow-400/40 rounded-xl p-3.5"><p className="text-[11px] text-yellow-300">Net Balance Due</p><p className="text-xl font-extrabold text-yellow-400 mt-1">{formatINR(totals.due)}</p></div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="text-slate-400 border-b border-slate-800"><th className="pb-2">DATE</th><th className="pb-2">PARTICULAR</th><th className="pb-2 text-right">UDHAAR</th><th className="pb-2 text-right">JAMA</th><th className="no-print pb-2 text-right">EDIT / DEL</th></tr></thead>
              <tbody className="divide-y divide-slate-800/80">
                {(selected.ledger || []).length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">Is party ka abhi koi ledger entry nahi hai.</td></tr>
                ) : (
                  selected.ledger.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-3 text-slate-400">{row.date}</td>
                      <td className="py-3 text-slate-200">{row.particular}</td>
                      <td className="py-3 text-right text-red-400 font-semibold">{row.udhaar > 0 ? formatINR(row.udhaar) : '—'}</td>
                      <td className="py-3 text-right text-emerald-400 font-semibold">{row.jama > 0 ? formatINR(row.jama) : '—'}</td>
                      <td className="no-print py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button onClick={() => setEditLedgerState({ idx, row: { ...row } })} className="p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Pencil className="w-3 h-3" /></button>
                        <button onClick={() => onDeleteLedgerRow(selected.id, idx)} className="p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3 h-3" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Party Modal */}
      {showPartyModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handlePartySubmit} className="bg-[#141923] border border-yellow-400/40 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-yellow-400">{editingPartyId ? 'Edit Party Details' : 'Add New Party / School'}</h3>
              <button type="button" onClick={() => setShowPartyModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="relative">
              <User className="w-4 h-4 text-yellow-400 absolute left-3 top-2.5" />
              <input autoFocus required placeholder="Party / School Name" value={partyForm.name} onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-2.5" />
                <input placeholder="Mobile Number" value={partyForm.phone} onChange={(e) => { const v = e.target.value; setPartyForm((f) => ({ ...f, phone: v, whatsapp: !f.whatsapp || f.whatsapp === f.phone ? v : f.whatsapp })); }} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
              </div>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-2.5" />
                <input placeholder="WhatsApp Number" value={partyForm.whatsapp} onChange={(e) => setPartyForm({ ...partyForm, whatsapp: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
              </div>
            </div>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-2.5" />
              <input type="email" placeholder="Email Address (Optional)" value={partyForm.email} onChange={(e) => setPartyForm({ ...partyForm, email: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input placeholder="Party GSTIN (Optional)" value={partyForm.gstin} onChange={(e) => setPartyForm({ ...partyForm, gstin: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white font-mono uppercase" />
              </div>
              <input placeholder="State (e.g. MP 23)" value={partyForm.state} onChange={(e) => setPartyForm({ ...partyForm, state: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <select value={partyForm.type} onChange={(e) => setPartyForm({ ...partyForm, type: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2 py-2 text-xs text-white">
                  <option>Wholesale</option><option>School</option><option>Retail</option><option>Corporate</option>
                </select>
              </div>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input placeholder="City / Area" value={partyForm.city} onChange={(e) => setPartyForm({ ...partyForm, city: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-sm">
              {editingPartyId ? 'Save Party Changes' : 'Add Party'}
            </button>
          </form>
        </div>
      )}

      {/* Record Jama Modal */}
      {showJamaModal && selected && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={submitJama} className="bg-[#141923] border border-yellow-400/50 rounded-2xl p-6 w-full max-w-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-yellow-400">Record Payment Received (Jama)</h3>
              <button type="button" onClick={() => setShowJamaModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <p className="text-xs text-slate-300">Party: <strong>{selected.name}</strong> (Due: <strong className="text-yellow-400">{formatINR(totals.due)}</strong>)</p>
            <input autoFocus required type="number" min="1" placeholder="Amount Received (₹)" value={jamaForm.amount} onChange={(e) => setJamaForm({ ...jamaForm, amount: e.target.value })} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-sm text-emerald-400 font-bold" />
            <div className="grid grid-cols-2 gap-2">
              <select value={jamaForm.mode} onChange={(e) => setJamaForm({ ...jamaForm, mode: e.target.value })} className="bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                <option>UPI</option><option>Cash</option><option>Bank</option>
              </select>
              <input type="date" value={jamaForm.date} onChange={(e) => setJamaForm({ ...jamaForm, date: e.target.value })} className="bg-[#0D1017] border border-slate-700 rounded-xl px-2 py-2 text-xs text-white" />
            </div>
            <input placeholder="Note / Reference (Optional)" value={jamaForm.note} onChange={(e) => setJamaForm({ ...jamaForm, note: e.target.value })} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs">Save Jama Entry</button>
          </form>
        </div>
      )}

      {/* Hisaab Clear Modal */}
      {showClearModal && selected && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={submitClear} className="bg-[#141923] border border-emerald-400/50 rounded-2xl p-6 w-full max-w-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-emerald-400">Hisaab Clear (Full Settlement ₹0)</h3>
              <button type="button" onClick={() => setShowClearModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <p className="text-xs text-slate-300">Total Pending: <strong className="text-yellow-400">{formatINR(totals.due)}</strong></p>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Final Cash / UPI Received (₹)</label>
              <input autoFocus required type="number" min="0" value={clearForm.received} onChange={(e) => setClearForm({ ...clearForm, received: e.target.value })} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-sm text-emerald-400 font-bold" />
            </div>
            <p className="text-[11px] text-amber-300">Baaki Chhoot / Settlement Discount: <strong>{formatINR(Math.max(0, totals.due - Number(clearForm.received || 0)))}</strong></p>
            <div className="grid grid-cols-2 gap-2">
              <select value={clearForm.mode} onChange={(e) => setClearForm({ ...clearForm, mode: e.target.value })} className="bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                <option>Cash</option><option>UPI</option><option>Bank</option>
              </select>
              <input type="date" value={clearForm.date} onChange={(e) => setClearForm({ ...clearForm, date: e.target.value })} className="bg-[#0D1017] border border-slate-700 rounded-xl px-2 py-2 text-xs text-white" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs">Clear Hisaab to ₹0</button>
          </form>
        </div>
      )}

      {/* Edit Ledger Row Modal */}
      {editLedgerState && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={submitEditLedger} className="bg-[#141923] border border-yellow-400/50 rounded-2xl p-6 w-full max-w-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-yellow-400">Edit Ledger Entry</h3>
              <button type="button" onClick={() => setEditLedgerState(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <input autoFocus required value={editLedgerState.row.particular} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, particular: e.target.value } }))} placeholder="Particular" className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <input type="date" value={editLedgerState.row.date} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, date: e.target.value } }))} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-slate-400">Udhaar (₹)</label><input type="number" value={editLedgerState.row.udhaar} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, udhaar: e.target.value } }))} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-red-400 font-bold" /></div>
              <div><label className="text-[10px] text-slate-400">Jama (₹)</label><input type="number" value={editLedgerState.row.jama} onChange={(e) => setEditLedgerState((s) => ({ ...s, row: { ...s.row, jama: e.target.value } }))} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-emerald-400 font-bold" /></div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs">Save Changes</button>
          </form>
        </div>
      )}
    </div>
  );
}
