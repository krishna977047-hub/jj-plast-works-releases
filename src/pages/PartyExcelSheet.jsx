import React, { useState } from 'react';
import {
  Plus, FileSpreadsheet, Sparkles, Trash2, Pencil, CheckSquare, UserPlus,
  Phone, MessageCircle, Mail, User, MapPin, Tag, X,
} from 'lucide-react';
import { formatINR, exportToCSV } from '../utils/format';

const EMPTY_NEW_PARTY = { name: '', phone: '', whatsapp: '', email: '', type: 'Wholesale', city: 'Jabalpur' };

export default function PartyExcelSheet({ shopProfile, customers, items, onAddCustomer, onAddSheetRow, onEditSheetRow, onDeleteSheetRow, onClearSheetAndBill }) {
  const [selectedId, setSelectedId] = useState(customers[0]?.id || '');
  const selected = customers.find((c) => c.id === selectedId) || customers[0];

  const [showNewParty, setShowNewParty] = useState(false);
  const [partyForm, setPartyForm] = useState(EMPTY_NEW_PARTY);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [itemName, setItemName] = useState('');
  const [itemId, setItemId] = useState('');
  const [unit, setUnit] = useState('Pcs');
  const [qty, setQty] = useState('1');
  const [rate, setRate] = useState('');
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstRate, setGstRate] = useState(shopProfile.defaultGstRate ?? 18);

  const sheet = selected?.runningSheet || [];

  const talliedMap = {};
  sheet.forEach((row) => {
    const key = `${row.item.trim().toLowerCase()}__${Number(row.rate)}`;
    if (!talliedMap[key]) {
      talliedMap[key] = { id: row.itemId || undefined, name: row.item, unit: row.unit || 'Pcs', qty: 0, rate: Number(row.rate), total: 0 };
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
      setUnit(found.unit);
      setRate(String(found.wholesale));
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
    if (!selected || !itemName || !qty || !rate) return;
    onAddSheetRow(selected.id, {
      id: `ROW-${Date.now()}`,
      itemId: itemId || undefined,
      date,
      item: itemName,
      unit,
      qty: Number(qty),
      rate: Number(rate),
    });
    setItemName('');
    setItemId('');
    setQty('1');
    setRate('');
  };

  const handleEditRow = (row) => {
    const newItem = prompt('Item Name:', row.item);
    if (newItem === null) return;
    const newQty = Number(prompt('Quantity:', String(row.qty)) || row.qty);
    const newRate = Number(prompt('Price / Rate (₹):', String(row.rate)) || row.rate);
    const newDate = prompt('Date (YYYY-MM-DD):', row.date) || row.date;
    onEditSheetRow(selected.id, row.id, { ...row, item: newItem, qty: newQty, rate: newRate, date: newDate });
  };

  const handleGenerateFinalBill = () => {
    if (!selected || talliedItems.length === 0) return alert('Is party ki list me abhi koi entry nahi hai!');
    const bill = {
      id: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().slice(0, 10),
      customerId: selected.id,
      customerName: selected.name,
      customerPhone: selected.phone || '',
      customerWhatsapp: selected.whatsapp || selected.phone || '',
      customerEmail: selected.email || '',
      rateMode: 'Wholesale',
      gstEnabled,
      gstRate: Number(gstRate || 0),
      paymentMode: 'Udhaar',
      status: 'PENDING',
      items: talliedItems,
      subtotal: grandSubtotal,
      discount: 0,
      gstAmount: gstAmt,
      grandTotal,
    };
    const clearSheet = confirm('Final Bill generate ho raha hai! Kya is party ki purani list clear (empty) karni hai?');
    onClearSheetAndBill(selected.id, bill, clearSheet);
  };

  const liveAmount = Number(qty || 0) * Number(rate || 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-3 bg-[#141923] border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-yellow-400">Party Excel Lists</h2>
          <button onClick={() => setShowNewParty(true)} className="px-2 py-1 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black text-[11px] font-extrabold flex items-center gap-1">
            <UserPlus className="w-3 h-3" /> New
          </button>
        </div>
        <div className="space-y-2 max-h-[70vh] overflow-y-auto">
          {customers.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">Abhi koi party add nahi hai.</p>
          ) : customers.map((c) => {
            const rowsCount = (c.runningSheet || []).length;
            const totalAmt = (c.runningSheet || []).reduce((s, r) => s + Number(r.qty) * Number(r.rate), 0);
            const active = selected?.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left p-3 rounded-xl border transition ${active ? 'bg-yellow-400/15 border-yellow-400' : 'bg-[#0D1017] border-slate-800 hover:border-slate-700'}`}
              >
                <p className="text-xs font-bold text-white truncate">{c.name}</p>
                {c.phone && <p className="text-[10px] text-slate-400 inline-flex items-center gap-1 mt-0.5"><Phone className="w-2.5 h-2.5 text-sky-400" /> {c.phone}</p>}
                <div className="flex justify-between text-[11px] mt-1">
                  <span className="text-slate-400">{rowsCount} items</span>
                  <span className="text-yellow-400 font-bold">{formatINR(totalAmt)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {!selected ? (
        <div className="lg:col-span-9 bg-[#141923] border border-dashed border-slate-700 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-sm font-bold text-slate-200">Party Excel Lists abhi khali hain</p>
          <p className="text-xs text-slate-400 max-w-md">Pehle ek Party add karein, phir unki date-wise item entries aur Auto Quantity Tally yahan banayein.</p>
          <button onClick={() => setShowNewParty(true)} className="px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" /> + Add First Party
          </button>
        </div>
      ) : (
        <div className="lg:col-span-9 space-y-5">
          <form onSubmit={handleAddRow} className="bg-[#141923] border border-yellow-400/30 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  {selected.name} — Party Excel List (Date, Item, Qty, Price &amp; Amount)
                </h3>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-400 mt-1">
                  {selected.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3 text-sky-400" /> {selected.phone}</span>}
                  {(selected.whatsapp || selected.phone) && <span className="inline-flex items-center gap-1 text-emerald-400"><MessageCircle className="w-3 h-3" /> {selected.whatsapp || selected.phone}</span>}
                  {selected.email && <span className="inline-flex items-center gap-1 text-amber-300"><Mail className="w-3 h-3" /> {selected.email}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => exportToCSV(`${selected.name.replace(/\s+/g, '_')}_List.csv`, sheet.map((r) => ({ Date: r.date, Item: r.item, Unit: r.unit, Qty: r.qty, Price: r.rate, Amount: r.qty * r.rate })))}
                className="px-3 py-1.5 rounded-lg bg-[#0D1017] border border-slate-700 text-slate-200 hover:border-yellow-400 text-xs font-bold flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Download Excel (.csv)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-2">
                <label className="text-[10px] text-slate-400 block mb-1">Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2 py-2 text-xs text-white" />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[10px] text-slate-400 block mb-1">Item Name</label>
                <input list="inventory-datalist" required placeholder="Type or select item..." value={itemName} onChange={handleQuickSelectItem} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
                <datalist id="inventory-datalist">{items.map((i) => <option key={i.id} value={i.name} />)}</datalist>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] text-slate-400 block mb-1">Qty</label>
                <input required type="number" min="1" placeholder="Qty" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] text-slate-400 block mb-1">Price (₹)</label>
                <input required type="number" placeholder="Price ₹" value={rate} onChange={(e) => setRate(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-yellow-400 font-bold" />
              </div>
              <div className="sm:col-span-1">
                <label className="text-[10px] text-slate-400 block mb-1">Amount</label>
                <div className="bg-[#0D1017] border border-slate-800 rounded-xl px-2 py-2 text-xs font-extrabold text-emerald-400 text-right truncate">
                  {formatINR(liveAmount)}
                </div>
              </div>
              <button type="submit" className="sm:col-span-2 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1">
                <Plus className="w-4 h-4" /> Add to List
              </button>
            </div>
          </form>

          <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4 overflow-x-auto">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-3">Date-wise Party List ({sheet.length} Entries)</h4>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800 bg-[#0D1017]">
                  <th className="py-2.5 px-3">DATE</th>
                  <th className="py-2.5 px-3">ITEM NAME</th>
                  <th className="py-2.5 px-3 text-center">QTY</th>
                  <th className="py-2.5 px-3 text-right">PRICE (₹)</th>
                  <th className="py-2.5 px-3 text-right">AMOUNT (₹)</th>
                  <th className="py-2.5 px-3 text-right">EDIT / DEL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {sheet.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-500">Abhi koi entry nahi hai. Upar se Date, Item, Qty aur Price daal kar Add karein.</td></tr>
                ) : (
                  sheet.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 text-slate-400">{row.date}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-100">{row.item}</td>
                      <td className="py-2.5 px-3 text-center font-bold text-white">{row.qty} {row.unit}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatINR(row.rate)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-yellow-400">{formatINR(row.qty * row.rate)}</td>
                      <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                        <button onClick={() => handleEditRow(row)} className="p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Pencil className="w-3 h-3" /></button>
                        <button onClick={() => onDeleteSheetRow(selected.id, row.id)} className="p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3 h-3" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {talliedItems.length > 0 && (
            <div className="bg-gradient-to-br from-yellow-500/10 to-[#141923] border border-yellow-400/40 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-extrabold text-yellow-400 flex items-center gap-1.5"><CheckSquare className="w-4 h-4" /> Auto Quantity Tally (Hisaab Summary)</h4>
                  <p className="text-[11px] text-slate-400">Same items ki quantity apne aap jud gayi hai</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200 cursor-pointer">
                    <input type="checkbox" checked={gstEnabled} onChange={(e) => setGstEnabled(e.target.checked)} className="accent-yellow-400 w-4 h-4" />
                    Add GST
                  </label>
                  {gstEnabled && (
                    <div className="flex items-center gap-1">
                      <select value={[0, 5, 12, 18, 28].includes(Number(gstRate)) ? gstRate : 'custom'} onChange={(e) => { if (e.target.value !== 'custom') setGstRate(Number(e.target.value)); }} className="bg-[#0D1017] border border-slate-700 rounded-lg px-2 py-1 text-xs text-yellow-400 font-bold">
                        <option value={5}>5%</option><option value={12}>12%</option><option value={18}>18%</option><option value={28}>28%</option><option value="custom">Custom</option>
                      </select>
                      <input type="number" min="0" max="100" value={gstRate} onChange={(e) => setGstRate(e.target.value)} className="w-14 bg-[#0D1017] border border-yellow-400/50 rounded-lg px-2 py-1 text-xs text-center text-white font-bold" title="Custom GST %" />
                      <span className="text-xs text-slate-400">%</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {talliedItems.map((t, i) => (
                  <div key={i} className="bg-[#0D1017] border border-slate-800 rounded-xl p-3 flex justify-between items-center">
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-bold text-white truncate">{t.name}</p>
                      <p className="text-[11px] text-slate-400">Total Qty: <strong className="text-yellow-400">{t.qty} {t.unit}</strong> × {formatINR(t.rate)}</p>
                    </div>
                    <p className="text-xs font-extrabold text-emerald-400 shrink-0">{formatINR(t.total)}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <div>
                  <p className="text-xs text-slate-400">Final Tallied Bill Amount {gstEnabled ? `(incl. ${gstRate}% GST)` : '(Non-GST)'}</p>
                  <p className="text-2xl font-black text-yellow-400">{formatINR(grandTotal)}</p>
                </div>
                <button onClick={handleGenerateFinalBill} className="px-5 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-yellow-400/20">
                  <Sparkles className="w-4 h-4" /> Generate Designer Bill &amp; Send
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {showNewParty && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveNewParty} className="bg-[#141923] border border-yellow-400/40 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-yellow-400">Add New Party / School</h3>
              <button type="button" onClick={() => setShowNewParty(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="relative">
              <User className="w-4 h-4 text-yellow-400 absolute left-3 top-2.5" />
              <input required placeholder="Party / School Name" value={partyForm.name} onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white" />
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
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-sm">Add Party</button>
          </form>
        </div>
      )}
    </div>
  );
}
