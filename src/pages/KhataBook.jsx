import React, { useState } from 'react';
import { Plus, MessageCircle, Printer, UserPlus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { formatINR, openWhatsApp } from '../utils/format';

export default function KhataBook({ shopProfile, customers, onSaveCustomer, onDeleteCustomer, onRecordJama, onClearHisaab, onEditLedgerRow, onDeleteLedgerRow }) {
  const [selectedId, setSelectedId] = useState(customers[0]?.id || '');
  const selected = customers.find((c) => c.id === selectedId) || customers[0];

  const getTotals = (cust) => {
    const udhaar = cust.ledger.reduce((s, l) => s + Number(l.udhaar || 0), 0);
    const jama = cust.ledger.reduce((s, l) => s + Number(l.jama || 0), 0);
    return { udhaar, jama, due: Math.max(0, udhaar - jama) };
  };

  const handleAddOrEditParty = (existing = null) => {
    const name = prompt('Party / School ka naam:', existing?.name || '');
    if (!name) return;
    const phone = prompt('WhatsApp Mobile Number:', existing?.phone || '') || '';
    const email = prompt('Email Address (Optional):', existing?.email || '') || '';
    const type = prompt('Type (Wholesale / School / Retail):', existing?.type || 'Wholesale') || 'Wholesale';
    const city = prompt('City / Area:', existing?.city || 'Jabalpur') || 'Jabalpur';
    const id = existing?.id || `CUST-${Date.now()}`;
    onSaveCustomer({
      id,
      name,
      phone,
      email,
      type,
      city,
      creditLimit: existing?.creditLimit || 50000,
      runningSheet: existing?.runningSheet || [],
      ledger: existing?.ledger || [],
    }, !!existing);
    setSelectedId(id);
  };

  const handleJama = () => {
    if (!selected) return;
    const amt = Number(prompt(`${selected.name} se kitna payment (Jama) mila (₹)?`));
    if (!amt || amt <= 0) return;
    const mode = prompt('Payment Mode (Cash / UPI / Bank):', 'UPI') || 'Cash';
    onRecordJama(selected.id, amt, mode);
  };

  const handleHisaabClear = () => {
    if (!selected) return;
    const { due } = getTotals(selected);
    if (due <= 0) return alert('Hisaab pehle se ₹0 clear hai!');
    const received = Number(prompt(`Total Pending: ${formatINR(due)}\nParty ne final kitna paisa diya (baaki Chhoot/Settlement me clear hoga)?`, String(due)));
    if (isNaN(received) || received < 0) return;
    onClearHisaab(selected.id, received, Math.max(0, due - received));
  };

  const handleEditRow = (idx, row) => {
    const particular = prompt('Particular / Description edit karein:', row.particular);
    if (particular === null) return;
    const udhaar = Number(prompt('Udhaar (+) amount (₹):', String(row.udhaar)) || 0);
    const jama = Number(prompt('Jama (-) amount (₹):', String(row.jama)) || 0);
    const date = prompt('Date (YYYY-MM-DD):', row.date) || row.date;
    onEditLedgerRow(selected.id, idx, { ...row, particular, udhaar, jama, date });
  };

  const totals = selected ? getTotals(selected) : { udhaar: 0, jama: 0, due: 0 };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="no-print lg:col-span-4 bg-[#141923] border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Parties ({customers.length})</h2>
          <button onClick={() => handleAddOrEditParty(null)} className="px-2.5 py-1.5 rounded-lg bg-yellow-400 text-black text-xs font-extrabold flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" /> Add Party</button>
        </div>
        <div className="space-y-2 max-h-[65vh] overflow-y-auto">
          {customers.map((c) => {
            const t = getTotals(c);
            return (
              <div key={c.id} onClick={() => setSelectedId(c.id)} className={`cursor-pointer p-3.5 rounded-xl border ${selected?.id === c.id ? 'bg-yellow-400/10 border-yellow-400' : 'bg-[#0D1017] border-slate-800'}`}>
                <div className="flex justify-between items-start">
                  <div><p className="text-sm font-bold text-white">{c.name}</p><p className="text-[11px] text-slate-400">{c.phone} • {c.type}</p></div>
                  <p className={`text-sm font-extrabold ${t.due > 0 ? 'text-yellow-400' : 'text-emerald-400'}`}>{formatINR(t.due)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="lg:col-span-8 bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">{selected.name}</h2>
                <button onClick={() => handleAddOrEditParty(selected)} className="no-print p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black" title="Edit Party"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => { if (confirm(`Delete ${selected.name}?`)) onDeleteCustomer(selected.id); }} className="no-print p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20" title="Delete Party"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <p className="text-xs text-slate-400">{selected.phone} • {selected.city} • {selected.email || 'No Email'}</p>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <button onClick={handleJama} className="px-3 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1"><Plus className="w-4 h-4" /> Record Jama</button>
              <button onClick={handleHisaabClear} className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 hover:bg-emerald-500 hover:text-black font-extrabold text-xs flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Hisaab Clear (₹0)</button>
              <button onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-[#0D1017] border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"><Printer className="w-3.5 h-3.5" /> Print</button>
              <button onClick={() => openWhatsApp(selected.phone, `Namaste ${selected.name}, *${shopProfile.name}* ki taraf se reminder hai ki aapka *${formatINR(totals.due)}* balance pending hai. UPI ID: ${shopProfile.upiId || shopProfile.phone}`)} className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-3.5"><p className="text-[11px] text-slate-400">Total Udhaar</p><p className="text-xl font-extrabold text-white mt-1">{formatINR(totals.udhaar)}</p></div>
            <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-3.5"><p className="text-[11px] text-slate-400">Total Jama</p><p className="text-xl font-extrabold text-emerald-400 mt-1">{formatINR(totals.jama)}</p></div>
            <div className="bg-yellow-400/10 border border-yellow-400/40 rounded-xl p-3.5"><p className="text-[11px] text-yellow-300">Net Balance Due</p><p className="text-xl font-extrabold text-yellow-400 mt-1">{formatINR(totals.due)}</p></div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="text-slate-400 border-b border-slate-800"><th className="pb-2">DATE</th><th className="pb-2">PARTICULAR</th><th className="pb-2 text-right">UDHAAR</th><th className="pb-2 text-right">JAMA</th><th className="no-print pb-2 text-right">EDIT / DEL</th></tr></thead>
              <tbody className="divide-y divide-slate-800/80">
                {selected.ledger.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">Is party ka abhi koi ledger entry nahi hai.</td></tr>
                ) : (
                  selected.ledger.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-3 text-slate-400">{row.date}</td>
                      <td className="py-3 text-slate-200">{row.particular}</td>
                      <td className="py-3 text-right text-red-400 font-semibold">{row.udhaar > 0 ? formatINR(row.udhaar) : '—'}</td>
                      <td className="py-3 text-right text-emerald-400 font-semibold">{row.jama > 0 ? formatINR(row.jama) : '—'}</td>
                      <td className="no-print py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button onClick={() => handleEditRow(idx, row)} className="p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Pencil className="w-3 h-3" /></button>
                        <button onClick={() => { if (confirm('Delete this ledger entry?')) onDeleteLedgerRow(selected.id, idx); }} className="p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3 h-3" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
