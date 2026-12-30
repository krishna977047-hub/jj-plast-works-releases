import React, { useState } from 'react';
import {
  Plus, FileSpreadsheet, Sparkles, Trash2, Pencil, CheckSquare, UserPlus,
  Phone, MessageCircle, Mail, User, MapPin, Tag, X, Building2,
} from 'lucide-react';
import { formatINR, exportToCSV } from '../utils/format';

const EMPTY_NEW_PARTY = { name: '', phone: '', whatsapp: '', email: '', gstin: '', state: 'Madhya Pradesh (23)', type: 'Wholesale', city: 'Jabalpur' };

export default function PartyExcelSheet({
  shopProfile, customers, items, partyRates = {},
  onAddCustomer, onAddSheetRow, onEditSheetRow, onDeleteSheetRow, onClearSheetAndBill, onNotify,
}) {
  const [selectedId, setSelectedId] = useState(customers[0]?.id || '');
  const selected = customers.find((c) => c.id === selectedId) || customers[0];

  const [showNewParty, setShowNewParty] = useState(false);
  const [partyForm, setPartyForm] = useState(EMPTY_NEW_PARTY);
  const [editingRow, setEditingRow] = useState(null);
  const [showBillConfirm, setShowBillConfirm] = useState(false);
  const [clearAfterBill, setClearAfterBill] = useState(true);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [itemName, setItemName] = useState('');
  const [itemId, setItemId] = useState('');
  const [hsn, setHsn] = useState('');
  const [unit, setUnit] = useState('Pcs');
  const [qty, setQty] = useState('1');
  const [rate, setRate] = useState('');
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstType, setGstType] = useState('CGST_SGST');
  const [gstRate, setGstRate] = useState(shopProfile.defaultGstRate ?? 18);

  const sheet = selected?.runningSheet || [];

  const talliedMap = {};
  sheet.forEach((row) => {
    const key = `${row.item.trim().toLowerCase()}__${Number(row.rate)}`;
    if (!talliedMap[key]) {
      talliedMap[key] = { id: row.itemId || undefined, hsn: row.hsn || '', name: row.item, unit: row.unit || 'Pcs', qty: 0, rate: Number(row.rate), total: 0 };
    }
    talliedMap[key].qty += Number(row.qty || 0);
    talliedMap[key].total = talliedMap[key].qty * talliedMap[key].rate;
  });
  const talliedItems = Object.values(talliedMap);
  const grandSubtotal = talliedItems.reduce((s, i) => s + i.total, 0);
  const gstAmt = gstEnabled ? Math.round((grandSubtotal * Number(gstRate || 0)) / 100) : 0;
  const grandTotal = grandSubtotal + gstAmt;

  const handleQuickSelectItem = (e) => {
    const val = e.target.value;
    const found = items.find((i) => i.name === val);
    setItemName(val);
    if (found) {
      setItemId(found.id);
      setHsn(found.hsn || '');
      setUnit(found.unit);
      const pMap = selected ? partyRates[selected.id] : null;
      const fixed = pMap ? (pMap[found.id] ?? pMap[found.name.trim().toLowerCase()]) : undefined;
      setRate(String(fixed !== undefined ? fixed : found.wholesale));
    } else {
      setItemId('');
    }
  };

  const handleSaveNewParty = (e) => {
    e.preventDefault();
    if (!partyForm.name.trim()) return;
    const newId = `CUST-${Date.now()}`;
    onAddCustomer({
      id: newId,
      name: partyForm.name.trim(),
      phone: partyForm.phone.trim(),
      whatsapp: partyForm.whatsapp.trim() || partyForm.phone.trim(),
      email: partyForm.email.trim(),
      gstin: partyForm.gstin.trim().toUpperCase(),
      state: partyForm.state.trim() || 'Madhya Pradesh (23)',
      type: partyForm.type || 'Wholesale',
      city: partyForm.city.trim() || 'Jabalpur',
      creditLimit: 50000,
      runningSheet: [],
      ledger: [],
    });
    setSelectedId(newId);
    setPartyForm(EMPTY_NEW_PARTY);
    setShowNewParty(false);
  };

  const handleAddRow = (e) => {
    e.preventDefault();
    if (!selected || !itemName.trim() || !qty || !rate) return;
    onAddSheetRow(selected.id, {
      id: `ROW-${Date.now()}`,
      itemId: itemId || undefined,
      hsn: hsn || '',
      date,
      item: itemName.trim(),
      unit,
      qty: Number(qty),
      rate: Number(rate),
    });
    setItemName('');
    setItemId('');
    setHsn('');
    setQty('1');
    setRate('');
  };

  const handleSaveEditRow = (e) => {
    e.preventDefault();
    if (!selected || !editingRow) return;
    onEditSheetRow(selected.id, editingRow.id, {
      ...editingRow,
      qty: Number(editingRow.qty || 1),
      rate: Number(editingRow.rate || 0),
    });
    setEditingRow(null);
  };

  const confirmGenerateBill = () => {
    if (!selected || talliedItems.length === 0) return;
    const bill = {
      id: null,
      date: new Date().toISOString().slice(0, 10),
      customerId: selected.id,
      customerName: selected.name,
      customerPhone: selected.phone || '',
      customerWhatsapp: selected.whatsapp || selected.phone || '',
      customerEmail: selected.email || '',
      customerGstin: selected.gstin || '',
      customerState: selected.state || 'Madhya Pradesh (23)',
      customerAddress: selected.city || '',
      rateMode: 'Wholesale',
      gstEnabled,
      gstType,
      gstRate: Number(gstRate || 0),
      paymentMode: 'Udhaar',
      paidAmount: 0,
      balanceDue: grandTotal,
      status: 'PENDING',
      items: talliedItems,
      subtotal: grandSubtotal,
      discount: 0,
      gstAmount: gstAmt,
      grandTotal,
    };
    onClearSheetAndBill(selected.id, bill, clearAfterBill);
    setShowBillConfirm(false);
  };

  const liveAmount = Number(qty || 0) * Number(rate || 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-3 bg-white shadow-sm border border-amber-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-amber-700">Party Excel Lists</h2>
          <button onClick={() => setShowNewParty(true)} className="px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-extrabold flex items-center gap-1">
            <UserPlus className="w-3 h-3" /> New
          </button>
        </div>
        <div className="space-y-2 max-h-[70vh] overflow-y-auto">
          {customers.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-8">Abhi koi party add nahi hai.</p>
          ) : customers.map((c) => {
            const rowsCount = (c.runningSheet || []).length;
            const totalAmt = (c.runningSheet || []).reduce((s, r) => s + Number(r.qty) * Number(r.rate), 0);
            const active = selected?.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left p-3 rounded-xl border transition ${active ? 'bg-amber-100 border-amber-400' : 'bg-[#FFFDF5] border-amber-200 hover:border-amber-300'}`}
              >
                <p className="text-xs font-bold text-stone-900 truncate">{c.name}</p>
                {c.phone && <p className="text-[10px] text-stone-500 inline-flex items-center gap-1 mt-0.5"><Phone className="w-2.5 h-2.5 text-sky-700" /> {c.phone}</p>}
                <div className="flex justify-between text-[11px] mt-1">
                  <span className="text-stone-500">{rowsCount} items</span>
                  <span className="text-amber-700 font-bold">{formatINR(totalAmt)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {!selected ? (
        <div className="lg:col-span-9 bg-white shadow-sm border border-dashed border-amber-300 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-sm font-bold text-stone-800">Party Excel Lists abhi khali hain</p>
          <p className="text-xs text-stone-500 max-w-md">Pehle ek Party add karein, phir unki date-wise item entries aur Auto Quantity Tally yahan banayein.</p>
          <button onClick={() => setShowNewParty(true)} className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" /> + Add First Party
          </button>
        </div>
      ) : (
        <div className="lg:col-span-9 space-y-5">
          <form onSubmit={handleAddRow} className="bg-white shadow-sm border border-amber-300 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-stone-900">{selected.name} — Party Excel List</h3>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-stone-500 mt-1">
                  {selected.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3 text-sky-700" /> {selected.phone}</span>}
                  {(selected.whatsapp || selected.phone) && <span className="inline-flex items-center gap-1 text-emerald-700"><MessageCircle className="w-3 h-3" /> {selected.whatsapp || selected.phone}</span>}
                  {selected.email && <span className="inline-flex items-center gap-1 text-amber-800"><Mail className="w-3 h-3" /> {selected.email}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = exportToCSV(`${selected.name.replace(/\s+/g, '_')}_List.csv`, sheet.map((r) => ({ Date: r.date, Item: r.item, Unit: r.unit, Qty: r.qty, Price: r.rate, Amount: r.qty * r.rate })));
                  onNotify?.(res.message, res.ok ? 'success' : 'error');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#FFFDF5] border border-amber-300 text-stone-800 hover:border-amber-400 text-xs font-bold flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" /> Download Excel (.csv)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-2">
                <label className="text-[10px] text-stone-500 block mb-1">Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900" />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[10px] text-stone-500 block mb-1">Item Name</label>
                <input list="inventory-datalist" required placeholder="Type or select item..." value={itemName} onChange={handleQuickSelectItem} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
                <datalist id="inventory-datalist">{items.map((i) => <option key={i.id} value={i.name} />)}</datalist>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] text-stone-500 block mb-1">Qty</label>
                <input required type="number" min="1" placeholder="Qty" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] text-stone-500 block mb-1">Price (₹)</label>
                <input required type="number" placeholder="Price ₹" value={rate} onChange={(e) => setRate(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-amber-700 font-bold" />
              </div>
              <div className="sm:col-span-1">
                <label className="text-[10px] text-stone-500 block mb-1">Amount</label>
                <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs font-extrabold text-emerald-700 text-right truncate">{formatINR(liveAmount)}</div>
              </div>
              <button type="submit" className="sm:col-span-2 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center justify-center gap-1">
                <Plus className="w-4 h-4" /> Add to List
              </button>
            </div>
          </form>

          <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4 overflow-x-auto">
            <h4 className="text-xs font-bold text-stone-500 uppercase mb-3">Date-wise Party List ({sheet.length} Entries)</h4>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-stone-500 border-b border-amber-200 bg-[#FFFDF5]">
                  <th className="py-2.5 px-3">DATE</th>
                  <th className="py-2.5 px-3">ITEM NAME</th>
                  <th className="py-2.5 px-3 text-center">QTY</th>
                  <th className="py-2.5 px-3 text-right">PRICE (₹)</th>
                  <th className="py-2.5 px-3 text-right">AMOUNT (₹)</th>
                  <th className="py-2.5 px-3 text-right">EDIT / DEL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100">
                {sheet.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-stone-500">Abhi koi entry nahi hai. Upar se Date, Item, Qty aur Price daal kar Add karein.</td></tr>
                ) : (
                  sheet.map((row) => (
                    <tr key={row.id} className="hover:bg-amber-50/50">
                      <td className="py-2.5 px-3 text-stone-500">{row.date}</td>
                      <td className="py-2.5 px-3 font-semibold text-stone-900">{row.item}</td>
                      <td className="py-2.5 px-3 text-center font-bold text-stone-900">{row.qty} {row.unit}</td>
                      <td className="py-2.5 px-3 text-right text-stone-700">{formatINR(row.rate)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-amber-700">{formatINR(row.qty * row.rate)}</td>
                      <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                        <button onClick={() => setEditingRow({ ...row })} className="p-1 rounded bg-[#FAF3DC] text-amber-700 hover:bg-amber-400 hover:text-black inline-flex"><Pencil className="w-3 h-3" /></button>
                        <button onClick={() => onDeleteSheetRow(selected.id, row.id)} className="p-1 rounded bg-[#FAF3DC] text-red-600 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3 h-3" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {talliedItems.length > 0 && (
            <div className="bg-gradient-to-br from-amber-100/70 to-white border border-amber-300 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-extrabold text-amber-700 flex items-center gap-1.5"><CheckSquare className="w-4 h-4" /> Auto Quantity Tally (Hisaab Summary)</h4>
                  <p className="text-[11px] text-stone-500">Same items ki quantity apne aap jud gayi hai</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-stone-800 cursor-pointer">
                    <input type="checkbox" checked={gstEnabled} onChange={(e) => setGstEnabled(e.target.checked)} className="accent-yellow-400 w-4 h-4" />
                    Add GST
                  </label>
                  {gstEnabled && (
                    <div className="flex items-center gap-1">
                      <select value={gstType} onChange={(e) => setGstType(e.target.value)} className="bg-[#FFFDF5] border border-amber-300 rounded-lg px-2 py-1 text-xs text-emerald-700 font-bold">
                        <option value="CGST_SGST">CGST+SGST</option><option value="IGST">IGST</option>
                      </select>
                      <input type="number" min="0" max="100" value={gstRate} onChange={(e) => setGstRate(e.target.value)} className="w-14 bg-[#FFFDF5] border border-amber-400 rounded-lg px-2 py-1 text-xs text-center text-stone-900 font-bold" />
                      <span className="text-xs text-stone-500">%</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {talliedItems.map((t, i) => (
                  <div key={i} className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 flex justify-between items-center">
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-bold text-stone-900 truncate">{t.name}</p>
                      <p className="text-[11px] text-stone-500">Total Qty: <strong className="text-amber-700">{t.qty} {t.unit}</strong> × {formatINR(t.rate)}</p>
                    </div>
                    <p className="text-xs font-extrabold text-emerald-700 shrink-0">{formatINR(t.total)}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-amber-200">
                <div>
                  <p className="text-xs text-stone-500">Final Tallied Bill Amount {gstEnabled ? `(incl. ${gstRate}% GST)` : '(Non-GST)'}</p>
                  <p className="text-2xl font-black text-amber-700">{formatINR(grandTotal)}</p>
                </div>
                <button onClick={() => setShowBillConfirm(true)} className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-yellow-400/20">
                  <Sparkles className="w-4 h-4" /> Generate Designer Bill &amp; Send
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {showNewParty && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveNewParty} className="bg-white shadow-sm border border-amber-300 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-amber-700">Add New Party / School</h3>
              <button type="button" onClick={() => setShowNewParty(false)}><X className="w-5 h-5 text-stone-500" /></button>
            </div>
            <div className="relative">
              <User className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
              <input autoFocus required placeholder="Party / School Name" value={partyForm.name} onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-sm text-stone-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-sky-700 absolute left-3 top-2.5" />
                <input placeholder="Mobile Number" value={partyForm.phone} onChange={(e) => { const v = e.target.value; setPartyForm((f) => ({ ...f, phone: v, whatsapp: !f.whatsapp || f.whatsapp === f.phone ? v : f.whatsapp })); }} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" />
              </div>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-2.5" />
                <input placeholder="WhatsApp Number" value={partyForm.whatsapp} onChange={(e) => setPartyForm({ ...partyForm, whatsapp: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" />
              </div>
            </div>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-2.5" />
              <input type="email" placeholder="Email Address (Optional)" value={partyForm.email} onChange={(e) => setPartyForm({ ...partyForm, email: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-2.5" />
                <input placeholder="Party GSTIN (Optional)" value={partyForm.gstin} onChange={(e) => setPartyForm({ ...partyForm, gstin: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900 font-mono uppercase" />
              </div>
              <input placeholder="State (e.g. MP 23)" value={partyForm.state} onChange={(e) => setPartyForm({ ...partyForm, state: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Tag className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-2.5" />
                <select value={partyForm.type} onChange={(e) => setPartyForm({ ...partyForm, type: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2 py-2 text-xs text-stone-900">
                  <option>Wholesale</option><option>School</option><option>Retail</option><option>Corporate</option>
                </select>
              </div>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-2.5" />
                <input placeholder="City / Area" value={partyForm.city} onChange={(e) => setPartyForm({ ...partyForm, city: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm">Add Party</button>
          </form>
        </div>
      )}

      {editingRow && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveEditRow} className="bg-white shadow-sm border border-amber-400 rounded-2xl p-6 w-full max-w-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-amber-700">Edit Party List Entry</h3>
              <button type="button" onClick={() => setEditingRow(null)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <input autoFocus required value={editingRow.item} onChange={(e) => setEditingRow({ ...editingRow, item: e.target.value })} placeholder="Item Name" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <input type="date" value={editingRow.date} onChange={(e) => setEditingRow({ ...editingRow, date: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" min="1" value={editingRow.qty} onChange={(e) => setEditingRow({ ...editingRow, qty: e.target.value })} placeholder="Qty" className="bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-stone-900" />
              <input required type="number" value={editingRow.rate} onChange={(e) => setEditingRow({ ...editingRow, rate: e.target.value })} placeholder="Price ₹" className="bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-amber-700 font-bold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs">Save Changes</button>
          </form>
        </div>
      )}

      {showBillConfirm && selected && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white shadow-sm border border-amber-400 rounded-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-sm font-extrabold text-amber-700">Generate Final Tallied Bill</h3>
            <p className="text-xs text-stone-700">Party: <strong>{selected.name}</strong> • Total: <strong className="text-amber-700">{formatINR(grandTotal)}</strong></p>
            <label className="flex items-center gap-2 text-xs text-stone-800 cursor-pointer bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
              <input type="checkbox" checked={clearAfterBill} onChange={(e) => setClearAfterBill(e.target.checked)} className="accent-yellow-400 w-4 h-4" />
              Bill banne ke baad is party ki list clear (empty) kar do
            </label>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowBillConfirm(false)} className="px-4 py-2 rounded-xl bg-[#FAF3DC] text-stone-700 text-xs font-bold">Cancel</button>
              <button onClick={confirmGenerateBill} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-extrabold">Generate Bill</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
