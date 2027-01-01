import React, { useState } from 'react';
import { Plus, ArrowRight, Printer, Pencil, Trash2, X, User, Phone, MessageCircle, Mail, ArrowUpRight } from 'lucide-react';
import { formatINR } from '../utils/format';

const STAGES = ['Design', 'Printing', 'Ready', 'Delivered'];
const EMPTY_FORM = { client: '', phone: '', whatsapp: '', email: '', serviceType: 'School ID Cards', description: '', stage: 'Design', totalAmount: '', advance: '', deliveryDate: new Date().toISOString().slice(0, 10), orientation: 'Vertical', lanyardSize: '16mm Satin', hookType: 'Dog Hook', designApproved: 'Pending' };

export default function JobOrders({ jobOrders, onSaveJob, onDeleteJob, onAdvanceStage, onViewSlip, onShareJobTrack }) {
  const [filter, setFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const filtered = filter === 'All' ? jobOrders : jobOrders.filter((j) => j.stage === filter);
  const openAdd = () => { setEditingId(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (job) => { setEditingId(job.id); setForm({ whatsapp: job.phone || '', email: '', ...job }); setShowModal(true); };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.client.trim() || !form.description.trim()) return;
    onSaveJob({
      ...form,
      id: editingId || `JOB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      client: form.client.trim(),
      description: form.description.trim(),
      whatsapp: form.whatsapp || form.phone || '',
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
            <button key={st} onClick={() => setFilter(st)} className={`px-4 py-1.5 rounded-full text-xs font-bold ${filter === st ? 'bg-amber-400 text-black' : 'bg-white shadow-sm border border-amber-200 text-stone-700'}`}>
              {st} ({st === 'All' ? jobOrders.length : jobOrders.filter((j) => j.stage === st).length})
            </button>
          ))}
        </div>
        <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> New Job Order / Repair Token
        </button>
      </div>

      <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-stone-500 border-b border-amber-200">
              <th className="pb-3">JOB ID</th>
              <th className="pb-3">CLIENT / CONTACT</th>
              <th className="pb-3">SERVICE &amp; DETAILS</th>
              <th className="pb-3">STAGE</th>
              <th className="pb-3">ADV / DUE</th>
              <th className="pb-3">DELIVERY</th>
              <th className="pb-3 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-stone-500">Is stage me koi job order nahi hai.</td></tr>
            ) : (
              filtered.map((job) => {
                const due = Math.max(0, Number(job.totalAmount || 0) - Number(job.advance || 0));
                const nextIdx = STAGES.indexOf(job.stage) + 1;
                return (
                  <tr key={job.id} className="hover:bg-amber-50/50">
                    <td className="py-3 font-mono font-bold text-amber-700">{job.id}</td>
                    <td className="py-3">
                      <p className="font-bold text-stone-900">{job.client}</p>
                      <div className="flex flex-wrap gap-x-2.5 text-[10px] text-stone-500 mt-0.5">
                        {job.phone && <span className="inline-flex items-center gap-1"><Phone className="w-2.5 h-2.5 text-sky-700" /> {job.phone}</span>}
                        {job.whatsapp && <span className="inline-flex items-center gap-1 text-emerald-700"><MessageCircle className="w-2.5 h-2.5" /> {job.whatsapp}</span>}
                        {job.email && <span className="inline-flex items-center gap-1 text-amber-800"><Mail className="w-2.5 h-2.5" /> {job.email}</span>}
                      </div>
                    </td>
                    <td className="py-3">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">{job.serviceType}</span>
                      <p className="text-stone-700 mt-1">{job.description}</p>
                      {(job.orientation || job.lanyardSize || job.designApproved) && (
                        <p className="text-[10px] text-amber-800 font-semibold mt-0.5">{job.orientation || ""} • {job.lanyardSize || ""} • {job.hookType || ""} • Design: <strong>{job.designApproved || "Pending"}</strong></p>
                      )}
                    </td>
                    <td className="py-3"><span className="px-2 py-0.5 rounded bg-amber-200/80 text-amber-800 font-bold">{job.stage}</span></td>
                    <td className="py-3"><span className="text-emerald-700 block">Adv: {formatINR(job.advance)}</span><span className="text-amber-800 font-bold">Due: {formatINR(due)}</span></td>
                    <td className="py-3 text-stone-700">{job.deliveryDate}</td>
                    <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                      {nextIdx < STAGES.length && (
                        <button onClick={() => onAdvanceStage(job.id, STAGES[nextIdx])} className="px-2 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-800 hover:bg-amber-400 hover:text-black font-bold inline-flex items-center gap-1">
                          {STAGES[nextIdx]} <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                      <button onClick={() => openEdit(job)} title="Edit Job" className="p-1.5 rounded-lg bg-[#FAF3DC] text-amber-700 hover:bg-amber-400 hover:text-black inline-flex"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onViewSlip(job)} title="View / Print Slip" className="p-1.5 rounded-lg bg-[#FAF3DC] text-stone-800 hover:bg-amber-200/70 inline-flex"><Printer className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onDeleteJob(job.id)} title="Delete Job" className="p-1.5 rounded-lg bg-[#FAF3DC] text-red-600 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-stone-950/60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit} className="bg-white shadow-sm border border-amber-300 rounded-2xl p-6 w-full max-w-md space-y-3">
            <div className="flex justify-between items-center"><h3 className="text-base font-bold text-amber-700">{editingId ? 'Edit Job Order' : 'New Job Order / Repair Token'}</h3><button type="button" onClick={() => setShowModal(false)}><X className="w-5 h-5 text-stone-500" /></button></div>
            <div className="relative">
              <User className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
              <input autoFocus required placeholder="Client / School Name" value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-9 pr-3 py-2 text-sm text-stone-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-sky-700 absolute left-3 top-2.5" />
                <input placeholder="Mobile Number" value={form.phone} onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, phone: v, whatsapp: !f.whatsapp || f.whatsapp === f.phone ? v : f.whatsapp })); }} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" />
              </div>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-2.5" />
                <input placeholder="WhatsApp Number" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-amber-600 absolute left-3 top-2.5" />
                <input type="email" placeholder="Email (Optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl pl-8 pr-2.5 py-2 text-xs text-stone-900" />
              </div>
              <select value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                <option>School ID Cards</option><option>Custom Lanyards</option><option>PVC Badges</option><option>Diary Covers</option><option>Raincoat Repair</option>
              </select>
            </div>
            <textarea required rows={2} placeholder="Order Details" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-sm text-stone-900" />
            <div className="grid grid-cols-2 gap-2 bg-[#FFFDF5] border border-amber-200 rounded-xl p-2.5">
              <div>
                <label className="text-[9px] text-stone-500 font-bold block">Card Orientation</label>
                <select value={form.orientation || 'Vertical'} onChange={(e) => setForm({ ...form, orientation: e.target.value })} className="w-full bg-white border border-amber-200 rounded-lg px-2 py-1 text-[11px] text-stone-900">
                  <option>Vertical</option><option>Horizontal</option><option>N/A</option>
                </select>
              </div>
              <div>
                <label className="text-[9px] text-stone-500 font-bold block">Lanyard Size</label>
                <select value={form.lanyardSize || '16mm Satin'} onChange={(e) => setForm({ ...form, lanyardSize: e.target.value })} className="w-full bg-white border border-amber-200 rounded-lg px-2 py-1 text-[11px] text-stone-900">
                  <option>16mm Satin</option><option>20mm Satin</option><option>Tubular</option><option>No Lanyard</option>
                </select>
              </div>
              <div>
                <label className="text-[9px] text-stone-500 font-bold block">Hook / Clip Type</label>
                <select value={form.hookType || 'Dog Hook'} onChange={(e) => setForm({ ...form, hookType: e.target.value })} className="w-full bg-white border border-amber-200 rounded-lg px-2 py-1 text-[11px] text-stone-900">
                  <option>Dog Hook</option><option>Fish Hook</option><option>Metal Clip</option><option>Yo-Yo Reel</option><option>None</option>
                </select>
              </div>
              <div>
                <label className="text-[9px] text-stone-500 font-bold block">Design Approved?</label>
                <select value={form.designApproved || 'Pending'} onChange={(e) => setForm({ ...form, designApproved: e.target.value })} className="w-full bg-white border border-amber-200 rounded-lg px-2 py-1 text-[11px] text-stone-900 font-bold">
                  <option>Pending</option><option>Approved (Yes)</option><option>Sample Given</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900">
                {STAGES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-2 py-2 text-xs text-stone-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" placeholder="Total ₹" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-sm text-stone-900" />
              <input type="number" placeholder="Advance ₹" value={form.advance} onChange={(e) => setForm({ ...form, advance: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-sm text-stone-900" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-sm">
              {editingId ? 'Update Job Order' : 'Save Job Order'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
