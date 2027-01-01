import React, { useMemo, useState } from 'react';
import {
  Wallet, AlertTriangle, Search, Copy, Check, MessageCircle, Plus,
  ArrowRight, Clock, ShieldAlert, ShieldCheck, Phone, X, CheckCircle2,
} from 'lucide-react';
import { formatINR, copyTextSafely, openWhatsApp } from '../utils/format';
import { computePartyMetrics } from '../utils/partyMetrics';

export default function UdharDashboard({
  shopProfile = {},
  customers = [],
  invoices = [],
  items = [],
  onRecordJama,
  onOpenKhataParty,
  onOpenWaCopy,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // all | overdue | high5k
  const [sortBy, setSortBy] = useState('due'); // due | days
  const [copiedId, setCopiedId] = useState('');
  const [quickJamaParty, setQuickJamaParty] = useState(null);
  const [jamaAmount, setJamaAmount] = useState('');
  const [jamaMode, setJamaMode] = useState('UPI');
  const [jamaNote, setJamaNote] = useState('');

  const pendingRows = useMemo(() => {
    return (customers || [])
      .map((c) => {
        const udhaar = (c.ledger || []).reduce((s, l) => s + Number(l.udhaar || 0), 0);
        const jama = (c.ledger || []).reduce((s, l) => s + Number(l.jama || 0), 0);
        const due = Math.max(0, udhaar - jama);
        const metrics = computePartyMetrics(c, invoices, items, 90);
        return { customer: c, udhaar, jama, due, metrics };
      })
      .filter((r) => r.due > 0);
  }, [customers, invoices, items]);

  const stats = useMemo(() => {
    const totalDue = pendingRows.reduce((s, r) => s + r.due, 0);
    const overdueCount = pendingRows.filter(
      (r) => r.metrics.maxPendingDays >= 15 || r.metrics.trustTone === 'red'
    ).length;
    const highest = pendingRows.reduce((max, r) => (r.due > max ? r.due : max), 0);
    return {
      totalDue,
      overdueCount,
      partyCount: pendingRows.length,
      highest,
    };
  }, [pendingRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pendingRows
      .filter((r) => {
        if (filterMode === 'overdue' && r.metrics.maxPendingDays < 15 && r.metrics.trustTone !== 'red') {
          return false;
        }
        if (filterMode === 'high5k' && r.due < 5000) return false;
        if (!q) return true;
        return (
          (r.customer.name || '').toLowerCase().includes(q) ||
          (r.customer.phone || '').toLowerCase().includes(q) ||
          (r.customer.city || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'days') return (b.metrics.maxPendingDays || 0) - (a.metrics.maxPendingDays || 0);
        return b.due - a.due;
      });
  }, [pendingRows, search, filterMode, sortBy]);

  const buildQuickReminder = (row) => {
    const shopName = (shopProfile?.name || 'JJ PLAST WORKS').toUpperCase();
    const upiLine = shopProfile?.upiId ? `\n• UPI ID: *${shopProfile.upiId}*` : '';
    const phoneLine = shopProfile?.phone ? `\n• Contact: ${shopProfile.phone}` : '';
    const urgent = row.metrics.maxPendingDays >= 15 || row.metrics.trustTone === 'red';
    return urgent
      ? `*🔔 PAYMENT REMINDER — ${shopName}*\nNamaste *${row.customer.name}* ji,\n\nAapka *${formatINR(row.due)}* balance kaafi dino (${row.metrics.maxPendingDays || 'pending'} din) se baki hai. Kripya aaj payment clear karne ka kasht karein.${upiLine}${phoneLine}\n\nDhanyawad! 🙏`
      : `*🔔 PAYMENT REMINDER — ${shopName}*\nNamaste *${row.customer.name}* ji,\n\nAapka *${formatINR(row.due)}* baki balance pending hai. Kripya suvidha anusar payment kar dijiye.${upiLine}${phoneLine}\n\nDhanyawad! 🙏`;
  };

  const handleCopyReminder = async (row) => {
    const ok = await copyTextSafely(buildQuickReminder(row));
    if (ok) {
      setCopiedId(row.customer.id);
      onNotify?.(`${row.customer.name} ka reminder copy ho gaya!`, 'success');
      setTimeout(() => setCopiedId(''), 2200);
    }
  };

  const openQuickJama = (row) => {
    setQuickJamaParty(row);
    setJamaAmount(String(row.due));
    setJamaMode('UPI');
    setJamaNote('');
  };

  const submitQuickJama = (e) => {
    e.preventDefault();
    const amt = Number(jamaAmount || 0);
    if (!quickJamaParty || amt <= 0) return;
    const today = new Date().toISOString().slice(0, 10);
    onRecordJama?.(quickJamaParty.customer.id, amt, jamaMode, today, jamaNote.trim());
    setQuickJamaParty(null);
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-amber-100 border-2 border-amber-400 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-extrabold text-amber-900 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" /> Total Market Udhar
          </p>
          <p className="text-xl sm:text-2xl font-black text-stone-950 mt-1">{formatINR(stats.totalDue)}</p>
          <p className="text-[10px] font-semibold text-amber-900">{stats.partyCount} parties pending</p>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-extrabold text-red-700 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Overdue (15d+)
          </p>
          <p className="text-xl sm:text-2xl font-black text-red-700 mt-1">{stats.overdueCount}</p>
          <p className="text-[10px] font-semibold text-red-600">Urgent follow-up</p>
        </div>

        <div className="bg-white border border-amber-200 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-extrabold text-stone-600">Highest Single Baki</p>
          <p className="text-xl sm:text-2xl font-black text-stone-900 mt-1">{formatINR(stats.highest)}</p>
          <p className="text-[10px] text-stone-500">Top priority recovery</p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-extrabold text-emerald-800">Quick Action</p>
          <p className="text-xs font-bold text-stone-700 mt-1 leading-snug">
            Har party ke samne 1-click Reminder Copy &amp; Quick Jama ready hai.
          </p>
        </div>
      </div>

      {/* Search + Filter Controls */}
      <div className="bg-white border border-amber-200 rounded-2xl p-3 shadow-sm flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Party naam ya phone number search karein..."
            className="w-full bg-[#FFFDF5] border border-amber-200 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-stone-900 outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${pendingRows.length})` },
            { id: 'overdue', label: `Overdue (${stats.overdueCount})` },
            { id: 'high5k', label: '₹5,000+' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                filterMode === f.id
                  ? 'bg-amber-400 border-amber-500 text-stone-950'
                  : 'bg-[#FFFDF5] border-amber-200 text-stone-700'
              }`}
            >
              {f.label}
            </button>
          ))}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[#FAF3DC] border border-amber-300 text-xs font-bold text-stone-800 outline-none"
          >
            <option value="due">Sort: Sabse Zyada Baki</option>
            <option value="days">Sort: Sabse Purana Overdue</option>
          </select>
        </div>
      </div>

      {/* Party Recovery Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-amber-300 rounded-2xl p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <p className="text-sm font-black text-stone-900">
            {pendingRows.length === 0 ? 'Badhai ho! Koi Udhar Pending nahi hai (₹0).' : 'Is filter me koi party nahi mili.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((row) => {
            const c = row.customer;
            const isCopied = copiedId === c.id;
            const isRed = row.metrics.trustTone === 'red' || row.metrics.maxPendingDays >= 15;
            return (
              <div
                key={c.id}
                className={`bg-white rounded-2xl p-4 shadow-sm border-2 space-y-3 transition ${
                  isRed ? 'border-red-300' : 'border-amber-200 hover:border-amber-400'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {isRed ? (
                        <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <h3 className="text-sm font-black text-stone-950 truncate">{c.name}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-stone-600">
                      {c.phone && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Phone className="w-3 h-3 text-sky-600" /> {c.phone}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isRed ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        <Clock className="w-2.5 h-2.5" />
                        {row.metrics.maxPendingDays > 0 ? `${row.metrics.maxPendingDays}d pending` : row.metrics.speedLabel}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] font-bold text-stone-500 uppercase">Baki Balance</p>
                    <p className={`text-lg font-black font-mono ${isRed ? 'text-red-600' : 'text-amber-800'}`}>
                      {formatINR(row.due)}
                    </p>
                  </div>
                </div>

                {/* Action Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-amber-100">
                  <button
                    type="button"
                    onClick={() => handleCopyReminder(row)}
                    className={`py-2 px-2 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 ${
                      isCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                    }`}
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Copied!' : 'Copy Msg'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openQuickJama(row)}
                    className="py-2 px-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 text-[11px] font-extrabold flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Quick Jama
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenWaCopy?.({
                        mode: 'reminder',
                        customerId: c.id,
                        partyName: c.name,
                        partyPhone: c.whatsapp || c.phone || '',
                        oldBalance: row.due,
                      })
                    }
                    className="py-2 px-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-stone-800 text-[11px] font-bold flex items-center justify-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> Edit WA
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenKhataParty?.(c.id)}
                    className="py-2 px-2 rounded-xl bg-[#FAF3DC] hover:bg-amber-200 text-stone-800 text-[11px] font-bold flex items-center justify-center gap-1"
                  >
                    <span>Khata</span> <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Jama Modal */}
      {quickJamaParty && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-[85] flex items-center justify-center p-4">
          <form
            onSubmit={submitQuickJama}
            className="bg-white border-2 border-amber-400 rounded-2xl p-5 w-full max-w-sm space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-amber-200 pb-2">
              <div>
                <h3 className="text-sm font-black text-stone-950">Quick Jama Entry</h3>
                <p className="text-[11px] text-amber-800 font-bold">
                  {quickJamaParty.customer.name} • Baki: {formatINR(quickJamaParty.due)}
                </p>
              </div>
              <button type="button" onClick={() => setQuickJamaParty(null)} className="p-1 text-stone-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="text-[11px] font-bold text-stone-600">Jama Amount (₹)</label>
              <input
                autoFocus
                required
                type="number"
                min="1"
                value={jamaAmount}
                onChange={(e) => setJamaAmount(e.target.value)}
                className="w-full mt-1 bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-sm font-black text-emerald-700 outline-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {['UPI', 'Cash', 'Bank'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setJamaMode(m)}
                  className={`py-2 rounded-xl text-xs font-extrabold border ${
                    jamaMode === m
                      ? 'bg-amber-400 border-amber-500 text-stone-950'
                      : 'bg-[#FFFDF5] border-amber-200 text-stone-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <input
              value={jamaNote}
              onChange={(e) => setJamaNote(e.target.value)}
              placeholder="Note / UTR (optional)"
              className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 outline-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow"
            >
              Save Jama Payment
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
