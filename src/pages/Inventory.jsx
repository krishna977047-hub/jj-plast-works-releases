import React, { useState } from 'react';
import { Plus, Download, Search, RefreshCw, Pencil, Trash2, X } from 'lucide-react';
import { formatINR, exportToCSV } from '../utils/format';

const EMPTY_ITEM = { id: '', name: '', category: 'Blank PVC Cards', unit: 'Box (500)', purchase: '', wholesale: '', retail: '', stock: '', minStock: 10, hsn: '3920' };

export default function Inventory({ items, onSaveItem, onDeleteItem, onRestockItem }) {
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ITEM);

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
    if (!form.name) return;
    onSaveItem({
      ...form,
      id: editingId || form.id || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      purchase: Number(form.purchase || 0),
      wholesale: Number(form.wholesale || 0),
      retail: Number(form.retail || 0),
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 0),
    }, !!editingId);
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">Total SKUs</p><p className="text-2xl font-extrabold text-white mt-1">{items.length} Items</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">Stock Value (Cost)</p><p className="text-2xl font-extrabold text-yellow-400 mt-1">{formatINR(totalStockValue)}</p></div>
        <div className="bg-[#141923] border border-yellow-400/30 rounded-2xl p-4"><p className="text-xs text-yellow-300">Low / Out of Stock</p><p className="text-2xl font-extrabold text-red-400 mt-1">{lowCount} Items</p></div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-md"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by item name or SKU..." className="w-full bg-[#141923] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" /></div>
          <button onClick={() => setOnlyLow(!onlyLow)} className={`px-3 py-2 rounded-xl text-xs font-bold border ${onlyLow ? 'bg-yellow-400 text-black border-yellow-400' : 'bg-[#141923] text-slate-300 border-slate-800'}`}>Low Stock ({lowCount})</button>
        </div>
        <div className="flex gap-2">
          <button onClick={() => exportToCSV('JJ-Plast-Inventory.csv', items)} className="px-3.5 py-2 rounded-xl bg-[#141923] border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export CSV</button>
          <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add New Item</button>
        </div>
      </div>

      <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className="text-slate-400 border-b border-slate-800"><th className="pb-3">SKU</th><th className="pb-3">ITEM NAME</th><th className="pb-3 text-right">PURCHASE</th><th className="pb-3 text-right">WHOLESALE</th><th className="pb-3 text-right">RETAIL</th><th className="pb-3 text-right">STOCK</th><th className="pb-3 text-right">ACTIONS</th></tr></thead>
          <tbody className="divide-y divide-slate-800/80">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  <p className="mb-2">{items.length === 0 ? 'Abhi Inventory khali hai. Apna pehla item manual add karein.' : 'Koi matching item nahi mila.'}</p>
                  {items.length === 0 && (
                    <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs">+ Add First Item</button>
                  )}
                </td>
              </tr>
            ) : filtered.map((item) => (
              <tr key={item.id} className="hover:bg-slate-800/30">
                <td className="py-3 font-mono text-slate-400">{item.id}</td>
                <td className="py-3 font-bold text-slate-100">{item.name}<span className="block text-[10px] text-slate-400 font-normal">{item.category} • {item.unit}</span></td>
                <td className="py-3 text-right text-slate-300">{formatINR(item.purchase)}</td>
                <td className="py-3 text-right text-yellow-400 font-bold">{formatINR(item.wholesale)}</td>
                <td className="py-3 text-right text-white font-semibold">{formatINR(item.retail)}</td>
                <td className="py-3 text-right">
                  <span className={`px-2 py-0.5 rounded font-bold ${item.stock === 0 ? 'bg-red-500/20 text-red-400' : item.stock <= item.minStock ? 'bg-yellow-500/20 text-yellow-300' : 'bg-emerald-500/15 text-emerald-400'}`}>{item.stock}</span>
                </td>
                <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button onClick={() => { const q = Number(prompt(`Add stock for ${item.name}:`, '10')); if (q) onRestockItem(item.id, q); }} className="px-2 py-1 rounded-lg border border-yellow-400/40 text-yellow-400 hover:bg-yellow-400 hover:text-black font-bold inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" /> +Stock</button>
                  <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => { if (confirm(`Delete ${item.name}?`)) onDeleteItem(item.id); }} className="p-1.5 rounded-lg bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit} className="bg-[#141923] border border-yellow-400/40 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center"><h3 className="text-base font-bold text-yellow-400">{editingId ? 'Edit Item Details' : 'Add New Item'}</h3><button type="button" onClick={() => setShowModal(false)}><X className="w-5 h-5 text-slate-400" /></button></div>
            <input required placeholder="Item Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-sm text-white" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                <option>Blank PVC Cards</option><option>Lanyards</option><option>Card Holders</option><option>PVC Badges</option><option>Diary Covers</option><option>Raw Material</option><option>Services</option>
              </select>
              <input placeholder="Unit (Box/Pkt/Pcs)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="text-[10px] text-slate-400">Purchase ₹</label><input type="number" value={form.purchase} onChange={(e) => setForm({ ...form, purchase: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white" /></div>
              <div><label className="text-[10px] text-slate-400">Wholesale ₹</label><input type="number" value={form.wholesale} onChange={(e) => setForm({ ...form, wholesale: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white" /></div>
              <div><label className="text-[10px] text-slate-400">Retail ₹</label><input type="number" value={form.retail} onChange={(e) => setForm({ ...form, retail: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white" /></div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="text-[10px] text-slate-400">Stock</label><input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white" /></div>
              <div><label className="text-[10px] text-slate-400">Low Alert</label><input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white" /></div>
              <div><label className="text-[10px] text-slate-400">HSN Code</label><input value={form.hsn} onChange={(e) => setForm({ ...form, hsn: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white" /></div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-sm">
              {editingId ? 'Save Changes' : 'Add Item to Inventory'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
