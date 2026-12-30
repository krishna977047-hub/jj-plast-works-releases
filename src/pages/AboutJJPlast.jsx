import React, { useState } from 'react';
import {
  IdCard, MapPin, Phone, MessageCircle, Mail, Clock, ShieldCheck,
  Award, CheckCircle2, FileText, QrCode, Keyboard, Pencil, Save, X, Plus, Trash2,
} from 'lucide-react';
import { openWhatsApp, openEmail } from '../utils/format';

export default function AboutJJPlast({ shopProfile, onUpdateProfile, appInfo, stats }) {
  const [editing, setEditing] = useState(false);
  const [draftBio, setDraftBio] = useState(shopProfile.aboutBio || '');
  const [draftTimings, setDraftTimings] = useState(shopProfile.timings || '');
  const [draftSpecialties, setDraftSpecialties] = useState(shopProfile.specialties || []);
  const [newSpec, setNewSpec] = useState('');

  const startEdit = () => {
    setDraftBio(shopProfile.aboutBio || '');
    setDraftTimings(shopProfile.timings || '');
    setDraftSpecialties(shopProfile.specialties || []);
    setEditing(true);
  };

  const handleAddSpec = () => {
    if (!newSpec.trim()) return;
    setDraftSpecialties((prev) => [...prev, newSpec.trim()]);
    setNewSpec('');
  };

  const handleSave = () => {
    onUpdateProfile({
      ...shopProfile,
      aboutBio: draftBio.trim(),
      timings: draftTimings.trim(),
      specialties: draftSpecialties,
    });
    setEditing(false);
  };

  const specialties = shopProfile.specialties || [];

  return (
    <div className="space-y-6">
      {/* Hero Brand Banner */}
      <div className="bg-gradient-to-br from-amber-100 via-[#FFFDF5] to-white border border-amber-300 rounded-2xl p-6 flex flex-wrap items-start justify-between gap-5">
        <div className="flex items-start gap-4 max-w-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-200/80 border-2 border-amber-400 flex items-center justify-center text-amber-700 shrink-0">
            <IdCard className="w-9 h-9" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black tracking-wide text-amber-700">{shopProfile.name}</h1>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">
                Wholesale &amp; Retail
              </span>
            </div>
            <p className="text-sm font-semibold text-stone-800">{shopProfile.tagline}</p>
            <p className="text-xs text-stone-700 leading-relaxed pt-1">
              {shopProfile.aboutBio}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {!editing ? (
            <button onClick={startEdit} className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-extrabold text-xs flex items-center gap-1.5">
              <Pencil className="w-3.5 h-3.5" /> Edit About Details
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={handleSave} className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Save Changes
              </button>
              <button onClick={() => setEditing(false)} className="px-3 py-2 rounded-xl bg-[#FAF3DC] text-stone-700 text-xs font-bold flex items-center gap-1">
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          )}
          <div className="text-right text-[11px] text-stone-500 mt-1">
            <p className="font-semibold text-stone-800 flex items-center justify-end gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" /> Proprietor / Admin: {shopProfile.adminName}
            </p>
            <p className="font-mono text-[10px] text-stone-500 mt-0.5">ERP v{appInfo?.version || '3.7.7'}</p>
          </div>
        </div>
      </div>

      {editing && (
        <div className="bg-white shadow-sm border border-amber-400 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-amber-700">Edit About Bio, Timings &amp; Products List</h3>
          <div className="space-y-2">
            <label className="text-xs text-stone-500 block">Business Introduction (About Bio)</label>
            <textarea rows={3} value={draftBio} onChange={(e) => setDraftBio(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 text-xs text-stone-900 outline-none focus:border-amber-400" />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-stone-500 block">Shop Timings</label>
            <input value={draftTimings} onChange={(e) => setDraftTimings(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 outline-none focus:border-amber-400" />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-stone-500 block">Products &amp; Services Highlights</label>
            <div className="flex gap-2">
              <input value={newSpec} onChange={(e) => setNewSpec(e.target.value)} placeholder="Add new product / service highlight..." className="flex-1 bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
              <button type="button" onClick={handleAddSpec} className="px-3.5 py-2 rounded-xl bg-amber-400 text-black font-extrabold text-xs flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add</button>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
              {draftSpecialties.map((sp, i) => (
                <div key={i} className="flex items-center justify-between bg-[#FFFDF5] border border-amber-200 rounded-lg px-3 py-2 text-xs">
                  <span className="text-stone-800">{sp}</span>
                  <button type="button" onClick={() => setDraftSpecialties((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-600 hover:text-red-700"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Contact Cards Grid with Icons */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-sky-700 text-xs font-bold">
            <Phone className="w-4 h-4" /> Mobile Number
          </div>
          <p className="text-base font-extrabold text-stone-900">{shopProfile.phone}</p>
          <p className="text-[11px] text-stone-500">Direct Shop Enquiry &amp; Orders</p>
        </div>

        <div className="bg-white shadow-sm border border-emerald-500/30 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-emerald-700 text-xs font-bold"><MessageCircle className="w-4 h-4" /> WhatsApp</span>
            <button onClick={() => openWhatsApp(shopProfile.whatsapp || shopProfile.phone, `Namaste ${shopProfile.name}!`)} className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-800 hover:bg-emerald-500 hover:text-black font-bold">Open Chat</button>
          </div>
          <p className="text-base font-extrabold text-stone-900">{shopProfile.whatsapp || shopProfile.phone}</p>
          <p className="text-[11px] text-stone-500">Bills, Samples &amp; Bulk Quotes</p>
        </div>

        <div className="bg-white shadow-sm border border-amber-500/30 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-amber-700 text-xs font-bold"><Mail className="w-4 h-4" /> Email Address</span>
            <button onClick={() => openEmail(shopProfile.email, `Enquiry — ${shopProfile.name}`, '')} className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-800 hover:bg-amber-400 hover:text-black font-bold">Send Mail</button>
          </div>
          <p className="text-sm font-extrabold text-stone-900 truncate" title={shopProfile.email}>{shopProfile.email}</p>
          <p className="text-[11px] text-stone-500">Invoices &amp; School Quotations</p>
        </div>

        <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-700 text-xs font-bold">
            <Clock className="w-4 h-4" /> Shop Timings
          </div>
          <p className="text-xs font-bold text-stone-900 leading-snug">{shopProfile.timings || 'Mon – Sat: 10:30 AM – 8:30 PM'}</p>
          <p className="text-[11px] text-stone-500">Jabalpur, Madhya Pradesh</p>
        </div>
      </div>

      {/* Main Details: Address + Tax/UPI + Specialties */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white shadow-sm border border-amber-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-amber-700 flex items-center gap-2">
            <Award className="w-5 h-5" /> Hamare Products &amp; Services
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {specialties.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5 bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-stone-800">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-700" /> Shop Address &amp; Billing Details
            </h2>
            <p className="text-xs text-stone-700 leading-relaxed bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
              {shopProfile.address}
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
                <p className="text-[10px] text-stone-500 flex items-center gap-1"><FileText className="w-3 h-3 text-amber-700" /> Udyam / MSME No.</p>
                <p className="font-mono font-bold text-stone-900 mt-1 text-[10.5px] truncate">{shopProfile.msmeRegNo || '—'}</p>
              </div>
              <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3">
                <p className="text-[10px] text-stone-500 flex items-center gap-1"><QrCode className="w-3 h-3 text-emerald-700" /> UPI ID</p>
                <p className="font-mono font-bold text-amber-800 mt-1 truncate">{shopProfile.upiId || '—'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white shadow-sm border border-amber-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-amber-700 flex items-center gap-2">
              <Keyboard className="w-4 h-4" /> Software Info &amp; Shortcuts
            </h2>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-2.5"><p className="text-lg font-black text-stone-900">{stats.items}</p><p className="text-[10px] text-stone-500">SKUs</p></div>
              <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-2.5"><p className="text-lg font-black text-amber-700">{stats.parties}</p><p className="text-[10px] text-stone-500">Parties</p></div>
              <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-2.5"><p className="text-lg font-black text-emerald-700">{stats.bills}</p><p className="text-[10px] text-stone-500">Bills</p></div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-700 pt-1">
              <div className="bg-[#FFFDF5] rounded-lg px-2.5 py-1.5 flex justify-between"><span>POS Billing</span><kbd className="font-mono text-amber-700 font-bold">F1</kbd></div>
              <div className="bg-[#FFFDF5] rounded-lg px-2.5 py-1.5 flex justify-between"><span>Job Orders</span><kbd className="font-mono text-amber-700 font-bold">F2</kbd></div>
              <div className="bg-[#FFFDF5] rounded-lg px-2.5 py-1.5 flex justify-between"><span>Quick Search</span><kbd className="font-mono text-amber-700 font-bold">Ctrl+K</kbd></div>
              <div className="bg-[#FFFDF5] rounded-lg px-2.5 py-1.5 flex justify-between"><span>Close Popup</span><kbd className="font-mono text-amber-700 font-bold">Esc</kbd></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
