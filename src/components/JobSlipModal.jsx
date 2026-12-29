import React from 'react';
import { X, Printer, MessageCircle, Mail, Phone } from 'lucide-react';
import { formatINR, openWhatsApp, openEmail } from '../utils/format';

export default function JobSlipModal({ job, shopProfile, onClose }) {
  if (!job) return null;
  const due = Math.max(0, Number(job.totalAmount || 0) - Number(job.advance || 0));
  const targetWa = job.whatsapp || job.phone;

  const slipText = `*${shopProfile.name}* — JOB SLIP\nJob ID: ${job.id}\nClient: ${job.client}\nService: ${job.serviceType}\nWork: ${job.description}\nStage: *${job.stage}*\nDelivery: ${job.deliveryDate}\nTotal: ${formatINR(job.totalAmount)} | Advance: ${formatINR(job.advance)}\n*Balance Due: ${formatINR(due)}*\nPh: ${shopProfile.phone}`;

  const sendSlipWhatsApp = () => openWhatsApp(targetWa, slipText);
  const sendSlipEmail = () => openEmail(job.email || prompt('Party ka Email address dalein:') || '', `Job Slip ${job.id} — ${shopProfile.name}`, slipText.replace(/\*/g, ''));

  return (
    <div className="print-modal-wrapper fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="print-sheet w-full max-w-md">
        <div className="no-print flex justify-between items-center mb-3 bg-[#141923] border border-yellow-400/40 rounded-2xl p-3">
          <span className="text-xs font-bold text-yellow-400">Job Slip Preview</span>
          <div className="flex gap-1.5">
            <button onClick={sendSlipWhatsApp} className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-extrabold flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</button>
            <button onClick={sendSlipEmail} className="px-2.5 py-1.5 rounded-lg bg-blue-500 text-white text-xs font-bold flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email</button>
            <button onClick={() => window.print()} className="px-2.5 py-1.5 rounded-lg bg-yellow-400 text-black text-xs font-extrabold flex items-center gap-1"><Printer className="w-3.5 h-3.5" /> Print</button>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-300"><X className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="print-sheet bg-white text-slate-900 rounded-2xl border-2 border-yellow-400 p-6 space-y-4">
          <div className="border-b-2 border-slate-900 pb-3 text-center">
            <h1 className="text-xl font-black tracking-wide">{shopProfile.name}</h1>
            <p className="text-[11px] text-slate-600">{shopProfile.tagline}</p>
            <p className="text-[10px] text-slate-500 mt-1 inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {shopProfile.phone}</span>
              <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {shopProfile.email}</span>
            </p>
            <div>
              <span className="inline-block mt-2 px-3 py-0.5 rounded-full bg-yellow-300 text-black text-[10px] font-black uppercase">JOB / REPAIR TOKEN</span>
            </div>
          </div>

          <div className="text-xs space-y-1.5">
            <div className="flex justify-between"><span className="text-slate-500">Token / Job ID</span><span className="font-mono font-bold">{job.id}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Customer / School</span><span className="font-bold">{job.client}</span></div>
            <div className="flex justify-between items-center"><span className="text-slate-500 inline-flex items-center gap-1"><Phone className="w-3 h-3 text-sky-600" /> Mobile</span><span>{job.phone || '—'}</span></div>
            {job.whatsapp && <div className="flex justify-between items-center"><span className="text-slate-500 inline-flex items-center gap-1"><MessageCircle className="w-3 h-3 text-emerald-600" /> WhatsApp</span><span>{job.whatsapp}</span></div>}
            {job.email && <div className="flex justify-between items-center"><span className="text-slate-500 inline-flex items-center gap-1"><Mail className="w-3 h-3 text-amber-600" /> Email</span><span>{job.email}</span></div>}
            <div className="flex justify-between"><span className="text-slate-500">Service Type</span><span className="font-bold">{job.serviceType}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Stage</span><span className="font-bold uppercase">{job.stage}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Delivery Date</span><span className="font-bold">{job.deliveryDate}</span></div>
          </div>

          <div className="bg-slate-100 rounded-xl p-3 text-xs">
            <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Work Details</p>
            <p className="font-semibold text-slate-800">{job.description}</p>
          </div>

          <div className="border-t-2 border-dashed border-slate-300 pt-3 text-xs space-y-1">
            <div className="flex justify-between"><span>Total Amount</span><span className="font-bold">{formatINR(job.totalAmount)}</span></div>
            <div className="flex justify-between text-emerald-700"><span>Advance Paid</span><span className="font-bold">{formatINR(job.advance)}</span></div>
            <div className="flex justify-between text-sm font-black pt-1 border-t border-slate-300"><span>Balance Due</span><span>{formatINR(due)}</span></div>
          </div>
          <p className="text-[10px] text-center text-slate-500">Please bring this slip at the time of delivery.</p>
        </div>
      </div>
    </div>
  );
}
