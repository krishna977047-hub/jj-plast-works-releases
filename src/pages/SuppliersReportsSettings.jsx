import React, { useState } from 'react';
import {
  Plus, Download, Upload, ShieldCheck, FileSpreadsheet, Pencil, Trash2, Save, QrCode, RefreshCw,
  Building2, Tag, User, Phone, MessageCircle, Mail, MapPin, Clock, FileText, Package, FolderOpen,
  Lock, Unlock, X, UserPlus, Wallet, Volume2, Stamp, Cloud, CloudOff, Copy, CheckCircle2, LogOut, Smartphone,
} from 'lucide-react';
import { formatINR, exportToCSV, getDynamicUpiQrUrl } from '../utils/format';
import { speakHindi } from '../utils/voice';
import { parseFirebaseConfigInput, compressImageFile, FIRESTORE_RULES_SNIPPET, detectDeviceLabel, hasBuiltInFirebaseConfig, DEFAULT_SYNC_EMAIL, DEFAULT_PORTAL_URL } from '../utils/cloudSync';

const EMPTY_SUPPLIER = { id: '', name: '', phone: '', whatsapp: '', email: '', city: 'Jabalpur' };

export function SuppliersExpenses({
  expenses, suppliers, items,
  onSaveExpense, onDeleteExpense,
  onRecordSupplierPurchase, onSaveSupplier, onDeleteSupplier, onPaySupplier,
}) {
  const [subTab, setSubTab] = useState('purchase'); // 'purchase' | 'khata'

  // Expense / Stock-In Purchase Form
  const [entryType, setEntryType] = useState('stock'); // 'stock' | 'expense'
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Transport');
  const [mode, setMode] = useState('UPI');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  // Stock-In Purchase specific fields
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || 'DIRECT');
  const [itemId, setItemId] = useState(items[0]?.id || '');
  const [qty, setQty] = useState('10');
  const [unitCost, setUnitCost] = useState('');
  const [paidNow, setPaidNow] = useState('');

  // Supplier Khata state
  const [selectedSupId, setSelectedSupId] = useState(suppliers[0]?.id || '');
  const [showSupModal, setShowSupModal] = useState(false);
  const [editingSupId, setEditingSupId] = useState(null);
  const [supForm, setSupForm] = useState(EMPTY_SUPPLIER);

  // Pay Supplier Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', mode: 'UPI', date: new Date().toISOString().slice(0, 10), note: '' });

  const selectedSup = suppliers.find((s) => s.id === selectedSupId) || suppliers[0];
  const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  const getSupTotals = (sup) => {
    const billed = (sup.ledger || []).reduce((s, l) => s + Number(l.billed || 0), 0);
    const paid = (sup.ledger || []).reduce((s, l) => s + Number(l.paid || 0), 0);
    return { billed, paid, payable: Math.max(0, billed - paid) };
  };

  const handleSelectStockItem = (id) => {
    setItemId(id);
    const found = items.find((i) => i.id === id);
    if (found) setUnitCost(String(found.purchase || ''));
  };

  const handleExpenseSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !amount) return;
    onSaveExpense({
      id: editingId || `EXP-${Date.now().toString().slice(-4)}`,
      date, title: title.trim(), category, amount: Number(amount), mode,
    }, !!editingId);
    setEditingId(null); setTitle(''); setAmount('');
  };

  const handleStockPurchaseSubmit = (e) => {
    e.preventDefault();
    const q = Number(qty || 0);
    const rate = Number(unitCost || 0);
    if (!itemId || q <= 0 || rate <= 0) return;
    const total = q * rate;
    const paid = mode === 'Udhaar' ? 0 : (paidNow !== '' ? Math.min(total, Math.max(0, Number(paidNow))) : total);
    onRecordSupplierPurchase({
      date,
      supplierId: supplierId === 'DIRECT' ? null : supplierId,
      itemId,
      qty: q,
      unitCost: rate,
      total,
      paid,
      mode,
    });
    setQty('10');
    setPaidNow('');
  };

  const startEditExp = (ex) => {
    setEntryType('expense');
    setEditingId(ex.id);
    setTitle(ex.title);
    setAmount(String(ex.amount));
    setCategory(ex.category);
    setMode(ex.mode);
    setDate(ex.date);
  };

  const openAddSup = () => { setEditingSupId(null); setSupForm(EMPTY_SUPPLIER); setShowSupModal(true); };
  const openEditSup = (sup) => { setEditingSupId(sup.id); setSupForm({ whatsapp: sup.phone || '', ...sup }); setShowSupModal(true); };

  const handleSupSubmit = (e) => {
    e.preventDefault();
    if (!supForm.name.trim()) return;
    const existing = editingSupId ? suppliers.find((s) => s.id === editingSupId) : null;
    const id = editingSupId || `SUP-${Date.now()}`;
    onSaveSupplier({
      id,
      name: supForm.name.trim(),
      phone: supForm.phone.trim(),
      whatsapp: supForm.whatsapp.trim() || supForm.phone.trim(),
      email: supForm.email.trim(),
      city: supForm.city.trim() || 'Jabalpur',
      ledger: existing?.ledger || [],
    }, !!editingSupId);
    setSelectedSupId(id);
    setShowSupModal(false);
  };

  const handlePaySubmit = (e) => {
    e.preventDefault();
    const amt = Number(payForm.amount || 0);
    if (!selectedSup || amt <= 0) return;
    onPaySupplier(selectedSup.id, amt, payForm.mode, payForm.date, payForm.note.trim());
    setShowPayModal(false);
    setPayForm({ amount: '', mode: 'UPI', date: new Date().toISOString().slice(0, 10), note: '' });
  };

  const stockTotal = Number(qty || 0) * Number(unitCost || 0);

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setSubTab('purchase')} className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${subTab === 'purchase' ? 'bg-amber-400 text-black' : 'bg-white shadow-sm border border-amber-200 text-stone-700'}`}>
          <Package className="w-4 h-4" /> Stock-In Purchase &amp; Expenses
        </button>
        <button onClick={() => setSubTab('khata')} className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${subTab === 'khata' ? 'bg-amber-400 text-black' : 'bg-white shadow-sm border border-amber-200 text-stone-700'}`}>
          <Wallet className="w-4 h-4" /> Supplier Khata ({suppliers.length})
        </button>
      </div>

      {subTab === 'purchase' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white shadow-sm border border-amber-200 rounded-2xl p-5 space-y-3 h-fit">
            <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-1 flex">
              <button type="button" onClick={() => setEntryType('stock')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${entryType === 'stock' ? 'bg-amber-400 text-black' : 'text-stone-500'}`}>Stock-In Purchase</button>
              <button type="button" onClick={() => setEntryType('expense')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${entryType === 'expense' ? 'bg-amber-400 text-black' : 'text-stone-500'}`}>Shop Expense</button>
            </div>

            {entryType === 'stock' ? (
              <form onSubmit={handleStockPurchaseSubmit} className="space-y-3">
                <h2 className="text-sm font-bold text-amber-700">Supplier Purchase (Auto +Stock)</h2>
                <p className="text-[11px] text-stone-500">Entry save hote hi Inventory me stock apne aap badh jayega!</p>
                <div>
                  <label className="text-[10px] text-stone-500 block mb-1">Supplier</label>
                  <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                    <option value="DIRECT">Direct / Cash Market Purchase</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-stone-500 block mb-1">Inventory Item</label>
                  <select required value={itemId} onChange={(e) => handleSelectStockItem(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                    <option value="">-- Select Inventory Item --</option>
                    {items.map((i) => <option key={i.id} value={i.id}>{i.name} (Stock: {i.stock})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="text-[10px] text-stone-500 block mb-1">Qty Purchased</label><input required type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold" /></div>
                  <div><label className="text-[10px] text-stone-500 block mb-1">Purchase Rate (₹)</label><input required type="number" min="1" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="Rate ₹" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-700 font-bold" /></div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={mode} onChange={(e) => setMode(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                    <option>UPI</option><option>Cash</option><option>Bank Transfer</option><option>Udhaar</option>
                  </select>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900" />
                </div>
                {mode !== 'Udhaar' && supplierId !== 'DIRECT' && (
                  <input type="number" placeholder={`Paid Now (blank = full ${stockTotal})`} value={paidNow} onChange={(e) => setPaidNow(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-emerald-700 font-bold" />
                )}
                <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-2.5 flex justify-between text-xs">
                  <span className="text-stone-500">Purchase Total</span>
                  <span className="font-extrabold text-amber-700">{formatINR(stockTotal)}</span>
                </div>
                <button type="submit" disabled={!itemId} className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-black font-extrabold text-xs flex items-center justify-center gap-1">
                  <Plus className="w-4 h-4" /> Save Purchase &amp; Increase Stock
                </button>
              </form>
            ) : (
              <form onSubmit={handleExpenseSubmit} className="space-y-3">
                <h2 className="text-sm font-bold text-amber-700">{editingId ? 'Edit Expense Entry' : 'Add Shop Expense'}</h2>
                <input required placeholder="Description (Rent, Electricity, Tea, Courier...)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
                <div className="grid grid-cols-2 gap-2">
                  <input required type="number" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                    <option>Transport</option><option>Utility</option><option>Staff / Misc</option><option>Supplier Purchase</option>
                  </select>
                  <select value={mode} onChange={(e) => setMode(e.target.value)} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                    <option>Cash</option><option>UPI</option><option>Bank Transfer</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center justify-center gap-1">
                  <Plus className="w-4 h-4" /> {editingId ? 'Update Expense' : 'Save Expense'}
                </button>
                {editingId && (
                  <button type="button" onClick={() => { setEditingId(null); setTitle(''); setAmount(''); }} className="w-full py-2 rounded-xl bg-[#FAF3DC] text-stone-700 text-xs font-bold">Cancel Edit</button>
                )}
              </form>
            )}
          </div>

          <div className="lg:col-span-8 bg-white shadow-sm border border-amber-200 rounded-2xl p-5 space-y-4 overflow-x-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-extrabold text-stone-900">Purchase &amp; Expense Ledger</h2>
              <span className="text-sm font-extrabold text-amber-700">Total: {formatINR(totalExp)}</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-stone-500 border-b border-amber-200">
                  <th className="pb-2">DATE</th><th className="pb-2">DESCRIPTION</th><th className="pb-2">CATEGORY</th><th className="pb-2 text-right">AMOUNT</th><th className="pb-2 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100">
                {expenses.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-stone-500">Abhi koi purchase ya expense entry nahi hai.</td></tr>
                ) : expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 text-stone-500">{ex.date}</td>
                    <td className="py-3 text-stone-900 font-semibold">{ex.title} <span className="text-[10px] text-stone-500">({ex.mode})</span></td>
                    <td className="py-3 text-stone-500">{ex.category}</td>
                    <td className="py-3 text-right font-bold text-red-600">{formatINR(ex.amount)}</td>
                    <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button onClick={() => startEditExp(ex)} className="p-1 rounded bg-[#FAF3DC] text-amber-700 hover:bg-amber-400 hover:text-black inline-flex"><Pencil className="w-3 h-3" /></button>
                      <button onClick={() => onDeleteExpense(ex.id)} className="p-1 rounded bg-[#FAF3DC] text-red-600 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3 h-3" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white shadow-sm border border-amber-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-stone-900">Suppliers ({suppliers.length})</h2>
              <button onClick={openAddSup} className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-black text-xs font-extrabold flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" /> Add Supplier</button>
            </div>
            <div className="space-y-2 max-h-[65vh] overflow-y-auto">
              {suppliers.length === 0 ? (
                <p className="text-xs text-stone-500 text-center py-8">Abhi koi Supplier add nahi hai.</p>
              ) : suppliers.map((s) => {
                const t = getSupTotals(s);
                return (
                  <div key={s.id} onClick={() => setSelectedSupId(s.id)} className={`cursor-pointer p-3.5 rounded-xl border ${selectedSup?.id === s.id ? 'bg-amber-50 border-amber-400' : 'bg-[#FFFDF5] border-amber-200'}`}>
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-stone-900 truncate">{s.name}</p>
                        {s.phone && <p className="text-[11px] text-stone-500 inline-flex items-center gap-1 mt-0.5"><Phone className="w-3 h-3 text-sky-700" /> {s.phone}</p>}
                      </div>
                      <p className={`text-sm font-extrabold shrink-0 ${t.payable > 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatINR(t.payable)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {!selectedSup ? (
            <div className="lg:col-span-8 bg-white shadow-sm border border-dashed border-amber-300 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-3">
              <p className="text-sm font-bold text-stone-800">Supplier Khata abhi khali hai</p>
              <p className="text-xs text-stone-500 max-w-sm">Apne raw material / blank card suppliers add karein taaki har stock purchase ka udhaar aur payment hisaab track rahe.</p>
              <button onClick={openAddSup} className="px-4 py-2.5 rounded-xl bg-amber-400 text-black font-extrabold text-xs">+ Add First Supplier</button>
            </div>
          ) : (
            <div className="lg:col-span-8 bg-white shadow-sm border border-amber-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-stone-900">{selectedSup.name}</h2>
                    <button onClick={() => openEditSup(selectedSup)} className="p-1 rounded bg-[#FAF3DC] text-amber-700 hover:bg-amber-400 hover:text-black"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => onDeleteSupplier(selectedSup.id, selectedSup.name)} className="p-1 rounded bg-[#FAF3DC] text-red-600 hover:bg-red-500/20"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="flex flex-wrap gap-x-4 text-xs text-stone-500 mt-1">
                    {selectedSup.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-sky-700" /> {selectedSup.phone}</span>}
                    {selectedSup.email && <span className="inline-flex items-center gap-1 text-amber-800"><Mail className="w-3.5 h-3.5" /> {selectedSup.email}</span>}
                  </div>
                </div>
                <button onClick={() => setShowPayModal(true)} className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1">
                  <Plus className="w-4 h-4" /> Make Supplier Payment
                </button>
              </div>

              {(() => {
                const t = getSupTotals(selectedSup);
                return (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3.5"><p className="text-[11px] text-stone-500">Total Purchased</p><p className="text-xl font-black text-stone-900 mt-1">{formatINR(t.billed)}</p></div>
                    <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3.5"><p className="text-[11px] text-stone-500">Total Paid</p><p className="text-xl font-extrabold text-emerald-700 mt-1">{formatINR(t.paid)}</p></div>
                    <div className="bg-red-500/10 border border-red-500/35 rounded-xl p-3.5"><p className="text-[11px] text-red-700">Net Payable (Baaki)</p><p className="text-xl font-extrabold text-red-600 mt-1">{formatINR(t.payable)}</p></div>
                  </div>
                );
              })()}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead><tr className="text-stone-500 border-b border-amber-200"><th className="pb-2">DATE</th><th className="pb-2">PARTICULAR</th><th className="pb-2 text-right">PURCHASE (+)</th><th className="pb-2 text-right">PAID (-)</th></tr></thead>
                  <tbody className="divide-y divide-amber-100">
                    {(selectedSup.ledger || []).length === 0 ? (
                      <tr><td colSpan={4} className="py-8 text-center text-stone-500">Is supplier ka abhi koi purchase ya payment nahi hai.</td></tr>
                    ) : selectedSup.ledger.map((row, i) => (
                      <tr key={i}>
                        <td className="py-3 text-stone-500">{row.date}</td>
                        <td className="py-3 text-stone-800">{row.particular}</td>
                        <td className="py-3 text-right text-red-600 font-semibold">{row.billed > 0 ? formatINR(row.billed) : '—'}</td>
                        <td className="py-3 text-right text-emerald-700 font-semibold">{row.paid > 0 ? formatINR(row.paid) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Supplier Add/Edit Modal */}
      {showSupModal && (
        <div className="fixed inset-0 bg-stone-950/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSupSubmit} className="bg-white shadow-sm border border-amber-400 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-amber-700">{editingSupId ? 'Edit Supplier' : 'Add New Supplier'}</h3>
              <button type="button" onClick={() => setShowSupModal(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <div className="relative"><Building2 className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" /><input autoFocus required placeholder="Supplier / Firm Name" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative"><Phone className="w-3.5 h-3.5 text-sky-700 absolute left-3 top-2.5" /><input placeholder="Mobile Number" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2 py-2 text-xs text-stone-900" /></div>
              <div className="relative"><MessageCircle className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-2.5" /><input placeholder="WhatsApp Number" value={supForm.whatsapp} onChange={(e) => setSupForm({ ...supForm, whatsapp: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2 py-2 text-xs text-stone-900" /></div>
            </div>
            <div className="relative"><Mail className="w-3.5 h-3.5 text-amber-600 absolute left-3 top-2.5" /><input type="email" placeholder="Email Address" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" /></div>
            <input placeholder="City" value={supForm.city} onChange={(e) => setSupForm({ ...supForm, city: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs">{editingSupId ? 'Update Supplier' : 'Save Supplier'}</button>
          </form>
        </div>
      )}

      {/* Make Supplier Payment Modal */}
      {showPayModal && selectedSup && (
        <div className="fixed inset-0 bg-stone-950/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handlePaySubmit} className="bg-white shadow-sm border border-amber-400 rounded-2xl p-6 w-full max-w-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-amber-700">Pay Supplier: {selectedSup.name}</h3>
              <button type="button" onClick={() => setShowPayModal(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <input autoFocus required type="number" min="1" placeholder="Amount Paid (₹)" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-sm text-emerald-700 font-bold" />
            <div className="grid grid-cols-2 gap-2">
              <select value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })} className="bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900">
                <option>UPI</option><option>Cash</option><option>Bank Transfer</option>
              </select>
              <input type="date" value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} className="bg-[#FFFDF5] border border-amber-300 rounded-xl px-2 py-2 text-xs text-stone-900" />
            </div>
            <input placeholder="Note / Bill Ref (Optional)" value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs">Save Payment</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function SalesReports({ invoices, expenses, salesReturns = [], onNotify, adminLocked }) {
  const totalSales = invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
  const totalDiscount = invoices.reduce((s, i) => s + Number(i.discount || 0), 0);
  const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalReturns = salesReturns.reduce((s, r) => s + Number(r.totalCredit || 0), 0);

  const cashSales = invoices.reduce((s, i) => {
    if (i.paymentMode === 'Cash') return s + Number(i.grandTotal || 0);
    if (i.paymentMode === 'Partial' && (i.paidMode || 'Cash') === 'Cash') return s + Number(i.paidAmount || 0);
    return s;
  }, 0);
  const upiSales = invoices.reduce((s, i) => {
    if (i.paymentMode === 'UPI') return s + Number(i.grandTotal || 0);
    if (i.paymentMode === 'Partial' && i.paidMode === 'UPI') return s + Number(i.paidAmount || 0);
    return s;
  }, 0);
  const bankSales = invoices.reduce((s, i) => {
    if (i.paymentMode === 'Bank') return s + Number(i.grandTotal || 0);
    if (i.paymentMode === 'Partial' && i.paidMode === 'Bank') return s + Number(i.paidAmount || 0);
    return s;
  }, 0);
  const udhaarSales = invoices.reduce((s, i) => {
    if (i.paymentMode === 'Udhaar') return s + Number(i.grandTotal || 0);
    if (i.paymentMode === 'Partial') return s + Math.max(0, Number(i.grandTotal || 0) - Number(i.paidAmount || 0));
    return s;
  }, 0);

  const handleExport = () => {
    const res = exportToCSV('JJ-Plast-Sales-Register.csv', invoices.map((i) => ({
      BillNo: i.id,
      Date: i.date,
      PartyName: i.customerName,
      Mobile: i.customerPhone || '',
      ItemsCount: (i.items || []).length,
      Subtotal: Number(i.subtotal || i.grandTotal || 0),
      Discount: Number(i.discount || 0),
      NetTotal: Number(i.grandTotal || 0),
      PaymentMode: i.paymentMode,
      Status: i.status,
    })));
    onNotify?.(res.message, res.ok ? 'success' : 'error');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Total Sales ({invoices.length} Bills)</p>
          <p className="text-xl font-black text-stone-900 mt-1">{formatINR(totalSales)}</p>
        </div>
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Cash Sales</p>
          <p className="text-xl font-extrabold text-amber-700 mt-1">{formatINR(cashSales)}</p>
        </div>
        <div className="bg-white shadow-sm border border-emerald-200 rounded-2xl p-4">
          <p className="text-xs text-emerald-700">UPI / Bank Received</p>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">{formatINR(upiSales + bankSales)}</p>
          <p className="text-[10px] text-stone-500 mt-0.5">UPI: {formatINR(upiSales)} • Bank: {formatINR(bankSales)}</p>
        </div>
        <div className="bg-white shadow-sm border border-amber-300 rounded-2xl p-4">
          <p className="text-xs text-amber-800">Udhaar Billed</p>
          <p className="text-xl font-extrabold text-amber-900 mt-1">{formatINR(udhaarSales)}</p>
          {totalDiscount > 0 && <p className="text-[10px] text-stone-500 mt-0.5">Discounts: {formatINR(totalDiscount)}</p>}
        </div>
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500 flex items-center gap-1">Net Cash Flow {adminLocked && <Lock className="w-3 h-3 text-amber-700" />}</p>
          <p className="text-xl font-extrabold text-stone-900 mt-1">{adminLocked ? '₹••••••' : formatINR(totalSales - totalExp - totalReturns)}</p>
          <p className="text-[10px] text-stone-500 mt-0.5">Exp: {formatINR(totalExp)}</p>
        </div>
      </div>

      <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-stone-900">Complete Sales Register (Excel / CSV)</h2>
          <p className="text-xs text-stone-500">Saare Bills ka clean record download karein — Bill No, Date, Party, Subtotal, Discount, Net Total &amp; Payment Mode</p>
        </div>
        <button onClick={handleExport} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5">
          <FileSpreadsheet className="w-4 h-4" /> Export Sales CSV
        </button>
      </div>

      <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto">
        <h3 className="text-sm font-extrabold text-stone-900 mb-3">All Bills Summary ({invoices.length})</h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-stone-500 border-b border-amber-200 bg-[#FFFDF5]">
              <th className="py-2 px-2">BILL NO</th>
              <th className="py-2 px-2">DATE</th>
              <th className="py-2 px-2">PARTY</th>
              <th className="py-2 px-2">MODE</th>
              <th className="py-2 px-2 text-right">DISCOUNT</th>
              <th className="py-2 px-2 text-right">NET TOTAL</th>
              <th className="py-2 px-2 text-right">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {invoices.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-stone-500">Abhi koi bill record nahi hai.</td></tr>
            ) : invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="py-2.5 px-2 font-mono font-bold text-amber-800">{inv.id}</td>
                <td className="py-2.5 px-2 text-stone-500">{inv.date}</td>
                <td className="py-2.5 px-2 font-semibold text-stone-900">{inv.customerName}</td>
                <td className="py-2.5 px-2 text-stone-700 font-bold">{inv.paymentMode}</td>
                <td className="py-2.5 px-2 text-right text-red-600">{Number(inv.discount || 0) > 0 ? formatINR(inv.discount) : '—'}</td>
                <td className="py-2.5 px-2 text-right font-extrabold text-stone-900">{formatINR(inv.grandTotal)}</td>
                <td className="py-2.5 px-2 text-right">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200 text-amber-950'}`}>{inv.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {salesReturns.length > 0 && (
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto">
          <h3 className="text-sm font-bold text-amber-800 mb-3">Sales Returns / Credit Notes ({salesReturns.length}) — Total: {formatINR(totalReturns)}</h3>
          <table className="w-full text-left text-xs">
            <thead><tr className="text-stone-500 border-b border-amber-200"><th className="pb-2">CREDIT NOTE</th><th className="pb-2">DATE</th><th className="pb-2">ORIG BILL</th><th className="pb-2">PARTY</th><th className="pb-2">MODE</th><th className="pb-2 text-right">CREDIT AMT</th></tr></thead>
            <tbody className="divide-y divide-amber-100">
              {salesReturns.map((sr) => (
                <tr key={sr.id}>
                  <td className="py-2.5 font-mono text-amber-800 font-bold">{sr.id}</td>
                  <td className="py-2.5 text-stone-500">{sr.date}</td>
                  <td className="py-2.5 font-mono text-stone-700">{sr.invoiceId}</td>
                  <td className="py-2.5 text-stone-900 font-semibold">{sr.customerName}</td>
                  <td className="py-2.5 text-stone-700">{sr.refundMode}</td>
                  <td className="py-2.5 text-right font-bold text-red-600">-{formatINR(sr.totalCredit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SettingsBackup({
  shopProfile, onUpdateProfile, fullState, onRestoreState, onResetAllData,
  appInfo, updateStatus, onNotify, adminLocked, onToggleAdminLock, onLockAppNow, cloudProps,
}) {
  const [profile, setProfile] = useState(shopProfile);
  const [updateMsg, setUpdateMsg] = useState('');
  const [newPin, setNewPin] = useState('');
  const [fbConfigText, setFbConfigText] = useState(() => cloudProps?.config ? JSON.stringify(cloudProps.config, null, 2) : '');
  const [cloudEmail, setCloudEmail] = useState(() => DEFAULT_SYNC_EMAIL || '');
  const [cloudPass, setCloudPass] = useState('');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);

  const handleSaveCloudConfig = async () => {
    const parsed = parseFirebaseConfigInput(fbConfigText);
    if (!parsed) {
      onNotify?.('Valid Firebase config paste karein (apiKey, authDomain, projectId hona zaroori hai).', 'error');
      return;
    }
    setCloudBusy(true);
    try {
      await cloudProps?.onSaveConfig?.(parsed);
      setFbConfigText(JSON.stringify(parsed, null, 2));
      onNotify?.('Firebase config save ho gaya! Ab Email & Password se login karein.', 'success');
    } catch (err) {
      onNotify?.(err?.message || 'Config error.', 'error');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCloudAuth = async (isCreate = false) => {
    if (!cloudEmail.trim() || cloudPass.length < 6) {
      onNotify?.('Valid Shop Email aur kam se kam 6 character Password dalein.', 'error');
      return;
    }
    setCloudBusy(true);
    try {
      if (isCreate) await cloudProps?.onSignUp?.(cloudEmail, cloudPass);
      else await cloudProps?.onSignIn?.(cloudEmail, cloudPass);
      setCloudPass('');
    } catch (err) {
      onNotify?.(err?.message || 'Login failed. Details check karein.', 'error');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCopyShareConfig = () => {
    if (!cloudProps?.config) return;
    navigator.clipboard?.writeText(JSON.stringify(cloudProps.config)).then(
      () => onNotify?.('Cloud Config copy ho gaya! WhatsApp par khud ko bhejkar PC #2 / Android APK me paste karein.', 'success'),
      () => onNotify?.('Copy fail hua — box se manually copy kar lein.', 'error')
    );
  };

  const handleQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 520, 0.85);
      setProfile((p) => ({ ...p, upiQrImage: dataUrl }));
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => setProfile((p) => ({ ...p, upiQrImage: ev.target.result }));
      reader.readAsDataURL(file);
    }
  };

  const handleStampUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 520, 0.85);
      setProfile((p) => ({ ...p, stampImage: dataUrl }));
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => setProfile((p) => ({ ...p, stampImage: ev.target.result }));
      reader.readAsDataURL(file);
    }
  };

  const handleBillLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 520, 0.85);
      setProfile((p) => ({ ...p, billLogoImage: dataUrl }));
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => setProfile((p) => ({ ...p, billLogoImage: ev.target.result }));
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const updated = {
      ...profile,
      nextInvoiceNumber: Math.max(1, Number(profile.nextInvoiceNumber || 1)),
      nextQuotationNumber: Math.max(1, Number(profile.nextQuotationNumber || 1)),
    };
    onUpdateProfile(updated);
    if (cloudProps?.user && cloudProps?.onPushProfile) {
      cloudProps.onPushProfile(updated).catch((err) => onNotify?.(err?.message || 'Cloud profile sync error.', 'error'));
    }
    onNotify?.('Shop Profile, Udyam Regn No., Bill Serial & UPI QR save ho gaya!', 'success');
  };

  const handleSavePin = () => {
    const clean = newPin.replace(/\D/g, '');
    if (clean.length < 4) {
      onNotify?.('Kam se kam 4 digits ka numeric PIN dalein (e.g. 1234).', 'error');
      return;
    }
    const updated = { ...profile, adminPin: clean, appLockEnabled: true };
    setProfile(updated);
    onUpdateProfile(updated);
    setNewPin('');
    onNotify?.('PIN & Full App Lock ON ho gaya! Ab app khulte hi PIN mangega.', 'success');
  };

  const handleToggleFullAppLock = () => {
    if (!shopProfile.adminPin) {
      onNotify?.('Pehle 4-digit PIN set karein.', 'error');
      return;
    }
    const next = !shopProfile.appLockEnabled;
    const updated = { ...profile, adminPin: shopProfile.adminPin, appLockEnabled: next };
    setProfile(updated);
    onUpdateProfile(updated);
    onNotify?.(next ? 'Full App Lock ON ho gaya! App khulte hi PIN mangega.' : 'Full App Lock OFF kar diya gaya.', 'info');
  };

  const handleRemovePin = () => {
    const updated = { ...profile, adminPin: '', appLockEnabled: false };
    setProfile(updated);
    onUpdateProfile(updated);
    onNotify?.('Admin PIN aur Full App Lock hata diya gaya hai.', 'info');
  };

  const handleCheckUpdates = async () => {
    if (!window.jjPlastAPI?.checkForUpdates) {
      setUpdateMsg('Auto-update sirf installed Windows .exe app me chalta hai.');
      return;
    }
    const res = await window.jjPlastAPI.checkForUpdates();
    setUpdateMsg(res?.message || '');
  };

  const handleBackup = async () => {
    if (window.jjPlastAPI?.backupDB) {
      const res = await window.jjPlastAPI.backupDB(fullState);
      if (res.ok) onNotify?.(`Backup saved!\n${res.path}`, 'success');
    } else {
      const blob = new Blob([JSON.stringify(fullState, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `JJ-Plast-Backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      URL.revokeObjectURL(url);
      onNotify?.('Backup file download ho gayi!', 'success');
    }
  };

  const handleOpenAutoBackups = async () => {
    if (window.jjPlastAPI?.openAutoBackupFolder) {
      const res = await window.jjPlastAPI.openAutoBackupFolder();
      if (!res?.ok) onNotify?.(res?.error || 'Auto-backup folder nahi khul paya.', 'error');
    } else {
      onNotify?.('Auto-Backup folder Windows desktop .exe app me Documents\\JJ-Plast-AutoBackups me milta hai.', 'info');
    }
  };

  const handleRestore = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.items && parsed.invoices) {
          onRestoreState(parsed);
          onNotify?.('Backup successfully restore ho gaya!', 'success');
        } else {
          onNotify?.('Invalid backup file format.', 'error');
        }
      } catch {
        onNotify?.('Backup file read nahi ho payi.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const previewQr = profile.upiQrImage || getDynamicUpiQrUrl(profile.upiId, profile.name, 0, 'Payment');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <form onSubmit={handleSaveProfile} className="bg-white shadow-sm border border-amber-200 rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold text-amber-700 flex items-center gap-2"><ShieldCheck className="w-5 h-5" /> Shop Profile, Bill Serial &amp; UPI QR</h2>
        <div className="relative"><Building2 className="w-3.5 h-3.5 text-amber-700 absolute left-3 top-2.5" /><input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Shop Name" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" /></div>
        <div className="relative"><Tag className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-2.5" /><input value={profile.tagline} onChange={(e) => setProfile({ ...profile, tagline: e.target.value })} placeholder="Tagline" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" /></div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative"><User className="w-3.5 h-3.5 text-amber-700 absolute left-3 top-2.5" /><input value={profile.adminName} onChange={(e) => setProfile({ ...profile, adminName: e.target.value })} placeholder="Admin Name" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
          <div className="relative"><Phone className="w-3.5 h-3.5 text-sky-700 absolute left-3 top-2.5" /><input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Mobile" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative"><MessageCircle className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-2.5" /><input value={profile.whatsapp || ''} onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })} placeholder="WhatsApp" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
          <div className="relative"><Mail className="w-3.5 h-3.5 text-amber-600 absolute left-3 top-2.5" /><input value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} placeholder="Email" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative"><FileText className="w-3.5 h-3.5 text-amber-700 absolute left-3 top-2.5" /><input value={profile.msmeRegNo || ''} onChange={(e) => setProfile({ ...profile, msmeRegNo: e.target.value })} placeholder="Udyam / MSME Regn No." className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900 font-mono font-bold" /></div>
          <div className="relative"><Clock className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-2.5" /><input value={profile.timings || ''} onChange={(e) => setProfile({ ...profile, timings: e.target.value })} placeholder="Shop Timings" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" /></div>
        </div>
        <div className="relative"><MapPin className="w-3.5 h-3.5 text-amber-700 absolute left-3 top-2.5" /><input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} placeholder="Shop Address" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" /></div>

        {/* MSME Regn No & Bank Details (For Classic JJ Bill Book) */}
        <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2B3058]">Bill Book Header &amp; Bank Details</span>
            <select
              value={profile.defaultBillTemplate || 'executive'}
              onChange={(e) => {
                const v = e.target.value;
                setProfile({ ...profile, defaultBillTemplate: v });
                try { localStorage.setItem('jj_bill_template_pref_v2', v); } catch {}
              }}
              className="bg-white border border-amber-300 rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-stone-900"
            >
              <option value="executive">Default: Royal Gold (Luxury)</option>
              <option value="modern">Default: Swiss Studio (Minimal)</option>
              <option value="classic">Default: Royal Classic (Framed)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-[11px] font-bold text-stone-700 cursor-pointer pt-0.5">
            <input type="checkbox" checked={profile.showBillWatermark !== false} onChange={(e) => setProfile({ ...profile, showBillWatermark: e.target.checked })} className="accent-[#1E2447] w-3.5 h-3.5" />
            Show faint JJ Logo watermark inside Bill Book table
          </label>
          <input value={profile.bankName || ''} onChange={(e) => setProfile({ ...profile, bankName: e.target.value })} placeholder="Bank Name &amp; Branch (e.g. AU Small Finance Bank, Jabalpur)" className="w-full bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs text-stone-900" />
          <div className="grid grid-cols-2 gap-2">
            <input value={profile.bankAccountNo || ''} onChange={(e) => setProfile({ ...profile, bankAccountNo: e.target.value })} placeholder="Bank A/c No." className="bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs font-mono text-stone-900" />
            <input value={profile.bankIfsc || ''} onChange={(e) => setProfile({ ...profile, bankIfsc: e.target.value.toUpperCase() })} placeholder="IFSC Code" className="bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs font-mono uppercase text-stone-900" />
          </div>
          <div className="flex items-center gap-3 pt-1">
            {profile.billLogoImage && <img src={profile.billLogoImage} alt="Bill Logo" className="h-10 max-w-[90px] rounded bg-white p-0.5 border border-amber-300 object-contain" />}
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-[11px] text-stone-800 font-bold">
              <Upload className="w-3 h-3" /> {profile.billLogoImage ? 'Change JJ Logo PNG' : 'Upload JJ Logo PNG (Header + Watermark)'}
              <input type="file" accept="image/*" onChange={handleBillLogoUpload} className="hidden" />
            </label>
            {profile.billLogoImage && (
              <button type="button" onClick={() => setProfile({ ...profile, billLogoImage: '' })} className="text-[10px] text-red-600 hover:underline">Remove</button>
            )}
          </div>
        </div>

        {/* Serial Bill Prefix + Next Number + Bill Heading */}
        <div className="grid grid-cols-3 gap-2 bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
          <div>
            <label className="text-[10px] text-stone-500 block mb-1">Bill Prefix</label>
            <input value={profile.invoicePrefix || 'JJ'} onChange={(e) => setProfile({ ...profile, invoicePrefix: e.target.value.toUpperCase() })} className="w-full bg-white shadow-sm border border-amber-300 rounded-lg px-2 py-1 text-xs text-amber-700 font-mono font-bold" />
          </div>
          <div>
            <label className="text-[10px] text-stone-500 block mb-1">Next Bill No.</label>
            <input type="number" min="1" value={profile.nextInvoiceNumber ?? 1} onChange={(e) => setProfile({ ...profile, nextInvoiceNumber: e.target.value })} className="w-full bg-white shadow-sm border border-amber-300 rounded-lg px-2 py-1 text-xs text-stone-900 font-mono font-bold" />
          </div>
          <div>
            <label className="text-[10px] text-stone-500 block mb-1">Bill Heading</label>
            <select value={profile.billHeading || 'INVOICE'} onChange={(e) => setProfile({ ...profile, billHeading: e.target.value })} className="w-full bg-white shadow-sm border border-amber-300 rounded-lg px-2 py-1 text-xs text-stone-900 font-bold">
              <option value="INVOICE">INVOICE</option>
              <option value="CASH MEMO">CASH MEMO</option>
              <option value="BILL">BILL</option>
            </select>
          </div>
        </div>

        <div className="pt-2 border-t border-amber-200 space-y-2.5">
          <label className="text-xs font-bold text-amber-700 flex items-center gap-1.5"><QrCode className="w-4 h-4" /> UPI ID ya QR Code Image</label>
          <input value={profile.upiId || ''} onChange={(e) => setProfile({ ...profile, upiId: e.target.value })} placeholder="UPI ID (e.g. 9424956677@ybl)" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-800 font-mono" />
          <div className="flex items-center gap-4">
            {previewQr && <img src={previewQr} alt="UPI QR Preview" className="w-20 h-20 rounded-xl bg-white p-1 border border-amber-400 object-contain" />}
            <div className="space-y-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFFDF5] border border-amber-300 hover:border-amber-400 text-xs text-stone-800 font-bold">
                <Upload className="w-3.5 h-3.5" /> Upload Custom QR
                <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
              </label>
              {profile.upiQrImage && (
                <button type="button" onClick={() => setProfile({ ...profile, upiQrImage: '' })} className="block text-[11px] text-red-600 hover:underline">Remove Uploaded QR</button>
              )}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-amber-200 space-y-2">
          <label className="text-xs font-bold text-amber-800 flex items-center gap-1.5"><Stamp className="w-4 h-4" /> Digital Stamp / Signature (Invoice Print Ke Liye)</label>
          <div className="flex items-center gap-3">
            {profile.stampImage && <img src={profile.stampImage} alt="Stamp Preview" className="h-14 max-w-[130px] rounded-lg bg-white p-1 border border-amber-300 object-contain" />}
            <div className="space-y-1">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF5] border border-amber-300 hover:bg-amber-100 text-xs text-stone-800 font-bold">
                <Upload className="w-3.5 h-3.5" /> Upload Stamp / Sign PNG
                <input type="file" accept="image/*" onChange={handleStampUpload} className="hidden" />
              </label>
              {profile.stampImage && (
                <button type="button" onClick={() => setProfile({ ...profile, stampImage: '' })} className="block text-[11px] text-red-600 hover:underline">Remove Stamp</button>
              )}
            </div>
          </div>
          <input value={profile.defaultBillNote || ''} onChange={(e) => setProfile({ ...profile, defaultBillNote: e.target.value })} placeholder="Default Bill Terms / Delivery Note" className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
        </div>

        <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1.5">
          <Save className="w-4 h-4" /> Save Profile, Stamp, Voice &amp; UPI QR
        </button>
      </form>

      <div className="space-y-4">
        {/* Multi-Device Cloud Sync (PC #1 + PC #2 + Android APK) */}
        <div className="bg-white shadow-sm border-2 border-emerald-400 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-emerald-900 flex items-center gap-1.5">
              {cloudProps?.status === 'synced' ? <Cloud className="w-4 h-4 text-emerald-600" /> : <CloudOff className="w-4 h-4 text-stone-500" />}
              Cloud Live Sync (PC #1 + PC #2 + Android APK)
            </h2>
            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-extrabold ${
              cloudProps?.status === 'synced'
                ? 'bg-emerald-100 text-emerald-800'
                : cloudProps?.status === 'syncing'
                  ? 'bg-amber-100 text-amber-900'
                  : cloudProps?.status === 'error'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-stone-100 text-stone-600'
            }`}>
              {cloudProps?.status === 'synced' ? 'LIVE SYNCED' : cloudProps?.status === 'syncing' ? 'SYNCING...' : cloudProps?.status === 'error' ? 'SYNC ERROR' : (cloudProps?.config ? 'LOGGED OUT' : 'SETUP PENDING')}
            </span>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">
            Kahin se bhi <strong>Android APK</strong> ya <strong>Dusre PC</strong> se entry karein — saare devices apne aap real-time update ho jayenge. Device: <strong className="text-stone-900">{detectDeviceLabel()}</strong>
          </p>

          {/* Step 1: Firebase Config */}
          <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-stone-700 flex items-center gap-1.5">
                Step 1: Firebase Config
                {hasBuiltInFirebaseConfig() && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold normal-case">
                    Auto-Saved in App
                  </span>
                )}
              </span>
              <button type="button" onClick={() => setShowRules((v) => !v)} className="text-[10px] text-emerald-700 font-bold hover:underline">
                {showRules ? 'Hide Rules' : 'Firestore Rules'}
              </button>
            </div>
            <textarea
              rows={3}
              value={fbConfigText}
              onChange={(e) => setFbConfigText(e.target.value)}
              placeholder='Paste Firebase firebaseConfig JSON ya JS code snippet yahan...'
              className="w-full bg-white border border-amber-200 rounded-lg p-2 text-[10.5px] font-mono text-stone-800 outline-none focus:border-emerald-500"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={cloudBusy} onClick={handleSaveCloudConfig} className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs">
                Save Firebase Config
              </button>
              {cloudProps?.config && (
                <button type="button" onClick={handleCopyShareConfig} className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-stone-800 font-bold text-xs flex items-center gap-1">
                  <Copy className="w-3 h-3" /> Copy for PC #2 / Phone
                </button>
              )}
            </div>
            {showRules && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] text-stone-600">Firebase Console → Firestore Database → Rules me paste karke Publish karein (Live Share Links ke liye zaroori):</p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(FIRESTORE_RULES_SNIPPET).then(
                        () => onNotify?.('Updated Firestore Rules copy ho gayi! Firebase Console me Publish karein.', 'success'),
                        () => {}
                      );
                    }}
                    className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-extrabold shrink-0 flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy Rules
                  </button>
                </div>
                <pre className="bg-stone-900 text-amber-200 p-2 rounded-lg text-[9.5px] overflow-x-auto">{FIRESTORE_RULES_SNIPPET}</pre>
              </div>
            )}
          </div>

          {/* Step 2: Login / Connected Panel */}
          {cloudProps?.user ? (
            <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-extrabold text-emerald-900 flex items-center gap-1 truncate"><CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {cloudProps.user.email}</p>
                  <p className="text-[10px] text-emerald-800 mt-0.5">{cloudProps.message || 'Real-time 2-way sync active hai.'}</p>
                </div>
                <button type="button" onClick={() => cloudProps?.onSignOut?.()} className="px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 font-bold text-[11px] flex items-center gap-1 shrink-0">
                  <LogOut className="w-3 h-3" /> Logout
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={cloudBusy} onClick={async () => { setCloudBusy(true); try { await cloudProps?.onUploadLocal?.(); } finally { setCloudBusy(false); } }} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px]">
                  Upload This Device Data → Cloud
                </button>
                <button type="button" disabled={cloudBusy} onClick={async () => { setCloudBusy(true); try { await cloudProps?.onPullCloud?.(); } finally { setCloudBusy(false); } }} className="px-3 py-1.5 rounded-lg bg-white border border-emerald-400 text-emerald-900 font-extrabold text-[11px] flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> Pull From Cloud
                </button>
              </div>
              <p className="text-[10px] text-stone-600">
                Pehli baar <strong>PC #1</strong> se <em>Upload This Device Data</em> dabayein. Phir <strong>PC #2</strong> aur <strong>Android APK</strong> me sirf same Email/Password se Login karein — saara data apne aap aa jayega!
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => { e.preventDefault(); handleCloudAuth(false); }}
              className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 space-y-2"
            >
              <span className="text-[10px] font-black uppercase text-stone-700 block">Step 2: Shop Login (1-Tap Autofill Ready)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="email" name="username" autoComplete="username" value={cloudEmail} onChange={(e) => setCloudEmail(e.target.value)} placeholder="Shop Sync Email" className="bg-white border border-amber-200 rounded-lg px-2.5 py-2 text-xs text-stone-900" />
                <input type="password" name="password" autoComplete="current-password" value={cloudPass} onChange={(e) => setCloudPass(e.target.value)} placeholder="Password (6+ chars)" className="bg-white border border-amber-200 rounded-lg px-2.5 py-2 text-xs text-stone-900" />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={cloudBusy || !cloudProps?.config} className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs">
                  Login &amp; Sync
                </button>
                <button type="button" disabled={cloudBusy || !cloudProps?.config} onClick={() => handleCloudAuth(true)} className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-extrabold text-xs">
                  Create Shop Account (1st Time)
                </button>
              </div>
              {cloudProps?.message && <p className="text-[10px] text-amber-800 font-semibold">{cloudProps.message}</p>}
            </form>
          )}

          {/* ADDON 2 (FREE): Auto Cloud Backup Snapshots (Last 7 Days) */}
          {cloudProps?.user && (
            <div className="bg-[#FFFDF5] border border-emerald-300 rounded-xl p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black text-emerald-900">Auto Daily Cloud Backup (Last 7 Days — Free)</p>
                  <p className="text-[10px] text-stone-600">Har din apne aap cloud restore point save hota hai. PC/Phone kharab hone par 1-click restore karein.</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={backupBusy}
                    onClick={async () => {
                      setBackupBusy(true);
                      try { await cloudProps?.onSaveCloudSnapshot?.(); } finally { setBackupBusy(false); }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] flex items-center gap-1"
                  >
                    <Upload className="w-3 h-3" /> {backupBusy ? 'Saving...' : 'Backup Now'}
                  </button>
                  <button
                    type="button"
                    disabled={backupBusy}
                    onClick={async () => {
                      setBackupBusy(true);
                      try { await cloudProps?.onRefreshCloudBackups?.(); } finally { setBackupBusy(false); }
                    }}
                    className="px-2 py-1.5 rounded-lg bg-white border border-amber-300 text-stone-700 font-bold text-[11px]"
                    title="Refresh Cloud Backups"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {(cloudProps?.cloudBackups || []).length === 0 ? (
                <p className="text-[10px] text-stone-500 italic">Abhi koi cloud snapshot nahi bana hai — upar "Backup Now" dabayein.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {(cloudProps.cloudBackups || []).map((bk) => (
                    <div key={bk.id} className="bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <div className="min-w-0">
                        <p className="font-extrabold text-stone-900">
                          {bk.date} <span className="font-normal text-stone-500">({bk.savedTime || 'Auto'})</span>
                        </p>
                        <p className="text-[10px] text-stone-500 truncate">
                          {bk.counts?.bills ?? 0} Bills • {bk.counts?.parties ?? 0} Parties • {bk.device} ({bk.sizeKb || 0} KB)
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={backupBusy}
                        onClick={() => cloudProps?.onRestoreCloudSnapshot?.(bk.id)}
                        className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-400 border border-amber-300 text-stone-950 font-extrabold text-[10px] shrink-0"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADDON 3 (FREE): Live Customer Share Portal Base URL */}
          <div className="bg-[#FFFDF5] border border-sky-200 rounded-xl p-3 space-y-1.5">
            <p className="text-[10px] font-black uppercase text-sky-900">Free Online Share Portal URL (Bill / Khata / Job Links)</p>
            <input
              value={profile.publicPortalUrl || DEFAULT_PORTAL_URL}
              onChange={(e) => {
                const val = e.target.value;
                setProfile((p) => ({ ...p, publicPortalUrl: val }));
                onUpdateProfile((p) => ({ ...p, publicPortalUrl: val }));
              }}
              placeholder={DEFAULT_PORTAL_URL}
              className="w-full bg-white border border-sky-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-stone-800 outline-none"
            />
            <p className="text-[10px] text-stone-500">
              GitHub Pages (100% Free) par aapka customer portal URL automatic set hai. Bill, Khata ya Job Order me <strong>Live Link</strong> dabate hi link copy ho jayega!
            </p>
          </div>

          <p className="text-[10px] text-stone-500 flex items-center gap-1">
            <Smartphone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            GitHub par tag push karte hi <strong>JJ-Plast-Works-ERP-v{appInfo?.version || '4.0.0'}.apk</strong> automatically compile hokar Releases me milega!
          </p>
        </div>

        {/* Auto Daily Backup + Manual Backup */}
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-stone-900">Auto Daily Backup (15 Days) &amp; Restore</h2>
          <p className="text-xs text-stone-500">Har din ka backup apne aap <span className="font-mono text-emerald-700">Documents\JJ-Plast-AutoBackups</span> me save hota hai.</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleOpenAutoBackups} className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 hover:bg-emerald-500 hover:text-black text-emerald-800 font-bold text-xs flex items-center gap-1.5"><FolderOpen className="w-4 h-4" /> Open Auto-Backup Folder</button>
            <button onClick={handleBackup} className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5"><Download className="w-4 h-4" /> Manual Backup</button>
            <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-[#FFFDF5] border border-amber-300 hover:border-amber-400 text-stone-800 font-bold text-xs flex items-center gap-1.5">
              <Upload className="w-4 h-4" /> Restore
              <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
            </label>
          </div>
          {appInfo?.dataPath && <p className="text-[10px] text-stone-500 font-mono break-all">DB: {appInfo.dataPath}</p>}
        </div>

        {/* Hindi Voice Reminders & Scheduled Notifications */}
        <div className="bg-white border border-amber-300 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-amber-800 flex items-center gap-1.5"><Volume2 className="w-4 h-4" /> Hindi Voice Reminders &amp; Alerts (Offline)</h2>
            <label className="flex items-center gap-1.5 text-xs font-bold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={profile.voiceEnabled !== false}
                onChange={(e) => {
                  const updated = { ...profile, voiceEnabled: e.target.checked };
                  setProfile(updated);
                  onUpdateProfile(updated);
                }}
                className="accent-amber-500 w-4 h-4"
              />
              {profile.voiceEnabled !== false ? 'ON' : 'OFF'}
            </label>
          </div>
          <p className="text-xs text-stone-600">Job delivery, pending udhaar, low stock aur shaam ke galla closing par Hindi me bolkar yaad dilayega.</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-[10px] text-stone-500 font-bold block mb-1">Subah Udhaar/Job Alert Time</label>
              <input type="time" value={profile.morningReminderTime || '11:00'} onChange={(e) => setProfile({ ...profile, morningReminderTime: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-bold" />
            </div>
            <div>
              <label className="text-[10px] text-stone-500 font-bold block mb-1">Shaam Closing Alert Time</label>
              <input type="time" value={profile.eveningClosingTime || '20:00'} onChange={(e) => setProfile({ ...profile, eveningClosingTime: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-1.5 text-xs text-stone-900 font-bold" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <label className="flex items-center gap-1.5 text-xs text-stone-700 font-semibold cursor-pointer">
              <input type="checkbox" checked={profile.voiceOnBillSave !== false} onChange={(e) => setProfile({ ...profile, voiceOnBillSave: e.target.checked })} className="accent-amber-500 w-3.5 h-3.5" />
              Bill save voice
            </label>
            <label className="flex items-center gap-1.5 text-xs text-stone-700 font-semibold cursor-pointer">
              <input type="checkbox" checked={profile.voiceOnMoney !== false} onChange={(e) => setProfile({ ...profile, voiceOnMoney: e.target.checked })} className="accent-amber-500 w-3.5 h-3.5" />
              Jama / Kharch / Delete voice
            </label>
            <label className="flex items-center gap-1.5 text-xs text-stone-700 font-semibold cursor-pointer">
              <input type="checkbox" checked={profile.voiceOnRemoteSync !== false} onChange={(e) => setProfile({ ...profile, voiceOnRemoteSync: e.target.checked })} className="accent-amber-500 w-3.5 h-3.5" />
              Dusre PC / Mobile sync voice
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-stone-500 font-bold">Vol</span>
              <input type="range" min="0.2" max="1" step="0.1" value={profile.voiceVolume ?? 1} onChange={(e) => setProfile({ ...profile, voiceVolume: Number(e.target.value) })} className="w-20 accent-amber-500" />
              <button
                type="button"
                onClick={() => speakHindi('नमस्ते, जे जे प्लास्ट वर्क्स ईआरपी में आपका स्वागत है। हिंदी वॉइस रिमाइंडर सही काम कर रहा है।', { enabled: true, volume: profile.voiceVolume ?? 1 })}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" /> Test Hindi Voice
              </button>
            </div>
          </div>
        </div>

        {/* Admin PIN & Full App Lock */}
        <div className="bg-white shadow-sm border-2 border-sky-400/60 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-sky-800 flex items-center gap-1.5"><Lock className="w-4 h-4" /> App Lock &amp; Admin PIN Safety</h2>
            <div className="flex items-center gap-1.5">
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${shopProfile.appLockEnabled && shopProfile.adminPin ? 'bg-emerald-100 text-emerald-800' : 'bg-[#FAF3DC] text-stone-500'}`}>
                APP LOCK: {shopProfile.appLockEnabled && shopProfile.adminPin ? 'ON' : 'OFF'}
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${shopProfile.adminPin ? (adminLocked ? 'bg-amber-500/20 text-amber-800' : 'bg-emerald-500/20 text-emerald-800') : 'bg-[#FAF3DC] text-stone-500'}`}>
                {shopProfile.adminPin ? (adminLocked ? 'COUNTER LOCKED' : 'UNLOCKED') : 'NO PIN'}
              </span>
            </div>
          </div>
          <p className="text-xs text-stone-600">4-digit PIN set karke <strong>Full App Lock</strong> ON karein — app khulte hi poori screen par PIN lock screen aayegi (Mobile + PC dono par).</p>
          <div className="flex flex-wrap gap-2">
            <input type="password" inputMode="numeric" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value)} placeholder="New 4-digit PIN" className="w-36 bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-amber-700 font-mono" />
            <button type="button" onClick={handleSavePin} className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-extrabold text-xs">{shopProfile.adminPin ? 'Change PIN' : 'Set PIN & Lock'}</button>
            {shopProfile.adminPin && (
              <>
                <button type="button" onClick={handleToggleFullAppLock} className={`px-3 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1 border ${shopProfile.appLockEnabled ? 'bg-emerald-100 border-emerald-400 text-emerald-900' : 'bg-amber-100 border-amber-300 text-amber-900'}`}>
                  <Lock className="w-3.5 h-3.5" /> {shopProfile.appLockEnabled ? 'Full App Lock: ON' : 'Turn ON App Lock'}
                </button>
                {onLockAppNow && (
                  <button type="button" onClick={onLockAppNow} className="px-3 py-2 rounded-xl bg-stone-900 text-amber-300 font-extrabold text-xs flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Lock Screen Now
                  </button>
                )}
                <button type="button" onClick={onToggleAdminLock} className="px-3 py-2 rounded-xl bg-[#FAF3DC] text-amber-800 font-bold text-xs flex items-center gap-1">
                  {adminLocked ? <><Unlock className="w-3.5 h-3.5" /> Counter Unlock</> : <><Lock className="w-3.5 h-3.5" /> Counter Lock</>}
                </button>
                <button type="button" onClick={handleRemovePin} className="px-3 py-2 rounded-xl bg-red-500/15 text-red-600 font-bold text-xs">Remove PIN</button>
              </>
            )}
          </div>
        </div>

        {/* Auto Update */}
        <div className="bg-white shadow-sm border border-amber-300 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-amber-700">App Version &amp; Auto-Update</h2>
            <span className="text-xs font-mono font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">v{appInfo?.version || '3.8.1'}</span>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button onClick={handleCheckUpdates} className="px-4 py-2 rounded-xl bg-[#FFFDF5] border border-amber-300 hover:bg-amber-400 hover:text-black text-amber-700 font-bold text-xs flex items-center gap-1.5 transition">
              <RefreshCw className="w-3.5 h-3.5" /> Check for Updates
            </button>
            {updateStatus?.status === 'downloaded' && (
              <button onClick={() => window.jjPlastAPI?.installUpdate?.()} className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-extrabold text-xs">
                Restart &amp; Install v{updateStatus.version}
              </button>
            )}
          </div>
          {(updateStatus?.message || updateMsg) && <p className="text-xs text-emerald-700 font-medium">{updateStatus?.message || updateMsg}</p>}
        </div>

        {/* Reset All Data */}
        <div className="bg-white shadow-sm border border-red-500/35 rounded-2xl p-5 space-y-2.5">
          <h2 className="text-sm font-bold text-red-600 flex items-center gap-2"><Trash2 className="w-4 h-4" /> Clean Start — Reset All Data to Zero</h2>
          <p className="text-xs text-stone-500">Saare Items, Parties, Bills, Quotations, Suppliers, Job Orders aur Expenses clear (₹0) honge. Shop Profile &amp; UPI QR safe rahega.</p>
          <button type="button" onClick={onResetAllData} className="px-4 py-2 rounded-xl bg-red-500/15 border border-red-500/50 hover:bg-red-500 hover:text-white text-red-600 font-extrabold text-xs flex items-center gap-2 transition">
            <Trash2 className="w-4 h-4" /> Reset All Data to Zero (₹0)
          </button>
        </div>
      </div>
    </div>
  );
}
