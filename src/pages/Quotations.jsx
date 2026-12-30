import React from 'react';
import { FileText, Plus, Eye, ArrowRightCircle, Pencil, Trash2 } from 'lucide-react';
import { formatINR } from '../utils/format';

export default function Quotations({ quotations, onNewQuote, onViewQuote, onEditQuote, onConvertToBill, onDeleteQuote }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-700">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-stone-900">Quotations / Rate Estimates (Schools &amp; Wholesale)</h2>
            <p className="text-[11px] text-stone-500">Quotation banayein, PDF/WhatsApp bhejein, aur order confirm hote hi 1-click me Final Bill banayein</p>
          </div>
        </div>
        <button onClick={onNewQuote} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Create Quotation in POS
        </button>
      </div>

      <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-stone-500 border-b border-amber-200">
              <th className="pb-3">QUOTE NO</th>
              <th className="pb-3">DATE</th>
              <th className="pb-3">PARTY / SCHOOL</th>
              <th className="pb-3">ITEMS</th>
              <th className="pb-3 text-right">ESTIMATED TOTAL</th>
              <th className="pb-3 text-right">STATUS</th>
              <th className="pb-3 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {quotations.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-stone-500 space-y-2">
                  <p>Abhi koi Quotation / Estimate save nahi hai.</p>
                  <button onClick={onNewQuote} className="mt-2 px-4 py-2 rounded-xl bg-amber-400 text-black font-extrabold text-xs">+ Create First Quotation</button>
                </td>
              </tr>
            ) : (
              quotations.map((q) => (
                <tr key={q.id} className="hover:bg-amber-50/50">
                  <td className="py-3 font-mono text-sky-700 font-bold">{q.id}</td>
                  <td className="py-3 text-stone-500">{q.date}</td>
                  <td className="py-3 text-stone-900 font-semibold">{q.customerName}</td>
                  <td className="py-3 text-stone-700">{q.items.length} items</td>
                  <td className="py-3 text-right font-extrabold text-amber-700">{formatINR(q.grandTotal)}</td>
                  <td className="py-3 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${q.status === 'CONVERTED' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-sky-500/20 text-sky-800'}`}>
                      {q.status || 'OPEN'}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                    {q.status !== 'CONVERTED' && (
                      <button onClick={() => onConvertToBill(q)} className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold inline-flex items-center gap-1">
                        <ArrowRightCircle className="w-3.5 h-3.5" /> Convert to Bill
                      </button>
                    )}
                    <button onClick={() => onViewQuote(q)} title="View / PDF / WhatsApp" className="p-1.5 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-400 hover:text-black inline-flex"><Eye className="w-3.5 h-3.5" /></button>
                    <button onClick={() => onEditQuote(q)} title="Edit Quotation" className="p-1.5 rounded-lg bg-[#FAF3DC] text-sky-700 hover:bg-sky-500/20 inline-flex"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => onDeleteQuote(q.id)} title="Delete Quotation" className="p-1.5 rounded-lg bg-[#FAF3DC] text-red-600 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
