import React, { useState } from 'react';
import {
  Plus, Download, Upload, ShieldCheck, FileSpreadsheet, Pencil, Trash2, Save, QrCode, RefreshCw,
  Building2, Tag, User, Phone, MessageCircle, Mail, MapPin, Clock, FileText, Package, FolderOpen,
  Lock, Unlock, X, UserPlus, Wallet,
} from 'lucide-react';
import { formatINR, exportToCSV, getDynamicUpiQrUrl } from '../utils/format';

const EMPTY_SUPPLIER = { id: '', name: '', phone: '', whatsapp: '', email: '', gstin: '', city: 'Jabalpur' };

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
  const openEditSup = (sup) => { setEditingSupId(sup.id); setSupForm({ whatsapp: sup.phone || '', gstin: '', ...sup }); setShowSupModal(true); };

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
      gstin: supForm.gstin.trim().toUpperCase(),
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
        <button onClick={() => setSubTab('purchase')} className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${subTab === 'purchase' ? 'bg-yellow-400 text-black' : 'bg-[#141923] border border-slate-800 text-slate-300'}`}>
          <Package className="w-4 h-4" /> Stock-In Purchase &amp; Expenses
        </button>
        <button onClick={() => setSubTab('khata')} className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${subTab === 'khata' ? 'bg-yellow-400 text-black' : 'bg-[#141923] border border-slate-800 text-slate-300'}`}>
          <Wallet className="w-4 h-4" /> Supplier Khata ({suppliers.length})
        </button>
      </div>

      {subTab === 'purchase' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
            <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-1 flex">
              <button type="button" onClick={() => setEntryType('stock')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${entryType === 'stock' ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>Stock-In Purchase</button>
              <button type="button" onClick={() => setEntryType('expense')} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${entryType === 'expense' ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>Shop Expense</button>
            </div>

            {entryType === 'stock' ? (
              <form onSubmit={handleStockPurchaseSubmit} className="space-y-3">
                <h2 className="text-sm font-bold text-yellow-400">Supplier Purchase (Auto +Stock)</h2>
                <p className="text-[11px] text-slate-400">Entry save hote hi Inventory me stock apne aap badh jayega!</p>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Supplier</label>
                  <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                    <option value="DIRECT">Direct / Cash Market Purchase</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Inventory Item</label>
                  <select required value={itemId} onChange={(e) => handleSelectStockItem(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                    <option value="">-- Select Inventory Item --</option>
                    {items.map((i) => <option key={i.id} value={i.id}>{i.name} (Stock: {i.stock})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="text-[10px] text-slate-400 block mb-1">Qty Purchased</label><input required type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-bold" /></div>
                  <div><label className="text-[10px] text-slate-400 block mb-1">Purchase Rate (₹)</label><input required type="number" min="1" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="Rate ₹" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-yellow-400 font-bold" /></div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={mode} onChange={(e) => setMode(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                    <option>UPI</option><option>Cash</option><option>Bank Transfer</option><option>Udhaar</option>
                  </select>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-2 py-2 text-xs text-white" />
                </div>
                {mode !== 'Udhaar' && supplierId !== 'DIRECT' && (
                  <input type="number" placeholder={`Paid Now (blank = full ${stockTotal})`} value={paidNow} onChange={(e) => setPaidNow(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-emerald-400 font-bold" />
                )}
                <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-2.5 flex justify-between text-xs">
                  <span className="text-slate-400">Purchase Total</span>
                  <span className="font-extrabold text-yellow-400">{formatINR(stockTotal)}</span>
                </div>
                <button type="submit" disabled={!itemId} className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-40 text-black font-extrabold text-xs flex items-center justify-center gap-1">
                  <Plus className="w-4 h-4" /> Save Purchase &amp; Increase Stock
                </button>
              </form>
            ) : (
              <form onSubmit={handleExpenseSubmit} className="space-y-3">
                <h2 className="text-sm font-bold text-yellow-400">{editingId ? 'Edit Expense Entry' : 'Add Shop Expense'}</h2>
                <input required placeholder="Description (Rent, Electricity, Tea, Courier...)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <input required type="number" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-2 py-2 text-xs text-white" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                    <option>Transport</option><option>Utility</option><option>Staff / Misc</option><option>Supplier Purchase</option>
                  </select>
                  <select value={mode} onChange={(e) => setMode(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                    <option>Cash</option><option>UPI</option><option>Bank Transfer</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1">
                  <Plus className="w-4 h-4" /> {editingId ? 'Update Expense' : 'Save Expense'}
                </button>
                {editingId && (
                  <button type="button" onClick={() => { setEditingId(null); setTitle(''); setAmount(''); }} className="w-full py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Cancel Edit</button>
                )}
              </form>
            )}
          </div>

          <div className="lg:col-span-8 bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-4 overflow-x-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-bold text-white">Purchase &amp; Expense Ledger</h2>
              <span className="text-sm font-extrabold text-yellow-400">Total: {formatINR(totalExp)}</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800">
                  <th className="pb-2">DATE</th><th className="pb-2">DESCRIPTION</th><th className="pb-2">CATEGORY</th><th className="pb-2 text-right">AMOUNT</th><th className="pb-2 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {expenses.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">Abhi koi purchase ya expense entry nahi hai.</td></tr>
                ) : expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 text-slate-400">{ex.date}</td>
                    <td className="py-3 text-slate-100 font-semibold">{ex.title} <span className="text-[10px] text-slate-500">({ex.mode})</span></td>
                    <td className="py-3 text-slate-400">{ex.category}</td>
                    <td className="py-3 text-right font-bold text-red-400">{formatINR(ex.amount)}</td>
                    <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button onClick={() => startEditExp(ex)} className="p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Pencil className="w-3 h-3" /></button>
                      <button onClick={() => onDeleteExpense(ex.id)} className="p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3 h-3" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-[#141923] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Suppliers ({suppliers.length})</h2>
              <button onClick={openAddSup} className="px-2.5 py-1.5 rounded-lg bg-yellow-400 text-black text-xs font-extrabold flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" /> Add Supplier</button>
            </div>
            <div className="space-y-2 max-h-[65vh] overflow-y-auto">
              {suppliers.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">Abhi koi Supplier add nahi hai.</p>
              ) : suppliers.map((s) => {
                const t = getSupTotals(s);
                return (
                  <div key={s.id} onClick={() => setSelectedSupId(s.id)} className={`cursor-pointer p-3.5 rounded-xl border ${selectedSup?.id === s.id ? 'bg-yellow-400/10 border-yellow-400' : 'bg-[#0D1017] border-slate-800'}`}>
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{s.name}</p>
                        {s.phone && <p className="text-[11px] text-slate-400 inline-flex items-center gap-1 mt-0.5"><Phone className="w-3 h-3 text-sky-400" /> {s.phone}</p>}
                      </div>
                      <p className={`text-sm font-extrabold shrink-0 ${t.payable > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{formatINR(t.payable)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {!selectedSup ? (
            <div className="lg:col-span-8 bg-[#141923] border border-dashed border-slate-700 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-3">
              <p className="text-sm font-bold text-slate-200">Supplier Khata abhi khali hai</p>
              <p className="text-xs text-slate-400 max-w-sm">Apne raw material / blank card suppliers add karein taaki har stock purchase ka udhaar aur payment hisaab track rahe.</p>
              <button onClick={openAddSup} className="px-4 py-2.5 rounded-xl bg-yellow-400 text-black font-extrabold text-xs">+ Add First Supplier</button>
            </div>
          ) : (
            <div className="lg:col-span-8 bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-white">{selectedSup.name}</h2>
                    <button onClick={() => openEditSup(selectedSup)} className="p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => onDeleteSupplier(selectedSup.id, selectedSup.name)} className="p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="flex flex-wrap gap-x-4 text-xs text-slate-400 mt-1">
                    {selectedSup.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-sky-400" /> {selectedSup.phone}</span>}
                    {selectedSup.email && <span className="inline-flex items-center gap-1 text-amber-300"><Mail className="w-3.5 h-3.5" /> {selectedSup.email}</span>}
                    {selectedSup.gstin && <span className="font-mono text-slate-300">GSTIN: {selectedSup.gstin}</span>}
                  </div>
                </div>
                <button onClick={() => setShowPayModal(true)} className="px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1">
                  <Plus className="w-4 h-4" /> Make Supplier Payment
                </button>
              </div>

              {(() => {
                const t = getSupTotals(selectedSup);
                return (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-3.5"><p className="text-[11px] text-slate-400">Total Purchased</p><p className="text-xl font-extrabold text-white mt-1">{formatINR(t.billed)}</p></div>
                    <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-3.5"><p className="text-[11px] text-slate-400">Total Paid</p><p className="text-xl font-extrabold text-emerald-400 mt-1">{formatINR(t.paid)}</p></div>
                    <div className="bg-red-500/10 border border-red-500/35 rounded-xl p-3.5"><p className="text-[11px] text-red-300">Net Payable (Baaki)</p><p className="text-xl font-extrabold text-red-400 mt-1">{formatINR(t.payable)}</p></div>
                  </div>
                );
              })()}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead><tr className="text-slate-400 border-b border-slate-800"><th className="pb-2">DATE</th><th className="pb-2">PARTICULAR</th><th className="pb-2 text-right">PURCHASE (+)</th><th className="pb-2 text-right">PAID (-)</th></tr></thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {(selectedSup.ledger || []).length === 0 ? (
                      <tr><td colSpan={4} className="py-8 text-center text-slate-500">Is supplier ka abhi koi purchase ya payment nahi hai.</td></tr>
                    ) : selectedSup.ledger.map((row, i) => (
                      <tr key={i}>
                        <td className="py-3 text-slate-400">{row.date}</td>
                        <td className="py-3 text-slate-200">{row.particular}</td>
                        <td className="py-3 text-right text-red-400 font-semibold">{row.billed > 0 ? formatINR(row.billed) : '—'}</td>
                        <td className="py-3 text-right text-emerald-400 font-semibold">{row.paid > 0 ? formatINR(row.paid) : '—'}</td>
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
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSupSubmit} className="bg-[#141923] border border-yellow-400/50 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-yellow-400">{editingSupId ? 'Edit Supplier' : 'Add New Supplier'}</h3>
              <button type="button" onClick={() => setShowSupModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="relative"><Building2 className="w-4 h-4 text-yellow-400 absolute left-3 top-2.5" /><input autoFocus required placeholder="Supplier / Firm Name" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative"><Phone className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-2.5" /><input placeholder="Mobile Number" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2 py-2 text-xs text-white" /></div>
              <div className="relative"><MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-2.5" /><input placeholder="WhatsApp Number" value={supForm.whatsapp} onChange={(e) => setSupForm({ ...supForm, whatsapp: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2 py-2 text-xs text-white" /></div>
            </div>
            <div className="relative"><Mail className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-2.5" /><input type="email" placeholder="Email Address" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" /></div>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Supplier GSTIN" value={supForm.gstin} onChange={(e) => setSupForm({ ...supForm, gstin: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase" />
              <input placeholder="City" value={supForm.city} onChange={(e) => setSupForm({ ...supForm, city: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs">{editingSupId ? 'Update Supplier' : 'Save Supplier'}</button>
          </form>
        </div>
      )}

      {/* Make Supplier Payment Modal */}
      {showPayModal && selectedSup && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
          <form onSubmit={handlePaySubmit} className="bg-[#141923] border border-yellow-400/50 rounded-2xl p-6 w-full max-w-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-yellow-400">Pay Supplier: {selectedSup.name}</h3>
              <button type="button" onClick={() => setShowPayModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <input autoFocus required type="number" min="1" placeholder="Amount Paid (₹)" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-sm text-emerald-400 font-bold" />
            <div className="grid grid-cols-2 gap-2">
              <select value={payForm.mode} onChange={(e) => setPayForm({ ...payForm, mode: e.target.value })} className="bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
                <option>UPI</option><option>Cash</option><option>Bank Transfer</option>
              </select>
              <input type="date" value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} className="bg-[#0D1017] border border-slate-700 rounded-xl px-2 py-2 text-xs text-white" />
            </div>
            <input placeholder="Note / Bill Ref (Optional)" value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} className="w-full bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs">Save Payment</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function GSTReports({ invoices, expenses, salesReturns = [], onNotify, adminLocked }) {
  const gstInvoices = invoices.filter((i) => i.gstEnabled);
  const totalTaxable = gstInvoices.reduce((s, i) => s + (Number(i.subtotal || 0) - Number(i.discount || 0)), 0);
  const totalCGST = gstInvoices.filter((i) => (i.gstType || 'CGST_SGST') !== 'IGST').reduce((s, i) => s + Number(i.gstAmount || 0) / 2, 0);
  const totalSGST = totalCGST;
  const totalIGST = gstInvoices.filter((i) => i.gstType === 'IGST').reduce((s, i) => s + Number(i.gstAmount || 0), 0);
  const totalRevenue = invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
  const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalReturns = salesReturns.reduce((s, r) => s + Number(r.totalCredit || 0), 0);

  const handleExport = () => {
    const res = exportToCSV('JJ-Plast-GSTR1.csv', invoices.map((i) => {
      const gstAmt = Number(i.gstAmount || 0);
      const isIgst = i.gstType === 'IGST';
      return {
        BillNo: i.id,
        Date: i.date,
        Customer: i.customerName,
        PartyGSTIN: i.customerGstin || '',
        State: i.customerState || '',
        Mobile: i.customerPhone || '',
        HSNCodes: (i.items || []).map((x) => x.hsn).filter(Boolean).join('; '),
        TaxType: i.gstEnabled ? `${isIgst ? 'IGST' : 'CGST+SGST'} ${i.gstRate ?? 18}%` : 'Non-GST',
        TaxableValue: Math.max(0, Number(i.subtotal || 0) - Number(i.discount || 0)),
        CGST: i.gstEnabled && !isIgst ? (gstAmt / 2).toFixed(2) : 0,
        SGST: i.gstEnabled && !isIgst ? (gstAmt / 2).toFixed(2) : 0,
        IGST: i.gstEnabled && isIgst ? gstAmt.toFixed(2) : 0,
        GrandTotal: i.grandTotal,
        PaymentMode: i.paymentMode,
        Status: i.status,
      };
    }));
    onNotify?.(res.message, res.ok ? 'success' : 'error');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">Total Sales</p><p className="text-xl font-extrabold text-white mt-1">{formatINR(totalRevenue)}</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">Taxable Value</p><p className="text-xl font-extrabold text-yellow-400 mt-1">{formatINR(totalTaxable)}</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">CGST + SGST</p><p className="text-xl font-extrabold text-emerald-400 mt-1">{formatINR(totalCGST + totalSGST)}</p><p className="text-[10px] text-slate-400 mt-0.5">{formatINR(totalCGST)} + {formatINR(totalSGST)}</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">IGST (Inter-State)</p><p className="text-xl font-extrabold text-sky-400 mt-1">{formatINR(totalIGST)}</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-400 flex items-center gap-1">Net Cash Flow {adminLocked && <Lock className="w-3 h-3 text-yellow-400" />}</p>
          <p className="text-xl font-extrabold text-yellow-300 mt-1">{adminLocked ? '₹••••••' : formatINR(totalRevenue - totalExp - totalReturns)}</p>
        </div>
      </div>

      <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">GSTR-1 Sales Register (CA Ready)</h2>
          <p className="text-xs text-slate-400">Export CSV with Serial Bill No, Party GSTIN, HSN Codes, CGST, SGST &amp; IGST columns</p>
        </div>
        <button onClick={handleExport} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
          <FileSpreadsheet className="w-4 h-4" /> Export GSTR-1 CSV
        </button>
      </div>

      {salesReturns.length > 0 && (
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5 overflow-x-auto">
          <h3 className="text-sm font-bold text-amber-400 mb-3">Sales Returns / Credit Notes ({salesReturns.length}) — Total: {formatINR(totalReturns)}</h3>
          <table className="w-full text-left text-xs">
            <thead><tr className="text-slate-400 border-b border-slate-800"><th className="pb-2">CREDIT NOTE</th><th className="pb-2">DATE</th><th className="pb-2">ORIG BILL</th><th className="pb-2">PARTY</th><th className="pb-2">MODE</th><th className="pb-2 text-right">CREDIT AMT</th></tr></thead>
            <tbody className="divide-y divide-slate-800/70">
              {salesReturns.map((sr) => (
                <tr key={sr.id}>
                  <td className="py-2.5 font-mono text-amber-400 font-bold">{sr.id}</td>
                  <td className="py-2.5 text-slate-400">{sr.date}</td>
                  <td className="py-2.5 font-mono text-slate-300">{sr.invoiceId}</td>
                  <td className="py-2.5 text-white font-semibold">{sr.customerName}</td>
                  <td className="py-2.5 text-slate-300">{sr.refundMode}</td>
                  <td className="py-2.5 text-right font-bold text-red-400">-{formatINR(sr.totalCredit)}</td>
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
  appInfo, updateStatus, onNotify, adminLocked, onToggleAdminLock,
}) {
  const [profile, setProfile] = useState(shopProfile);
  const [updateMsg, setUpdateMsg] = useState('');
  const [newPin, setNewPin] = useState('');

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setProfile((p) => ({ ...p, upiQrImage: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      defaultGstRate: Number(profile.defaultGstRate ?? 18),
      nextInvoiceNumber: Math.max(1, Number(profile.nextInvoiceNumber || 1)),
      nextQuotationNumber: Math.max(1, Number(profile.nextQuotationNumber || 1)),
    });
    onNotify?.('Shop Profile, Bill Serial Prefix, GST % aur UPI QR save ho gaya!', 'success');
  };

  const handleSavePin = () => {
    const clean = newPin.replace(/\D/g, '');
    if (clean.length < 4) {
      onNotify?.('Kam se kam 4 digits ka numeric PIN dalein (e.g. 1234).', 'error');
      return;
    }
    const updated = { ...profile, adminPin: clean };
    setProfile(updated);
    onUpdateProfile(updated);
    setNewPin('');
    onNotify?.('Admin PIN set ho gaya! Ab upar Lock icon se counter lock/unlock kar sakte hain.', 'success');
  };

  const handleRemovePin = () => {
    const updated = { ...profile, adminPin: '' };
    setProfile(updated);
    onUpdateProfile(updated);
    onNotify?.('Admin PIN lock hata diya gaya hai.', 'info');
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
      onNotify?.('Auto-Backup folder Windows desktop .exe app me Documents\JJ-Plast-AutoBackups me milta hai.', 'info');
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
      <form onSubmit={handleSaveProfile} className="bg-[#141923] border border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold text-yellow-400 flex items-center gap-2"><ShieldCheck className="w-5 h-5" /> Shop Profile, Bill Serial &amp; UPI QR</h2>
        <div className="relative"><Building2 className="w-3.5 h-3.5 text-yellow-400 absolute left-3 top-2.5" /><input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Shop Name" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" /></div>
        <div className="relative"><Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" /><input value={profile.tagline} onChange={(e) => setProfile({ ...profile, tagline: e.target.value })} placeholder="Tagline" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" /></div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative"><User className="w-3.5 h-3.5 text-yellow-400 absolute left-3 top-2.5" /><input value={profile.adminName} onChange={(e) => setProfile({ ...profile, adminName: e.target.value })} placeholder="Admin Name" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" /></div>
          <div className="relative"><Phone className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-2.5" /><input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Mobile" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" /></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative"><MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-2.5" /><input value={profile.whatsapp || ''} onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })} placeholder="WhatsApp" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" /></div>
          <div className="relative"><Mail className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-2.5" /><input value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} placeholder="Email" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" /></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative"><FileText className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" /><input value={profile.gstin || ''} onChange={(e) => setProfile({ ...profile, gstin: e.target.value })} placeholder="Shop GSTIN" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white font-mono" /></div>
          <div className="relative"><Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" /><input value={profile.timings || ''} onChange={(e) => setProfile({ ...profile, timings: e.target.value })} placeholder="Shop Timings" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" /></div>
        </div>
        <div className="relative"><MapPin className="w-3.5 h-3.5 text-yellow-400 absolute left-3 top-2.5" /><input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} placeholder="Shop Address" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" /></div>

        {/* Serial Invoice Prefix + Next Number + Default GST */}
        <div className="grid grid-cols-3 gap-2 bg-[#0D1017] border border-slate-800 rounded-xl p-3">
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Bill Prefix</label>
            <input value={profile.invoicePrefix || 'JJ'} onChange={(e) => setProfile({ ...profile, invoicePrefix: e.target.value.toUpperCase() })} className="w-full bg-[#141923] border border-slate-700 rounded-lg px-2 py-1 text-xs text-yellow-400 font-mono font-bold" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Next Bill No.</label>
            <input type="number" min="1" value={profile.nextInvoiceNumber ?? 1} onChange={(e) => setProfile({ ...profile, nextInvoiceNumber: e.target.value })} className="w-full bg-[#141923] border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-mono font-bold" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Default GST %</label>
            <input type="number" min="0" max="100" value={profile.defaultGstRate ?? 18} onChange={(e) => setProfile({ ...profile, defaultGstRate: e.target.value })} className="w-full bg-[#141923] border border-yellow-400/50 rounded-lg px-2 py-1 text-xs text-yellow-400 font-bold text-center" />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800 space-y-2.5">
          <label className="text-xs font-bold text-yellow-400 flex items-center gap-1.5"><QrCode className="w-4 h-4" /> UPI ID ya QR Code Image</label>
          <input value={profile.upiId || ''} onChange={(e) => setProfile({ ...profile, upiId: e.target.value })} placeholder="UPI ID (e.g. 9424956677@ybl)" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-yellow-300 font-mono" />
          <div className="flex items-center gap-4">
            {previewQr && <img src={previewQr} alt="UPI QR Preview" className="w-20 h-20 rounded-xl bg-white p-1 border border-yellow-400/50 object-contain" />}
            <div className="space-y-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D1017] border border-slate-700 hover:border-yellow-400 text-xs text-slate-200 font-bold">
                <Upload className="w-3.5 h-3.5" /> Upload Custom QR
                <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
              </label>
              {profile.upiQrImage && (
                <button type="button" onClick={() => setProfile({ ...profile, upiQrImage: '' })} className="block text-[11px] text-red-400 hover:underline">Remove Uploaded QR</button>
              )}
            </div>
          </div>
        </div>

        <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1.5">
          <Save className="w-4 h-4" /> Save Profile, Serial &amp; UPI QR
        </button>
      </form>

      <div className="space-y-4">
        {/* Auto Daily Backup + Manual Backup */}
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Auto Daily Backup (15 Days) &amp; Restore</h2>
          <p className="text-xs text-slate-400">Har din ka backup apne aap <span className="font-mono text-emerald-400">Documents\JJ-Plast-AutoBackups</span> me save hota hai.</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleOpenAutoBackups} className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 hover:bg-emerald-500 hover:text-black text-emerald-300 font-bold text-xs flex items-center gap-1.5"><FolderOpen className="w-4 h-4" /> Open Auto-Backup Folder</button>
            <button onClick={handleBackup} className="px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5"><Download className="w-4 h-4" /> Manual Backup</button>
            <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-[#0D1017] border border-slate-700 hover:border-yellow-400 text-slate-200 font-bold text-xs flex items-center gap-1.5">
              <Upload className="w-4 h-4" /> Restore
              <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
            </label>
          </div>
          {appInfo?.dataPath && <p className="text-[10px] text-slate-500 font-mono break-all">DB: {appInfo.dataPath}</p>}
        </div>

        {/* Admin PIN Lock */}
        <div className="bg-[#141923] border border-sky-500/35 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-sky-400 flex items-center gap-1.5"><Lock className="w-4 h-4" /> Admin PIN Lock (Counter Staff Safety)</h2>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${shopProfile.adminPin ? (adminLocked ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300') : 'bg-slate-800 text-slate-400'}`}>
              {shopProfile.adminPin ? (adminLocked ? 'LOCKED' : 'UNLOCKED') : 'OFF'}
            </span>
          </div>
          <p className="text-xs text-slate-400">PIN lock ON karne par Purchase Cost, Net Profit hide ho jayega aur Delete/Reset par 4-digit PIN mangega.</p>
          <div className="flex flex-wrap gap-2">
            <input type="password" inputMode="numeric" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value)} placeholder="New 4-digit PIN" className="w-36 bg-[#0D1017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-yellow-400 font-mono" />
            <button type="button" onClick={handleSavePin} className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-extrabold text-xs">{shopProfile.adminPin ? 'Change PIN' : 'Set PIN'}</button>
            {shopProfile.adminPin && (
              <>
                <button type="button" onClick={onToggleAdminLock} className="px-3 py-2 rounded-xl bg-slate-800 text-yellow-300 font-bold text-xs flex items-center gap-1">
                  {adminLocked ? <><Unlock className="w-3.5 h-3.5" /> Unlock</> : <><Lock className="w-3.5 h-3.5" /> Lock Now</>}
                </button>
                <button type="button" onClick={handleRemovePin} className="px-3 py-2 rounded-xl bg-red-500/15 text-red-400 font-bold text-xs">Remove PIN</button>
              </>
            )}
          </div>
        </div>

        {/* Auto Update */}
        <div className="bg-[#141923] border border-yellow-400/30 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-yellow-400">App Version &amp; Auto-Update</h2>
            <span className="text-xs font-mono font-bold bg-yellow-400/15 text-yellow-300 px-2.5 py-0.5 rounded-full">v{appInfo?.version || '3.6.0'}</span>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button onClick={handleCheckUpdates} className="px-4 py-2 rounded-xl bg-[#0D1017] border border-yellow-400/40 hover:bg-yellow-400 hover:text-black text-yellow-400 font-bold text-xs flex items-center gap-1.5 transition">
              <RefreshCw className="w-3.5 h-3.5" /> Check for Updates
            </button>
            {updateStatus?.status === 'downloaded' && (
              <button onClick={() => window.jjPlastAPI?.installUpdate?.()} className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-extrabold text-xs">
                Restart &amp; Install v{updateStatus.version}
              </button>
            )}
          </div>
          {(updateStatus?.message || updateMsg) && <p className="text-xs text-emerald-400 font-medium">{updateStatus?.message || updateMsg}</p>}
        </div>

        {/* Reset All Data */}
        <div className="bg-[#141923] border border-red-500/35 rounded-2xl p-5 space-y-2.5">
          <h2 className="text-sm font-bold text-red-400 flex items-center gap-2"><Trash2 className="w-4 h-4" /> Clean Start — Reset All Data to Zero</h2>
          <p className="text-xs text-slate-400">Saare Items, Parties, Bills, Quotations, Suppliers, Job Orders aur Expenses clear (₹0) honge. Shop Profile &amp; UPI QR safe rahega.</p>
          <button type="button" onClick={onResetAllData} className="px-4 py-2 rounded-xl bg-red-500/15 border border-red-500/50 hover:bg-red-500 hover:text-white text-red-400 font-extrabold text-xs flex items-center gap-2 transition">
            <Trash2 className="w-4 h-4" /> Reset All Data to Zero (₹0)
          </button>
        </div>
      </div>
    </div>
  );
}
