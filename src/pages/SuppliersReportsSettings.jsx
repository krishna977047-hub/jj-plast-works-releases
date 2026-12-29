import React, { useState } from 'react';
import {
  Plus, Download, Upload, ShieldCheck, FileSpreadsheet, Pencil, Trash2, Save, QrCode, RefreshCw,
  Building2, Tag, User, Phone, MessageCircle, Mail, MapPin, Clock, FileText,
} from 'lucide-react';
import { formatINR, exportToCSV, getDynamicUpiQrUrl } from '../utils/format';

export function SuppliersExpenses({ expenses, onSaveExpense, onDeleteExpense }) {
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Supplier Purchase');
  const [mode, setMode] = useState('UPI');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !amount) return;
    onSaveExpense({
      id: editingId || `EXP-${Date.now().toString().slice(-4)}`,
      date, title, category, amount: Number(amount), mode,
    }, !!editingId);
    setEditingId(null); setTitle(''); setAmount('');
  };

  const startEdit = (ex) => {
    setEditingId(ex.id); setTitle(ex.title); setAmount(String(ex.amount));
    setCategory(ex.category); setMode(ex.mode); setDate(ex.date);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <form onSubmit={handleSubmit} className="lg:col-span-4 bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-3 h-fit">
        <h2 className="text-base font-bold text-yellow-400">{editingId ? 'Edit Expense Entry' : 'Add Purchase / Shop Expense'}</h2>
        <input required placeholder="Description" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-sm text-white" />
        <div className="grid grid-cols-2 gap-2">
          <input required type="number" placeholder="Amount (₹)" value={amount} onChange={(e) => setAmount(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-sm text-white" />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-2 py-2 text-xs text-white" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
            <option>Supplier Purchase</option><option>Transport</option><option>Utility</option><option>Staff / Misc</option>
          </select>
          <select value={mode} onChange={(e) => setMode(e.target.value)} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
            <option>UPI</option><option>Cash</option><option>Bank Transfer</option>
          </select>
        </div>
        <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" /> {editingId ? 'Update Entry' : 'Save Entry'}
        </button>
        {editingId && (
          <button type="button" onClick={() => { setEditingId(null); setTitle(''); setAmount(''); }} className="w-full py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">
            Cancel Edit
          </button>
        )}
      </form>

      <div className="lg:col-span-8 bg-[#141923] border border-slate-800 rounded-2xl p-5 space-y-4 overflow-x-auto">
        <div className="flex justify-between items-center">
          <h2 className="text-base font-bold text-white">Purchase &amp; Expense Ledger</h2>
          <span className="text-sm font-extrabold text-yellow-400">Total: {formatINR(totalExp)}</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="pb-2">DATE</th><th className="pb-2">DESCRIPTION</th><th className="pb-2">CATEGORY</th><th className="pb-2 text-right">AMOUNT</th><th className="pb-2 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {expenses.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-500">Abhi koi purchase ya expense entry nahi hai.</td></tr>
            ) : expenses.map((ex) => (
              <tr key={ex.id}>
                <td className="py-3 text-slate-400">{ex.date}</td>
                <td className="py-3 text-slate-100 font-semibold">{ex.title} <span className="text-[10px] text-slate-500">({ex.mode})</span></td>
                <td className="py-3 text-slate-400">{ex.category}</td>
                <td className="py-3 text-right font-bold text-red-400">{formatINR(ex.amount)}</td>
                <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button onClick={() => startEdit(ex)} className="p-1 rounded bg-slate-800 text-yellow-400 hover:bg-yellow-400 hover:text-black inline-flex"><Pencil className="w-3 h-3" /></button>
                  <button onClick={() => { if (confirm('Delete expense?')) onDeleteExpense(ex.id); }} className="p-1 rounded bg-slate-800 text-red-400 hover:bg-red-500/20 inline-flex"><Trash2 className="w-3 h-3" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GSTReports({ invoices, expenses }) {
  const gstInvoices = invoices.filter((i) => i.gstEnabled);
  const totalTaxable = gstInvoices.reduce((s, i) => s + (Number(i.subtotal || 0) - Number(i.discount || 0)), 0);
  const totalGST = gstInvoices.reduce((s, i) => s + Number(i.gstAmount || 0), 0);
  const totalRevenue = invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
  const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">Total Sales</p><p className="text-2xl font-extrabold text-white mt-1">{formatINR(totalRevenue)}</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">GST Taxable Value</p><p className="text-2xl font-extrabold text-yellow-400 mt-1">{formatINR(totalTaxable)}</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">Output GST Collected</p><p className="text-2xl font-extrabold text-emerald-400 mt-1">{formatINR(totalGST)}</p></div>
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-4"><p className="text-xs text-slate-400">Net Cash Flow</p><p className="text-2xl font-extrabold text-yellow-300 mt-1">{formatINR(totalRevenue - totalExp)}</p></div>
      </div>

      <div className="bg-[#141923] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">GSTR-1 Sales Register</h2>
          <p className="text-xs text-slate-400">Export ready Excel/CSV report with exact bill-wise GST %</p>
        </div>
        <button
          onClick={() => exportToCSV('JJ-Plast-GSTR1.csv', invoices.map((i) => ({
            BillNo: i.id,
            Date: i.date,
            Customer: i.customerName,
            Mobile: i.customerPhone || '',
            WhatsApp: i.customerWhatsapp || '',
            Email: i.customerEmail || '',
            Type: i.gstEnabled ? `GST ${i.gstRate ?? 18}%` : 'Non-GST',
            Subtotal: i.subtotal,
            Discount: i.discount || 0,
            GST: i.gstAmount || 0,
            GrandTotal: i.grandTotal,
            PaymentMode: i.paymentMode,
            Status: i.status,
          })))}
          className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5"
        >
          <FileSpreadsheet className="w-4 h-4" /> Export GSTR-1 CSV
        </button>
      </div>
    </div>
  );
}

export function SettingsBackup({ shopProfile, onUpdateProfile, fullState, onRestoreState, onResetAllData, appInfo, updateStatus }) {
  const [profile, setProfile] = useState(shopProfile);
  const [updateMsg, setUpdateMsg] = useState('');

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setProfile((p) => ({ ...p, upiQrImage: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onUpdateProfile({ ...profile, defaultGstRate: Number(profile.defaultGstRate ?? 18) });
    alert('Shop Profile, GST % aur UPI QR Code save ho gaya hai!');
  };

  const handleCheckUpdates = async () => {
    if (!window.jjPlastAPI?.checkForUpdates) {
      setUpdateMsg('Auto-update sirf installed Windows .exe app me chalta hai.');
      return;
    }
    const res = await window.jjPlastAPI.checkForUpdates();
    setUpdateMsg(res?.message || '');
  };

  const handleBackup = async () => {
    if (window.jjPlastAPI?.backupDB) {
      const res = await window.jjPlastAPI.backupDB(fullState);
      if (res.ok) alert(`Backup saved at:\n${res.path}`);
    } else {
      const blob = new Blob([JSON.stringify(fullState, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `JJ-Plast-Backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleRestore = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.items && parsed.invoices) { onRestoreState(parsed); alert('Backup restore ho gaya!'); }
        else alert('Invalid backup file format.');
      } catch { alert('Backup file read nahi ho payi.'); }
    };
    reader.readAsText(file);
  };

  const previewQr = profile.upiQrImage || getDynamicUpiQrUrl(profile.upiId, profile.name, 0, 'Payment');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <form onSubmit={handleSaveProfile} className="bg-[#141923] border border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-bold text-yellow-400 flex items-center gap-2"><ShieldCheck className="w-5 h-5" /> Shop Profile, GST % &amp; UPI QR Code</h2>
        <div className="relative">
          <Building2 className="w-3.5 h-3.5 text-yellow-400 absolute left-3 top-2.5" />
          <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Shop Name" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" />
        </div>
        <div className="relative">
          <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input value={profile.tagline} onChange={(e) => setProfile({ ...profile, tagline: e.target.value })} placeholder="Tagline" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <User className="w-3.5 h-3.5 text-yellow-400 absolute left-3 top-2.5" />
            <input value={profile.adminName} onChange={(e) => setProfile({ ...profile, adminName: e.target.value })} placeholder="Admin / Owner Name" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
          </div>
          <div className="relative">
            <Phone className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-2.5" />
            <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Mobile Number" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-2.5" />
            <input value={profile.whatsapp || ''} onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })} placeholder="WhatsApp Number" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
          </div>
          <div className="relative">
            <Mail className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-2.5" />
            <input value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} placeholder="Email Address" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input value={profile.gstin || ''} onChange={(e) => setProfile({ ...profile, gstin: e.target.value })} placeholder="GSTIN" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white font-mono" />
          </div>
          <div className="relative">
            <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input value={profile.timings || ''} onChange={(e) => setProfile({ ...profile, timings: e.target.value })} placeholder="Shop Timings" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-8 pr-2.5 py-2 text-xs text-white" />
          </div>
        </div>
        <div className="relative">
          <MapPin className="w-3.5 h-3.5 text-yellow-400 absolute left-3 top-2.5" />
          <input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} placeholder="Shop Address" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white" />
        </div>
        <div className="flex items-center justify-between bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2">
          <span className="text-xs text-slate-300 font-semibold">Default GST Rate (%)</span>
          <input type="number" min="0" max="100" value={profile.defaultGstRate ?? 18} onChange={(e) => setProfile({ ...profile, defaultGstRate: e.target.value })} className="w-16 text-center bg-[#141923] border border-yellow-400/50 rounded-lg px-2 py-1 text-xs text-yellow-400 font-bold" />
        </div>

        <div className="pt-3 border-t border-slate-800 space-y-2.5">
          <label className="text-xs font-bold text-yellow-400 flex items-center gap-1.5"><QrCode className="w-4 h-4" /> Apna UPI ID ya QR Code Image Add Karein</label>
          <input value={profile.upiId || ''} onChange={(e) => setProfile({ ...profile, upiId: e.target.value })} placeholder="UPI ID (e.g. 9424956677@ybl)" className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-yellow-300 font-mono" />
          <div className="flex items-center gap-4">
            {previewQr && <img src={previewQr} alt="UPI QR Preview" className="w-20 h-20 rounded-xl bg-white p-1 border border-yellow-400/50 object-contain" />}
            <div className="space-y-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D1017] border border-slate-700 hover:border-yellow-400 text-xs text-slate-200 font-bold">
                <Upload className="w-3.5 h-3.5" /> Upload Custom QR Image
                <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
              </label>
              {profile.upiQrImage && (
                <button type="button" onClick={() => setProfile({ ...profile, upiQrImage: '' })} className="block text-[11px] text-red-400 hover:underline">Remove Uploaded QR (Use Auto Dynamic QR)</button>
              )}
            </div>
          </div>
        </div>

        <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1.5">
          <Save className="w-4 h-4" /> Save Profile, GST % &amp; UPI QR
        </button>
      </form>

      <div className="space-y-5">
        <div className="bg-[#141923] border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Offline Data Backup &amp; Restore</h2>
          <p className="text-xs text-slate-400">Apna poora data 1-click me JSON file me backup kar ke pendrive ya Google Drive me safe rakhein.</p>
          <div className="flex flex-wrap gap-3">
            <button onClick={handleBackup} className="px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-2"><Download className="w-4 h-4" /> Download Backup</button>
            <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#0D1017] border border-slate-700 hover:border-yellow-400 text-slate-200 font-bold text-xs flex items-center gap-2">
              <Upload className="w-4 h-4" /> Restore Backup
              <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
            </label>
          </div>
          {appInfo?.dataPath && (
            <p className="text-[10px] text-slate-500 font-mono break-all">DB Path: {appInfo.dataPath}</p>
          )}
        </div>

        <div className="bg-[#141923] border border-yellow-400/30 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-yellow-400">App Version &amp; Auto-Update</h2>
            <span className="text-xs font-mono font-bold bg-yellow-400/15 text-yellow-300 px-2.5 py-0.5 rounded-full">v{appInfo?.version || '3.5.0'}</span>
          </div>
          <p className="text-xs text-slate-400">
            GitHub Releases auto-updater connected hai. Naya update aate hi app khud download karke restart ka popup dikha dega.
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <button onClick={handleCheckUpdates} className="px-4 py-2 rounded-xl bg-[#0D1017] border border-yellow-400/40 hover:bg-yellow-400 hover:text-black text-yellow-400 font-bold text-xs flex items-center gap-1.5 transition">
              <RefreshCw className="w-3.5 h-3.5" /> Check for Updates
            </button>
            {updateStatus?.status === 'downloaded' && (
              <button onClick={() => window.jjPlastAPI?.installUpdate?.()} className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-extrabold text-xs">
                Restart &amp; Install v{updateStatus.version}
              </button>
            )}
          </div>
          {(updateStatus?.message || updateMsg) && (
            <p className="text-xs text-emerald-400 font-medium">{updateStatus?.message || updateMsg}</p>
          )}
        </div>

        <div className="bg-[#141923] border border-red-500/35 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold text-red-400 flex items-center gap-2"><Trash2 className="w-4 h-4" /> Clean Start — Reset All Data to Zero</h2>
          <p className="text-xs text-slate-400">
            Saare Items, Parties, Bills, Job Orders aur Expenses clear (₹0) ho jayenge. Aapka Shop Profile, GST % aur UPI QR bilkul safe rahega.
          </p>
          <button
            type="button"
            onClick={() => {
              if (confirm('Kya aap sach me saare Items, Parties, Bills, Job Orders aur Expenses delete karke sab ₹0 (clean) karna chahte hain?')) {
                onResetAllData();
                alert('App poora clean (₹0) ho gaya hai! Ab aap manual apna data add kar sakte hain.');
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/50 hover:bg-red-500 hover:text-white text-red-400 font-extrabold text-xs flex items-center gap-2 transition"
          >
            <Trash2 className="w-4 h-4" /> Reset All Data to Zero (₹0)
          </button>
        </div>
      </div>
    </div>
  );
}
