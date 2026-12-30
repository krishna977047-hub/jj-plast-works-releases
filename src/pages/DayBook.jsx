import React, { useMemo, useState } from 'react';
import { Wallet, ArrowDownLeft, ArrowUpRight, Printer, Calendar, CreditCard, BookOpen, Landmark } from 'lucide-react';
import { formatINR } from '../utils/format';

export default function DayBook({ shopProfile, invoices, customers, expenses, suppliers, salesReturns }) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  const entries = useMemo(() => {
    const list = [];

    // 1. Sales Invoices for the date
    invoices
      .filter((inv) => inv.date === selectedDate)
      .forEach((inv) => {
        if (inv.paymentMode === 'Partial') {
          const paid = Number(inv.paidAmount || 0);
          const due = Math.max(0, Number(inv.grandTotal || 0) - paid);
          if (paid > 0) {
            list.push({ id: `${inv.id}-P`, type: 'IN', mode: inv.paidMode || 'Cash', label: `Bill ${inv.id} (Part Paid) — ${inv.customerName}`, amount: paid });
          }
          if (due > 0) {
            list.push({ id: `${inv.id}-U`, type: 'UDHAAR', mode: 'Udhaar', label: `Bill ${inv.id} (Balance Udhaar) — ${inv.customerName}`, amount: due });
          }
        } else if (inv.paymentMode === 'Udhaar') {
          list.push({ id: inv.id, type: 'UDHAAR', mode: 'Udhaar', label: `Credit Bill ${inv.id} — ${inv.customerName}`, amount: Number(inv.grandTotal || 0) });
        } else {
          list.push({ id: inv.id, type: 'IN', mode: inv.paymentMode || 'Cash', label: `Bill ${inv.id} — ${inv.customerName}`, amount: Number(inv.grandTotal || 0) });
        }
      });

    // 2. Customer Khata Jama received on this date (exclude Credit Notes)
    customers.forEach((c) => {
      (c.ledger || [])
        .filter((l) => l.date === selectedDate && Number(l.jama || 0) > 0 && !String(l.id || '').startsWith('CN/'))
        .forEach((l, idx) => {
          const mode = l.mode || (String(l.particular || '').includes('UPI') ? 'UPI' : String(l.particular || '').includes('Bank') ? 'Bank' : 'Cash');
          const actualCash = l.cashReceived !== undefined ? Number(l.cashReceived) : Number(l.jama || 0);
          if (actualCash > 0) {
            list.push({ id: `${c.id}-${idx}`, type: 'IN', mode, label: `Khata Jama (${c.name}) — ${l.particular}`, amount: actualCash });
          }
        });
    });

    // 3. Shop Expenses / Direct Purchases on this date
    expenses
      .filter((ex) => ex.date === selectedDate && ex.mode !== 'Udhaar')
      .forEach((ex) => {
        const normMode = ex.mode === 'Bank Transfer' ? 'Bank' : (ex.mode || 'Cash');
        list.push({ id: ex.id, type: 'OUT', mode: normMode, label: `${ex.category}: ${ex.title}`, amount: Number(ex.amount || 0) });
      });

    // 4. Supplier Khata Payments made on this date
    (suppliers || []).forEach((sup) => {
      (sup.ledger || [])
        .filter((l) => l.date === selectedDate && Number(l.paid || 0) > 0)
        .forEach((l, idx) => {
          const normMode = l.mode === 'Bank Transfer' ? 'Bank' : (l.mode || 'Cash');
          list.push({ id: `${sup.id}-${idx}`, type: 'OUT', mode: normMode, label: `Supplier Paid (${sup.name}) — ${l.particular}`, amount: Number(l.paid || 0) });
        });
    });

    // 5. Cash / UPI Sales Return Refunds on this date
    (salesReturns || [])
      .filter((sr) => sr.date === selectedDate && sr.refundMode !== 'Adjust in Khata')
      .forEach((sr) => {
        const m = sr.refundMode.includes('UPI') ? 'UPI' : sr.refundMode.includes('Bank') ? 'Bank' : 'Cash';
        list.push({ id: sr.id, type: 'OUT', mode: m, label: `Sales Return Refund (${sr.id}) — ${sr.customerName}`, amount: Number(sr.totalCredit || 0) });
      });

    return list;
  }, [selectedDate, invoices, customers, expenses, suppliers, salesReturns]);

  const sumBy = (type, mode) => entries.filter((e) => e.type === type && e.mode === mode).reduce((s, e) => s + e.amount, 0);

  const cashIn = sumBy('IN', 'Cash');
  const cashOut = sumBy('OUT', 'Cash');
  const gallaNetCash = cashIn - cashOut;

  const upiIn = sumBy('IN', 'UPI');
  const upiOut = sumBy('OUT', 'UPI');
  const upiNet = upiIn - upiOut;

  const bankIn = sumBy('IN', 'Bank');
  const bankOut = sumBy('OUT', 'Bank');
  const udhaarToday = entries.filter((e) => e.type === 'UDHAAR').reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white shadow-sm border border-amber-200 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-amber-700" />
          <div>
            <p className="text-xs font-bold text-stone-900">Aaj Ka Hisaab — Cash Counter Closing</p>
            <p className="text-[11px] text-stone-500">Kisi bhi date ka Galla (Cash), UPI, Bank aur Udhaar closing dekhein</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="bg-[#FFFDF5] border border-amber-400 rounded-xl px-3 py-2 text-xs text-stone-900 font-bold" />
          <button onClick={() => setSelectedDate(new Date().toISOString().slice(0, 10))} className="px-3 py-2 rounded-xl bg-[#FAF3DC] hover:bg-amber-200/70 text-stone-800 text-xs font-bold">Today</button>
          <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5">
            <Printer className="w-4 h-4" /> Print Closing Sheet
          </button>
        </div>
      </div>

      {/* Galla & Collection Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-amber-200/70 to-[#FFFDF5] border-2 border-amber-400/60 rounded-2xl p-5">
          <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5"><Wallet className="w-4 h-4" /> Galla (Net Cash in Hand)</p>
          <p className="text-3xl font-black text-amber-700 mt-2">{formatINR(gallaNetCash)}</p>
          <p className="text-[11px] text-stone-700 mt-2">In: {formatINR(cashIn)} • Out: {formatINR(cashOut)}</p>
        </div>

        <div className="bg-white shadow-sm border border-emerald-500/35 rounded-2xl p-5">
          <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5"><CreditCard className="w-4 h-4" /> Net UPI Collection</p>
          <p className="text-3xl font-black text-stone-900 mt-2">{formatINR(upiNet)}</p>
          <p className="text-[11px] text-stone-500 mt-2">In: {formatINR(upiIn)} • Out: {formatINR(upiOut)}</p>
        </div>

        <div className="bg-white shadow-sm border border-sky-500/30 rounded-2xl p-5">
          <p className="text-xs font-bold text-sky-700 flex items-center gap-1.5"><Landmark className="w-4 h-4" /> Net Bank Transfer</p>
          <p className="text-3xl font-black text-stone-900 mt-2">{formatINR(bankIn - bankOut)}</p>
          <p className="text-[11px] text-stone-500 mt-2">In: {formatINR(bankIn)} • Out: {formatINR(bankOut)}</p>
        </div>

        <div className="bg-white shadow-sm border border-amber-500/30 rounded-2xl p-5">
          <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> Udhaar Given ({selectedDate})</p>
          <p className="text-3xl font-black text-amber-800 mt-2">{formatINR(udhaarToday)}</p>
          <p className="text-[11px] text-stone-500 mt-2">Added to Party Khata Book</p>
        </div>
      </div>

      {/* Itemized Day Book Ledger */}
      <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-extrabold text-stone-900">{shopProfile.name} — Day Book Log ({selectedDate})</h3>
          <span className="text-xs text-stone-500">{entries.length} Entries</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-stone-500 border-b border-amber-200">
              <th className="pb-2.5">TYPE</th>
              <th className="pb-2.5">PARTICULAR / DESCRIPTION</th>
              <th className="pb-2.5">MODE</th>
              <th className="pb-2.5 text-right">IN (+)</th>
              <th className="pb-2.5 text-right">OUT (-)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {entries.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-stone-500">Is date ({selectedDate}) par koi transaction entry nahi hai.</td></tr>
            ) : (
              entries.map((e, i) => (
                <tr key={i} className="hover:bg-amber-50/50">
                  <td className="py-3">
                    {e.type === 'IN' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 font-bold text-[10px]"><ArrowDownLeft className="w-3 h-3" /> JAMA / IN</span>
                    ) : e.type === 'OUT' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 text-red-600 font-bold text-[10px]"><ArrowUpRight className="w-3 h-3" /> KHARCH / OUT</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-800 font-bold text-[10px]">UDHAAR</span>
                    )}
                  </td>
                  <td className="py-3 font-semibold text-stone-900">{e.label}</td>
                  <td className="py-3 text-stone-700 font-semibold">{e.mode}</td>
                  <td className="py-3 text-right font-bold text-emerald-700">{e.type === 'IN' ? formatINR(e.amount) : '—'}</td>
                  <td className="py-3 text-right font-bold text-red-600">{e.type === 'OUT' ? formatINR(e.amount) : (e.type === 'UDHAAR' ? <span className="text-amber-800">{formatINR(e.amount)}</span> : '—')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
