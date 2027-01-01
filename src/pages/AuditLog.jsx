import React, { useMemo, useState } from 'react';
import {
  ShieldCheck, Search, Clock, Smartphone, Trash2, ShoppingCart,
  Wallet, Briefcase, AlertTriangle, Cloud, CloudOff,
} from 'lucide-react';
import { formatINR } from '../utils/format';

const FILTERS = [
  { id: 'all', label: 'All Activity' },
  { id: 'bill', label: 'Bills' },
  { id: 'payment', label: 'Jama / Payments' },
  { id: 'delete', label: 'Deletes & Alerts' },
  { id: 'job', label: 'Job Orders' },
  { id: 'expense', label: 'Expenses' },
];

export default function AuditLog({ logs = [], cloudStatus = 'off', onClearLocalLogs, adminLocked }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (logs || []).filter((log) => {
      if (filter !== 'all' && log.category !== filter) return false;
      if (!q) return true;
      return (
        String(log.title || '').toLowerCase().includes(q) ||
        String(log.details || '').toLowerCase().includes(q) ||
        String(log.device || '').toLowerCase().includes(q)
      );
    });
  }, [logs, filter, search]);

  const counts = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      total: logs.length,
      today: logs.filter((l) => l.date === todayStr).length,
      deletes: logs.filter((l) => l.category === 'delete').length,
      mobile: logs.filter((l) => /android/i.test(l.device || '')).length,
    };
  }, [logs]);

  const getBadgeStyle = (cat) => {
    if (cat === 'delete') return 'bg-red-100 text-red-700 border-red-200';
    if (cat === 'payment') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (cat === 'bill') return 'bg-amber-100 text-amber-900 border-amber-300';
    if (cat === 'job') return 'bg-sky-100 text-sky-800 border-sky-200';
    if (cat === 'expense') return 'bg-purple-100 text-purple-800 border-purple-200';
    return 'bg-stone-100 text-stone-700 border-stone-200';
  };

  const getIcon = (cat) => {
    if (cat === 'delete') return <AlertTriangle className="w-4 h-4 text-red-600" />;
    if (cat === 'payment') return <Wallet className="w-4 h-4 text-emerald-600" />;
    if (cat === 'bill') return <ShoppingCart className="w-4 h-4 text-amber-700" />;
    if (cat === 'job') return <Briefcase className="w-4 h-4 text-sky-700" />;
    return <ShieldCheck className="w-4 h-4 text-stone-600" />;
  };

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-amber-200 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-stone-500">Total Logged Actions</p>
          <p className="text-2xl font-black text-stone-950 mt-0.5">{counts.total}</p>
          <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
            {cloudStatus === 'synced' ? <><Cloud className="w-3 h-3" /> Cloud Synced Live</> : <><CloudOff className="w-3 h-3 text-stone-400" /> Local Device Log</>}
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-amber-900">Aaj Ki Entries</p>
          <p className="text-2xl font-black text-amber-900 mt-0.5">{counts.today}</p>
          <p className="text-[10px] text-stone-600">Sabhi devices milakar</p>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-red-700">Delete / Reset Alerts</p>
          <p className="text-2xl font-black text-red-700 mt-0.5">{counts.deletes}</p>
          <p className="text-[10px] text-red-600">Owner security watch</p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 shadow-sm">
          <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
            <Smartphone className="w-3.5 h-3.5" /> Android APK Entries
          </p>
          <p className="text-2xl font-black text-emerald-800 mt-0.5">{counts.mobile}</p>
          <p className="text-[10px] text-stone-600">Phone se ki gayi entries</p>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="bg-white border border-amber-200 rounded-2xl p-3 shadow-sm space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Party, Bill ID, Device (Windows PC / Android APK) search karein..."
              className="w-full bg-[#FFFDF5] border border-amber-200 focus:border-amber-500 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold text-stone-900 outline-none"
            />
          </div>
          {!adminLocked && logs.length > 0 && onClearLocalLogs && (
            <button
              type="button"
              onClick={onClearLocalLogs}
              className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-extrabold flex items-center justify-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Log
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                filter === f.id
                  ? 'bg-amber-400 border-amber-500 text-stone-950'
                  : 'bg-[#FFFDF5] border-amber-200 text-stone-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Activity Feed */}
      <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-sm space-y-2.5">
        {filtered.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <ShieldCheck className="w-10 h-10 text-amber-400 mx-auto" />
            <p className="text-sm font-black text-stone-800">Abhi koi activity log nahi hai</p>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              Jab bhi aap ya staff koi Bill banayenge, Jama record karenge, Job stage badlenge ya kuch delete karenge — device aur time ke saath yahan live dikhega.
            </p>
          </div>
        ) : (
          filtered.map((log) => (
            <div
              key={log.id}
              className={`p-3 rounded-xl border flex flex-wrap items-start justify-between gap-2 ${
                log.category === 'delete'
                  ? 'bg-red-50/70 border-red-200'
                  : 'bg-[#FFFDF5] border-amber-200/80'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <div className="w-8 h-8 rounded-xl bg-white border border-amber-200 flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(log.category)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black text-stone-950">{log.title}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-extrabold border uppercase ${getBadgeStyle(log.category)}`}>
                      {log.category || 'info'}
                    </span>
                  </div>
                  {log.details && (
                    <p className="text-[11px] text-stone-700 mt-0.5 leading-snug">{log.details}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-stone-500 font-semibold mt-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {log.date} • {log.time}
                    </span>
                    <span className="inline-flex items-center gap-1 text-stone-700">
                      <Smartphone className="w-3 h-3 text-amber-700" /> {log.device || 'Device'}
                    </span>
                  </div>
                </div>
              </div>

              {Number(log.amount || 0) > 0 && (
                <div className="text-right shrink-0">
                  <span className={`text-sm font-black font-mono ${
                    log.category === 'delete'
                      ? 'text-red-700'
                      : log.category === 'payment'
                        ? 'text-emerald-700'
                        : 'text-stone-900'
                  }`}>
                    {formatINR(log.amount)}
                  </span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
