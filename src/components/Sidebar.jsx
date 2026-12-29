import React from 'react';
import {
  LayoutDashboard, ShoppingCart, FileSpreadsheet, Briefcase, Package, BookOpen,
  Truck, FileBarChart2, Settings, IdCard, ShieldCheck,
} from 'lucide-react';

const MENU = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', label: 'POS Billing', icon: ShoppingCart, shortcut: 'F1' },
  { id: 'excel', label: 'Party Excel / List', icon: FileSpreadsheet, badge: 'PRO' },
  { id: 'jobs', label: 'Job Orders', icon: Briefcase, shortcut: 'F2' },
  { id: 'inventory', label: 'Inventory & Stock', icon: Package },
  { id: 'khata', label: 'Khata Book (Udhaar)', icon: BookOpen },
  { id: 'suppliers', label: 'Purchase & Expenses', icon: Truck },
  { id: 'reports', label: 'GST & Tax Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings & UPI QR', icon: Settings },
];

export default function Sidebar({ shopProfile, activeTab, setActiveTab, lowStockCount, activeJobsCount, appVersion }) {
  return (
    <aside className="no-print w-64 shrink-0 bg-[#0D1017] border-r border-slate-800/80 flex flex-col justify-between min-h-screen select-none">
      <div>
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-11 h-11 rounded-xl bg-white p-1 border-2 border-yellow-400/80 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
              <img src="./logo.png" alt="JJ Plast Works Logo" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-wide text-yellow-400 leading-tight truncate">{shopProfile.name}</h1>
              <p className="text-[11px] text-slate-400 truncate">{shopProfile.tagline}</p>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-slate-400 space-y-0.5 leading-snug">
            <p className="line-clamp-2">{shopProfile.address}</p>
            <p className="text-slate-300">Mob: {shopProfile.phone}</p>
            <p className="text-yellow-400/80 truncate">{shopProfile.email}</p>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {MENU.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-yellow-400 text-black font-bold shadow-md shadow-yellow-400/20'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-yellow-300'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {item.badge && (
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${isActive ? 'bg-black/20 text-black' : 'bg-emerald-500/20 text-emerald-400'}`}>
                      {item.badge}
                    </span>
                  )}
                  {item.id === 'inventory' && lowStockCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-black/20 text-black' : 'bg-red-500/20 text-red-400'}`}>
                      {lowStockCount}
                    </span>
                  )}
                  {item.id === 'jobs' && activeJobsCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-black/20 text-black' : 'bg-yellow-400/20 text-yellow-300'}`}>
                      {activeJobsCount}
                    </span>
                  )}
                  {item.shortcut && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${isActive ? 'bg-black/20 text-black' : 'bg-slate-800 text-slate-400'}`}>
                      {item.shortcut}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800/80">
        <div className="bg-[#141923] border border-slate-800 rounded-xl p-3 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center text-yellow-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-100 truncate">Admin: {shopProfile.adminName}</p>
            <p className="text-[10px] text-emerald-400">v{appVersion} • Offline DB</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
