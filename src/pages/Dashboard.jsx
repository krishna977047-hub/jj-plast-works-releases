import React, { useMemo } from 'react';
import {
  TrendingUp, Wallet, BookOpen, Briefcase, AlertTriangle, ArrowUpRight,
  Trash2, CheckCircle2, Eye, Pencil, RotateCcw, Lock,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatINR } from '../utils/format';

export default function Dashboard({
  invoices, items, customers, jobOrders, expenses = [],
  setActiveTab, onToggleInvoiceStatus, onDeleteInvoice, onViewBill, onEditBill, onSalesReturn, adminLocked,
}) {
  const totalSales = invoices.reduce((s, inv) => s + Number(inv.grandTotal || 0), 0);
  const cashTotal = invoices.reduce((s, i) => {
    if (i.paymentMode === 'Cash') return s + Number(i.grandTotal || 0);
    if (i.paymentMode === 'Partial' && (i.paidMode || 'Cash') === 'Cash') return s + Number(i.paidAmount || 0);
    return s;
  }, 0);
  const upiTotal = invoices.reduce((s, i) => {
    if (i.paymentMode === 'UPI') return s + Number(i.grandTotal || 0);
    if (i.paymentMode === 'Partial' && i.paidMode === 'UPI') return s + Number(i.paidAmount || 0);
    return s;
  }, 0);
  const collectionTotal = cashTotal + upiTotal;

  const pendingUdhaar = customers.reduce((sum, c) => sum + Math.max(0, (c.ledger || []).reduce((a, l) => a + (Number(l.udhaar || 0) - Number(l.jama || 0)), 0)), 0);
  const activeJobs = jobOrders.filter((j) => j.stage !== 'Delivered');
  const lowStockItems = items.filter((i) => i.stock <= i.minStock && i.minStock > 0);

  const chartData = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      const rev = invoices
        .filter((inv) => String(inv.date || '').startsWith(ym))
        .reduce((s, inv) => s + Number(inv.grandTotal || 0), 0);
      const exp = expenses
        .filter((ex) => String(ex.date || '').startsWith(ym))
        .reduce((s, ex) => s + Number(ex.amount || 0), 0);
      months.push({ month: label, revenue: rev, profit: Math.max(0, rev - exp) });
    }
    return months;
  }, [invoices, expenses]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-yellow-400" /> Total Sales</span>
            <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">{invoices.length} Bills</span>
          </div>
          <p className="text-3xl font-extrabold text-white mt-3">{formatINR(totalSales)}</p>
          <p className="text-xs text-slate-400 mt-2">Cash: {formatINR(cashTotal)} • UPI: {formatINR(upiTotal)}</p>
        </div>

        <div onClick={() => setActiveTab('daybook')} className="cursor-pointer bg-[#141923] border border-slate-800 hover:border-yellow-400/50 rounded-2xl p-5 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span className="flex items-center gap-2"><Wallet className="w-4 h-4 text-yellow-400" /> Cash &amp; UPI Collection</span>
            <ArrowUpRight className="w-4 h-4 text-yellow-400" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3">{formatINR(collectionTotal)}</p>
          <div className="w-full h-1.5 bg-slate-800 rounded-full mt-3 overflow-hidden flex">
            <div className="bg-yellow-400 h-full" style={{ width: `${collectionTotal ? Math.round((cashTotal / collectionTotal) * 100) : 0}%` }} />
            <div className="bg-amber-600 h-full" style={{ width: `${collectionTotal ? Math.round((upiTotal / collectionTotal) * 100) : 0}%` }} />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5 flex justify-between">
            <span>Cash {collectionTotal ? Math.round((cashTotal / collectionTotal) * 100) : 0}%</span>
            <span>Open Aaj Ka Hisaab →</span>
          </p>
        </div>

        <div onClick={() => setActiveTab('khata')} className="cursor-pointer bg-gradient-to-br from-yellow-500/15 to-[#141923] border border-yellow-400/30 rounded-2xl p-5 hover:border-yellow-400 transition">
          <div className="flex items-center justify-between text-yellow-300 text-xs font-medium">
            <span className="flex items-center gap-2"><BookOpen className="w-4 h-4" /> Pending Udhaar (Khata)</span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
          <p className="text-3xl font-extrabold text-yellow-400 mt-3">{formatINR(pendingUdhaar)}</p>
          <p className="text-xs text-slate-300 mt-2">{customers.length} Parties • Click to Manage</p>
        </div>

        <div onClick={() => setActiveTab('jobs')} className="cursor-pointer bg-[#141923] border border-slate-800 rounded-2xl p-5 hover:border-yellow-400/40 transition">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-yellow-400" /> Active Job Orders</span>
            <ArrowUpRight className="w-4 h-4 text-yellow-400" />
          </div>
          <p className="text-3xl font-extrabold text-yellow-400 mt-3">{activeJobs.length} Active</p>
          <p className="text-xs text-slate-400 mt-2">{activeJobs.filter((j) => j.stage === 'Ready').length} Ready • {lowStockItems.length} Low Stock</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[#141923] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Sales &amp; Net Cash Analytics</h2>
              <p className="text-xs text-slate-400">Live 6 Months Revenue {adminLocked ? '(Net Profit Hidden — Admin Locked)' : 'vs Net Cash'}</p>
            </div>
            {adminLocked && <span className="text-[10px] px-2.5 py-1 rounded-full bg-yellow-400/15 text-yellow-300 font-bold flex items-center gap-1"><Lock className="w-3 h-3" /> Profit Masked</span>}
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#FACC15" stopOpacity={0.45} /><stop offset="95%" stopColor="#FACC15" stopOpacity={0.0} /></linearGradient>
                  <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#34D399" stopOpacity={0.35} /><stop offset="95%" stopColor="#34D399" stopOpacity={0.0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2534" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={11} tickFormatter={(v) => (v >= 1000 ? `₹${v / 1000}k` : `₹${v}`)} />
                <Tooltip contentStyle={{ backgroundColor: '#0D1017', borderColor: '#FACC15', borderRadius: '12px', fontSize: '12px' }} formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#FACC15" strokeWidth={2.5} fill="url(#revGrad)" />
                {!adminLocked && <Area type="monotone" dataKey="profit" name="Net Cash" stroke="#34D399" strokeWidth={2} fill="url(#profGrad)" />}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-yellow-400" /> Low Stock</h2>
            <button onClick={() => setActiveTab('inventory')} className="text-xs text-yellow-400 hover:underline font-semibold">Manage</button>
          </div>
          <div className="space-y-2.5 overflow-y-auto max-h-60 pr-1">
            {items.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <p className="text-xs text-slate-400">Abhi Inventory me koi item add nahi hai.</p>
                <button onClick={() => setActiveTab('inventory')} className="text-xs px-3 py-1.5 rounded-lg bg-yellow-400 text-black font-bold hover:bg-yellow-300">+ Add First Item</button>
              </div>
            ) : lowStockItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">Sabhi items ka stock full hai!</p>
            ) : (
              lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-[#0D1017] border border-slate-800">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-semibold text-slate-100 truncate">{item.name}</p>
                    <span className="text-[11px] text-slate-400">{item.stock} {item.unit} left</span>
                  </div>
                  <button onClick={() => setActiveTab('inventory')} className="shrink-0 text-xs px-2.5 py-1 rounded-lg border border-yellow-400/40 text-yellow-400 hover:bg-yellow-400 hover:text-black font-semibold">Restock</button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white">Recent Invoices (View / Edit / Return / Delete)</h2>
          <button onClick={() => setActiveTab('pos')} className="text-xs px-3 py-1.5 rounded-lg bg-yellow-400 text-black font-bold hover:bg-yellow-300">+ New Bill</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800">
                <th className="pb-3">BILL NO</th><th className="pb-3">DATE</th><th className="pb-3">CUSTOMER</th><th className="pb-3">MODE</th><th className="pb-3 text-right">TOTAL</th><th className="pb-3 text-right">STATUS</th><th className="pb-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {invoices.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-500">Abhi koi bill save nahi hai. "+ New Bill" se apna pehla bill banayein.</td></tr>
              ) : (
                invoices.slice(0, 20).map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-800/30">
                    <td className="py-3 font-mono text-yellow-400 font-semibold">{inv.id}</td>
                    <td className="py-3 text-slate-400">{inv.date}</td>
                    <td className="py-3 text-slate-100 font-medium">{inv.customerName}</td>
                    <td className="py-3 text-slate-300">{inv.paymentMode}{inv.paymentMode === 'Partial' ? ` (${inv.paidMode || 'Cash'})` : ''}</td>
                    <td className="py-3 text-right font-bold text-white">{formatINR(inv.grandTotal)}</td>
                    <td className="py-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : inv.status === 'PARTIAL'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-yellow-500/20 text-yellow-300'
                      }`}>{inv.status}</span>
                    </td>
                    <td className="py-3 text-right space-x-1 whitespace-nowrap">
                      <button onClick={() => onViewBill(inv)} title="View / PDF / WhatsApp" className="p-1.5 rounded-lg bg-yellow-400/15 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Eye className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onEditBill(inv)} title="Edit Bill in POS" className="p-1.5 rounded-lg bg-slate-800 text-sky-400 hover:bg-sky-500/20 inline-flex"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onSalesReturn(inv)} title="Sales Return / Credit Note" className="p-1.5 rounded-lg bg-slate-800 text-amber-400 hover:bg-amber-500/20 inline-flex"><RotateCcw className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onToggleInvoiceStatus(inv.id)} title="Toggle Paid/Pending" className="p-1.5 rounded-lg bg-slate-800 text-emerald-400 hover:bg-emerald-500/20 inline-flex"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onDeleteInvoice(inv.id)} title="Delete Bill" className="p-1.5 rounded-lg bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
