import React, { useState } from 'react';
import { Plus, Download, Search, RefreshCw, Pencil, Trash2, X, Lock } from 'lucide-react';
import { formatINR, exportToCSV } from '../utils/format';

const EMPTY_ITEM = { id: '', name: '', category: 'Blank PVC Cards', unit: 'Box (500)', purchase: '', wholesale: '', retail: '', stock: '', minStock: 10, hsn: '3920' };

export default function Inventory({ items, onSaveItem, onDeleteItem, onRestockItem, onOpenRateList, onNotify, adminLocked }) {
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ITEM);

  // Clean in-app Restock Modal
  const [restockItem, setRestockItem] = useState(null);
  const [restockQty, setRestockQty] = useState('10');

  const filtered = items.filter((i) => {
    const q = search.toLowerCase();
    const matchQ = !q || i.name.toLowerCase().includes(q) || i.id.toLowerCase().includes(q);
    const matchLow = !onlyLow || (i.stock <= i.minStock && i.minStock > 0);
    return matchQ && matchLow;
  });

  const totalStockValue = items.reduce((s, i) => s + Number(i.purchase || 0) * Number(i.stock || 0), 0);
  const lowCount = items.filter((i) => i.stock <= i.minStock && i.minStock > 0).length;

  const openAdd = () => { setEditingId(null); setForm(EMPTY_ITEM); setShowModal(true); };
  const openEdit = (item) => { setEditingId(item.id); setForm({ ...item }); setShowModal(true); };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSaveItem({
      ...form,
      id: editingId || form.id.trim() || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      name: form.name.trim(),
      purchase: Number(form.purchase || 0),
      wholesale: Number(form.wholesale || 0),
      retail: Number(form.retail || 0),
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 0),
    }, !!editingId);
    setShowModal(false);
  };

  const handleRestockSubmit = (e) => {
    e.preventDefault();
    const q = Number(restockQty || 0);
    if (!restockItem || q <= 0) return;
    onRestockItem(restockItem.id, q);
    setRestockItem(null);
    setRestockQty('10');
  };

  const handleExport = () => {
    const res = exportToCSV('JJ-Plast-Inventory.csv', items);
    onNotify?.(res.message, res.ok ? 'success' : 'error');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4"><p className="text-xs text-stone-500">Total SKUs</p><p className="text-2xl font-black text-stone-900 mt-1">{items.length} Items</p></div>
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500 flex items-center gap-1">Stock Value (Cost) {adminLocked && <Lock className="w-3 h-3 text-amber-700" />}</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{adminLocked ? '₹••••••' : formatINR(totalStockValue)}</p>
        </div>
        <div className="bg-white shadow-sm border border-amber-300 rounded-2xl p-4"><p className="text-xs text-amber-800">Low / Out of Stock</p><p className="text-2xl font-extrabold text-red-600 mt-1">{lowCount} Items</p></div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-md"><Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by item name or SKU..." className="w-full bg-white shadow-sm border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900" /></div>
          <button onClick={() => setOnlyLow(!onlyLow)} className={`px-3 py-2 rounded-xl text-xs font-bold border ${onlyLow ? 'bg-amber-400 text-black border-amber-400' : 'bg-white shadow-sm text-stone-700 border-amber-200'}`}>Low Stock ({lowCount})</button>
        </div>
        <div className="flex gap-2">
          <button onClick={onOpenRateList} className="px-3.5 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 hover:bg-amber-200 text-xs font-extrabold flex items-center gap-1.5">Rate List PDF</button>
          <button onClick={handleExport} className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-stone-800 text-xs font-bold flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export CSV</button>
          <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add New Item</button>
        </div>
      </div>

      <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className="text-stone-500 border-b border-amber-200"><th className="pb-3">SKU / HSN</th><th className="pb-3">ITEM NAME</th><th className="pb-3 text-right">PURCHASE</th><th className="pb-3 text-right">WHOLESALE</th><th className="pb-3 text-right">RETAIL</th><th className="pb-3 text-right">STOCK</th><th className="pb-3 text-right">ACTIONS</th></tr></thead>
          <tbody className="divide-y divide-amber-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-stone-500">
                  <p className="mb-2">{items.length === 0 ? 'Abhi Inventory khali hai. Apna pehla item manual add karein.' : 'Koi matching item nahi mila.'}</p>
                  {items.length === 0 && (
                    <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs">+ Add First Item</button>
                  )}
                </td>
              </tr>
            ) : filtered.map((item) => (
              <tr key={item.id} className="hover:bg-amber-50/50">
                <td className="py-3 font-mono text-stone-500">{item.id}<span className="block text-[10px] text-stone-500">HSN: {item.hsn || '—'}</span></td>
                <td className="py-3 font-bold text-stone-900">{item.name}<span className="block text-[10px] text-stone-500 font-normal">{item.category} • {item.unit}</span></td>
                <td className="py-3 text-right text-stone-700">{adminLocked ? '••••' : formatINR(item.purchase)}</td>
                <td className="py-3 text-right text-amber-700 font-bold">{formatINR(item.wholesale)}</td>
                <td className="py-3 text-right text-stone-900 font-semibold">{formatINR(item.retail)}</td>
                <td className="py-3 text-right">
                  <span className={`px-2 py-0.5 rounded font-bold ${item.stock === 0 ? 'bg-red-500/20 text-red-600' : item.stock <= item.minStock ? 'bg-amber-200/80 text-amber-800' : 'bg-emerald-500/15 text-emerald-700'}`}>{item.stock}</span>
                </td>
                <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button onClick={() => { setRestockItem(item); setRestockQty('10'); }} className="px-2 py-1 rounded-lg border border-amber-300 text-amber-700 hover:bg-amber-400 hover:text-black font-bold inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" /> +Stock</button>
                  <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg bg-[#FAF3DC] text-amber-700 hover:bg-amber-400 hover:text-black inline-flex"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onDeleteItem(item.id, item.name)} className="p-1.5 rounded-lg bg-[#FAF3DC] text-red-600 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-stone-950/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit} className="bg-white shadow-sm border border-amber-300 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center"><h3 className="text-base font-bold text-amber-700">{editingId ? 'Edit Item Details' : 'Add New Item'}</h3><button type="button" onClick={() => setShowModal(false)}><X className="w-5 h-5 text-stone-500" /></button></div>
            <input autoFocus required placeholder="Item Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-sm text-stone-900" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                <option>Blank PVC Cards</option><option>Lanyards</option><option>Card Holders</option><option>PVC Badges</option><option>Diary Covers</option><option>Raw Material</option><option>Services</option>
              </select>
              <input placeholder="Unit (Box/Pkt/Pcs)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="text-[10px] text-stone-500">Purchase ₹</label><input type="number" value={form.purchase} onChange={(e) => setForm({ ...form, purchase: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" /></div>
              <div><label className="text-[10px] text-stone-500">Wholesale ₹</label><input type="number" value={form.wholesale} onChange={(e) => setForm({ ...form, wholesale: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" /></div>
              <div><label className="text-[10px] text-stone-500">Retail ₹</label><input type="number" value={form.retail} onChange={(e) => setForm({ ...form, retail: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" /></div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="text-[10px] text-stone-500">Stock</label><input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" /></div>
              <div><label className="text-[10px] text-stone-500">Low Alert</label><input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900" /></div>
              <div><label className="text-[10px] text-stone-500">HSN Code</label><input value={form.hsn} onChange={(e) => setForm({ ...form, hsn: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-mono" /></div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm">
              {editingId ? 'Save Changes' : 'Add Item to Inventory'}
            </button>
          </form>
        </div>
      )}

      {restockItem && (
        <div className="fixed inset-0 bg-stone-950/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleRestockSubmit} className="bg-white shadow-sm border border-amber-400 rounded-2xl p-6 w-full max-w-xs space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-amber-700">+ Add Stock</h3>
              <button type="button" onClick={() => setRestockItem(null)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <p className="text-xs text-stone-700 font-semibold">{restockItem.name} <span className="text-stone-500">(Current: {restockItem.stock})</span></p>
            <input autoFocus required type="number" min="1" value={restockQty} onChange={(e) => setRestockQty(e.target.value)} placeholder="Quantity to add" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-sm text-stone-900 font-bold" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs">Add to Stock</button>
          </form>
        </div>
      )}
    </div>
  );
}
