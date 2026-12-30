import React, { useState } from 'react';
import { X, Printer, FileDown, Phone, Mail, MapPin, Tag } from 'lucide-react';
import { formatINR } from '../utils/format';

export default function RateListModal({ open, items, shopProfile, onClose, onNotify }) {
  const [priceMode, setPriceMode] = useState('wholesale'); // wholesale | retail | both
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSavePdf = async () => {
    if (window.jjPlastAPI?.saveInvoicePDF) {
      setSaving(true);
      const res = await window.jjPlastAPI.saveInvoicePDF(`JJ-Plast-RateList-${new Date().toISOString().slice(0, 10)}.pdf`, 'A4');
      setSaving(false);
      if (res?.ok) onNotify?.(`Wholesale Rate List PDF saved!\n${res.path}`, 'success');
    } else {
      window.print();
    }
  };

  return (
    <div className="print-modal-wrapper fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="print-sheet w-full max-w-3xl my-auto">
        <div className="no-print mb-3 bg-white border border-amber-300 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shadow-lg">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-extrabold text-stone-900">JJ Plast Works — Wholesale Rate Card</span>
            <select value={priceMode} onChange={(e) => setPriceMode(e.target.value)} className="bg-[#FFFDF5] border border-amber-300 rounded-lg px-2 py-1 text-xs font-bold text-stone-800">
              <option value="wholesale">Wholesale Rates Only</option>
              <option value="retail">Retail Rates Only</option>
              <option value="both">Both Wholesale &amp; Retail</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSavePdf} disabled={saving} className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5">
              <FileDown className="w-4 h-4" /> {saving ? 'Saving...' : 'Save A4 PDF'}
            </button>
            <button onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-stone-900 text-amber-300 font-bold text-xs flex items-center gap-1.5">
              <Printer className="w-4 h-4" /> Print
            </button>
            <button onClick={onClose} className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700"><X className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="print-sheet bg-white text-stone-900 rounded-2xl overflow-hidden border-2 border-amber-400 shadow-xl">
          <div className="bg-amber-400 text-stone-950 p-6 flex flex-wrap justify-between items-start gap-4 border-b-4 border-stone-900">
            <div>
              <h1 className="text-2xl font-black tracking-wide">{shopProfile.name}</h1>
              <p className="text-xs font-bold text-stone-800">{shopProfile.tagline}</p>
              <p className="text-[11px] text-stone-800 mt-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {shopProfile.address}</p>
              <p className="text-[11px] font-semibold mt-0.5 flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {shopProfile.phone}</span>
                <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {shopProfile.email}</span>
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded-full bg-stone-900 text-amber-300 text-[11px] font-black uppercase">PRICE LIST / RATE CARD</span>
              <p className="text-xs font-bold mt-2">Updated: {new Date().toLocaleDateString('en-IN')}</p>
            </div>
          </div>

          <div className="p-6">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stone-900 text-amber-300">
                  <th className="py-2.5 px-3 rounded-l-lg">#</th>
                  <th className="py-2.5 px-3">Product / Material</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-center">Unit</th>
                  {(priceMode === 'wholesale' || priceMode === 'both') && <th className="py-2.5 px-3 text-right">Wholesale (₹)</th>}
                  {(priceMode === 'retail' || priceMode === 'both') && <th className="py-2.5 px-3 text-right rounded-r-lg">Retail (₹)</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100">
                {items.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-stone-500">Inventory me koi item nahi hai.</td></tr>
                ) : items.map((it, idx) => (
                  <tr key={it.id} className={idx % 2 === 1 ? 'bg-[#FFFDF5]' : ''}>
                    <td className="py-2.5 px-3 text-stone-500 font-semibold">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-stone-900">{it.name}</td>
                    <td className="py-2.5 px-3 text-stone-600">{it.category}</td>
                    <td className="py-2.5 px-3 text-center text-stone-700">{it.unit}</td>
                    {(priceMode === 'wholesale' || priceMode === 'both') && <td className="py-2.5 px-3 text-right font-extrabold text-amber-700">{formatINR(it.wholesale)}</td>}
                    {(priceMode === 'retail' || priceMode === 'both') && <td className="py-2.5 px-3 text-right font-extrabold text-stone-900">{formatINR(it.retail)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-[10px] text-stone-500 mt-5 pt-3 border-t border-amber-200">
              * Rates are subject to bulk order quantity &amp; GST as applicable. For bulk school/dealer quotes, WhatsApp us on <strong>{shopProfile.whatsapp || shopProfile.phone}</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
