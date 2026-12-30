import React, { useMemo } from 'react';
import {
  TrendingUp, Wallet, BookOpen, Briefcase, AlertTriangle, ArrowUpRight,
  Trash2, CheckCircle2, Eye, Pencil, RotateCcw, Lock, Copy, Clock,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatINR } from '../utils/format';
import { getInvoicePaymentDays } from '../utils/partyMetrics';

export default function Dashboard({
  invoices, items, customers, jobOrders, expenses = [],
  setActiveTab, onToggleInvoiceStatus, onDeleteInvoice, onViewBill, onEditBill, onDuplicateBill, onSalesReturn, adminLocked,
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
        <div className="bg-white border border-amber-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-amber-600" /> Total Sales</span>
            <span className="text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full font-bold">{invoices.length} Bills</span>
          </div>
          <p className="text-3xl font-black text-stone-900 mt-3">{formatINR(totalSales)}</p>
          <p className="text-xs text-stone-500 mt-2">Cash: {formatINR(cashTotal)} • UPI: {formatINR(upiTotal)}</p>
        </div>

        <div onClick={() => setActiveTab('daybook')} className="cursor-pointer bg-white border border-amber-200 hover:border-amber-400 rounded-2xl p-5 shadow-sm transition">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span className="flex items-center gap-2"><Wallet className="w-4 h-4 text-amber-600" /> Cash &amp; UPI Collection</span>
            <ArrowUpRight className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-black text-stone-900 mt-3">{formatINR(collectionTotal)}</p>
          <div className="w-full h-1.5 bg-amber-100 rounded-full mt-3 overflow-hidden flex">
            <div className="bg-amber-400 h-full" style={{ width: `${collectionTotal ? Math.round((cashTotal / collectionTotal) * 100) : 0}%` }} />
            <div className="bg-amber-700 h-full" style={{ width: `${collectionTotal ? Math.round((upiTotal / collectionTotal) * 100) : 0}%` }} />
          </div>
          <p className="text-[11px] text-stone-500 mt-1.5 flex justify-between">
            <span>Cash {collectionTotal ? Math.round((cashTotal / collectionTotal) * 100) : 0}%</span>
            <span className="text-amber-700 font-bold">Aaj Ka Hisaab →</span>
          </p>
        </div>

        <div onClick={() => setActiveTab('khata')} className="cursor-pointer bg-gradient-to-br from-amber-100 to-white border border-amber-300 rounded-2xl p-5 hover:border-amber-500 shadow-sm transition">
          <div className="flex items-center justify-between text-amber-900 text-xs font-bold">
            <span className="flex items-center gap-2"><BookOpen className="w-4 h-4" /> Pending Udhaar (Khata)</span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
          <p className="text-3xl font-black text-amber-700 mt-3">{formatINR(pendingUdhaar)}</p>
          <p className="text-xs text-stone-600 mt-2">{customers.length} Parties • Trust &amp; Profit Meter</p>
        </div>

        <div onClick={() => setActiveTab('jobs')} className="cursor-pointer bg-white border border-amber-200 rounded-2xl p-5 hover:border-amber-400 shadow-sm transition">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-amber-600" /> Active Job Orders</span>
            <ArrowUpRight className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-black text-stone-900 mt-3">{activeJobs.length} Active</p>
          <p className="text-xs text-stone-500 mt-2">{activeJobs.filter((j) => j.stage === 'Ready').length} Ready • {lowStockItems.length} Low Stock</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-amber-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-stone-900">Sales &amp; Net Cash Analytics</h2>
              <p className="text-xs text-stone-500">Live 6 Months Revenue {adminLocked ? '(Net Profit Hidden — Admin Locked)' : 'vs Net Cash'}</p>
            </div>
            {adminLocked && <span className="text-[10px] px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold flex items-center gap-1"><Lock className="w-3 h-3" /> Profit Masked</span>}
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#EAB308" stopOpacity={0.45} /><stop offset="95%" stopColor="#EAB308" stopOpacity={0.02} /></linearGradient>
                  <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10B981" stopOpacity={0.35} /><stop offset="95%" stopColor="#10B981" stopOpacity={0.02} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E5AB" />
                <XAxis dataKey="month" stroke="#78716C" fontSize={12} />
                <YAxis stroke="#78716C" fontSize={11} tickFormatter={(v) => (v >= 1000 ? `₹${v / 1000}k` : `₹${v}`)} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFDF5', borderColor: '#EAB308', borderRadius: '12px', fontSize: '12px', color: '#1C1917' }} formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#CA8A04" strokeWidth={2.5} fill="url(#revGrad)" />
                {!adminLocked && <Area type="monotone" dataKey="profit" name="Net Cash" stroke="#059669" strokeWidth={2} fill="url(#profGrad)" />}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-amber-200 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-stone-900 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-600" /> Low Stock</h2>
            <button onClick={() => setActiveTab('inventory')} className="text-xs text-amber-700 hover:underline font-bold">Manage</button>
          </div>
          <div className="space-y-2.5 overflow-y-auto max-h-60 pr-1">
            {items.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <p className="text-xs text-stone-500">Abhi Inventory me koi item add nahi hai.</p>
                <button onClick={() => setActiveTab('inventory')} className="text-xs px-3 py-1.5 rounded-lg bg-amber-400 text-stone-950 font-extrabold hover:bg-amber-300">+ Add First Item</button>
              </div>
            ) : lowStockItems.length === 0 ? (
              <p className="text-xs text-stone-500 py-8 text-center">Sabhi items ka stock full hai!</p>
            ) : (
              lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FFFDF5] border border-amber-200">
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-bold text-stone-900 truncate">{item.name}</p>
                    <span className="text-[11px] text-red-600 font-semibold">{item.stock} {item.unit} left</span>
                  </div>
                  <button onClick={() => setActiveTab('inventory')} className="shrink-0 text-xs px-2.5 py-1 rounded-lg border border-amber-400 text-amber-800 hover:bg-amber-400 hover:text-stone-950 font-bold">Restock</button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-amber-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-stone-900">Recent Invoices (View / Duplicate / Edit / Return)</h2>
          <button onClick={() => setActiveTab('pos')} className="text-xs px-3 py-1.5 rounded-lg bg-amber-400 text-stone-950 font-extrabold hover:bg-amber-300">+ New Bill</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-stone-500 border-b border-amber-200 bg-[#FFFDF5]">
                <th className="py-2.5 px-2">BILL NO</th>
                <th className="py-2.5 px-2">DATE</th>
                <th className="py-2.5 px-2">CUSTOMER</th>
                <th className="py-2.5 px-2">PAY SPEED</th>
                <th className="py-2.5 px-2 text-right">TOTAL</th>
                <th className="py-2.5 px-2 text-right">STATUS</th>
                <th className="py-2.5 px-2 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {invoices.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-stone-500">Abhi koi bill save nahi hai. "+ New Bill" se apna pehla bill banayein.</td></tr>
              ) : (
                invoices.slice(0, 20).map((inv) => {
                  const pInfo = getInvoicePaymentDays(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-amber-50/60">
                      <td className="py-3 px-2 font-mono text-amber-800 font-bold">{inv.id}</td>
                      <td className="py-3 px-2 text-stone-500">{inv.date}</td>
                      <td className="py-3 px-2 text-stone-900 font-semibold">{inv.customerName}</td>
                      <td className="py-3 px-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          pInfo.paid
                            ? (pInfo.days <= 7 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900')
                            : (pInfo.days > 15 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-800')
                        }`}>
                          <Clock className="w-2.5 h-2.5" /> {pInfo.label}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-extrabold text-stone-900">{formatINR(inv.grandTotal)}</td>
                      <td className="py-3 px-2 text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : inv.status === 'PARTIAL'
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-amber-200 text-amber-950'
                        }`}>{inv.status}</span>
                      </td>
                      <td className="py-3 px-2 text-right space-x-1 whitespace-nowrap">
                        <button onClick={() => onViewBill(inv)} title="View / PDF / WhatsApp" className="p-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-400 hover:text-stone-950 inline-flex"><Eye className="w-3.5 h-3.5" /></button>
                        <button onClick={() => onDuplicateBill(inv)} title="Duplicate / Reorder Bill" className="p-1.5 rounded-lg bg-stone-100 text-purple-700 hover:bg-purple-100 inline-flex"><Copy className="w-3.5 h-3.5" /></button>
                        <button onClick={() => onEditBill(inv)} title="Edit Bill in POS" className="p-1.5 rounded-lg bg-stone-100 text-sky-700 hover:bg-sky-100 inline-flex"><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => onSalesReturn(inv)} title="Sales Return / Credit Note" className="p-1.5 rounded-lg bg-stone-100 text-amber-700 hover:bg-amber-100 inline-flex"><RotateCcw className="w-3.5 h-3.5" /></button>
                        <button onClick={() => onToggleInvoiceStatus(inv.id)} title="Toggle Paid/Pending" className="p-1.5 rounded-lg bg-stone-100 text-emerald-700 hover:bg-emerald-100 inline-flex"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => onDeleteInvoice(inv.id)} title="Delete Bill" className="p-1.5 rounded-lg bg-stone-100 text-red-600 hover:bg-red-100 inline-flex"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
