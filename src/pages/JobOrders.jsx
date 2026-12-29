import React, { useState } from 'react';
import { Plus, ArrowRight, Printer, Pencil, Trash2, X } from 'lucide-react';
import { formatINR } from '../utils/format';

const STAGES = ['Design', 'Printing', 'Ready', 'Delivered'];
const EMPTY_FORM = { client: '', phone: '', serviceType: 'School ID Cards', description: '', stage: 'Design', totalAmount: '', advance: '', deliveryDate: new Date().toISOString().slice(0, 10) };

export default function JobOrders({ jobOrders, onSaveJob, onDeleteJob, onAdvanceStage, onViewSlip }) {
  const [filter, setFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const filtered = filter === 'All' ? jobOrders : jobOrders.filter((j) => j.stage === filter);
  const openAdd = () => { setEditingId(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (job) => { setEditingId(job.id); setForm({ ...job }); setShowModal(true); };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.client || !form.description) return;
    onSaveJob({
      ...form,
      id: editingId || `JOB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      totalAmount: Number(form.totalAmount || 0),
      advance: Number(form.advance || 0),
    }, !!editingId);
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['All', ...STAGES].map((st) => (
            <button key={st} onClick={() => setFilter(st)} className={`px-4 py-1.5 rounded-full text-xs font-bold ${filter === st ? 'bg-yellow-400 text-black' : 'bg-[#141923] border border-slate-800 text-slate-300'}`}>
              {st} ({st === 'All' ? jobOrders.length : jobOrders.filter((j) => j.stage === st).length})
            </button>
          ))}
        </div>
        <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> New Job Order / Repair Token
        </button>
      </div>

      <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="pb-3">JOB ID</th>
              <th className="pb-3">CLIENT / SCHOOL</th>
              <th className="pb-3">SERVICE &amp; DETAILS</th>
              <th className="pb-3">STAGE</th>
              <th className="pb-3">ADV / DUE</th>
              <th className="pb-3">DELIVERY</th>
              <th className="pb-3 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-slate-500">Is stage me koi job order nahi hai.</td></tr>
            ) : (
              filtered.map((job) => {
                const due = Math.max(0, Number(job.totalAmount || 0) - Number(job.advance || 0));
                const nextIdx = STAGES.indexOf(job.stage) + 1;
                return (
                  <tr key={job.id} className="hover:bg-slate-800/30">
                    <td className="py-3 font-mono font-bold text-yellow-400">{job.id}</td>
                    <td className="py-3 font-bold text-white">{job.client}<span className="block text-[10px] text-slate-400 font-normal">{job.phone}</span></td>
                    <td className="py-3">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-yellow-400/15 text-yellow-300 font-semibold">{job.serviceType}</span>
                      <p className="text-slate-300 mt-1">{job.description}</p>
                    </td>
                    <td className="py-3"><span className="px-2 py-0.5 rounded bg-yellow-400/20 text-yellow-300 font-bold">{job.stage}</span></td>
                    <td className="py-3"><span className="text-emerald-400 block">Adv: {formatINR(job.advance)}</span><span className="text-yellow-300 font-bold">Due: {formatINR(due)}</span></td>
                    <td className="py-3 text-slate-300">{job.deliveryDate}</td>
                    <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                      {nextIdx < STAGES.length && (
                        <button onClick={() => onAdvanceStage(job.id, STAGES[nextIdx])} className="px-2 py-1 rounded-lg bg-yellow-400/15 border border-yellow-400/30 text-yellow-300 hover:bg-yellow-400 hover:text-black font-bold inline-flex items-center gap-1">
                          {STAGES[nextIdx]} <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                      <button onClick={() => openEdit(job)} title="Edit Job" className="p-1.5 rounded-lg bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onViewSlip(job)} title="View / Print Slip" className="p-1.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 inline-flex"><Printer className="w-3.5 h-3.5" /></button>
                      <button onClick={() => { if (confirm(`Delete ${job.id}?`)) onDeleteJob(job.id); }} title="Delete Job" className="p-1.5 rounded-lg bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit} className="bg-[#141923] border border-yellow-400/40 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center"><h3 className="text-base font-bold text-yellow-400">{editingId ? 'Edit Job Order' : 'New Job Order / Repair Token'}</h3><button type="button" onClick={() => setShowModal(false)}><X className="w-5 h-5 text-slate-400" /></button></div>
            <input required placeholder="Client / School Name" value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-sm text-white" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="WhatsApp Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
              <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                <option>School ID Cards</option><option>Custom Lanyards</option><option>PVC Badges</option><option>Diary Covers</option><option>Raincoat Repair</option>
              </select>
            </div>
            <textarea required rows={2} placeholder="Order Details" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-sm text-white" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                {STAGES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-2 py-2 text-xs text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" placeholder="Total ₹" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-sm text-white" />
              <input type="number" placeholder="Advance ₹" value={form.advance} onChange={(e) => setForm({ ...form, advance: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-sm text-white" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-sm">
              {editingId ? 'Update Job Order' : 'Save Job Order'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
