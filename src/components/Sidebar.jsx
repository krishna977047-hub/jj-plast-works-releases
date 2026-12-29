import React from 'react';
import {
  LayoutDashboard, ShoppingCart, FileText, FileSpreadsheet, Briefcase, Package, BookOpen,
  Wallet, Truck, FileBarChart2, Settings, IdCard, ShieldCheck, Info, MapPin, Phone, MessageCircle, Mail,
} from 'lucide-react';

const MENU = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', label: 'POS Billing', icon: ShoppingCart, shortcut: 'F1' },
  { id: 'quotations', label: 'Quotations / Est.', icon: FileText },
  { id: 'excel', label: 'Party Excel / List', icon: FileSpreadsheet, badge: 'PRO' },
  { id: 'daybook', label: 'Aaj Ka Hisaab', icon: Wallet },
  { id: 'jobs', label: 'Job Orders', icon: Briefcase, shortcut: 'F2' },
  { id: 'inventory', label: 'Inventory & Stock', icon: Package },
  { id: 'khata', label: 'Khata Book (Udhaar)', icon: BookOpen },
  { id: 'suppliers', label: 'Purchase & Suppliers', icon: Truck },
  { id: 'reports', label: 'GST & Tax Reports', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings & UPI QR', icon: Settings },
  { id: 'about', label: 'About JJ Plast', icon: Info },
];

export default function Sidebar({ shopProfile, activeTab, setActiveTab, lowStockCount, activeJobsCount, openQuotesCount, appVersion }) {
  return (
    <aside className="no-print w-64 shrink-0 bg-[#0D1017] border-r border-slate-800/80 flex flex-col justify-between min-h-screen select-none">
      <div>
        <div className="p-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-yellow-400/15 border border-yellow-400/40 flex items-center justify-center text-yellow-400 shrink-0">
              <IdCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold tracking-wide text-yellow-400 leading-tight truncate">{shopProfile.name}</h1>
              <p className="text-[10px] text-slate-400 truncate">{shopProfile.tagline}</p>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] text-slate-400 space-y-0.5 leading-snug">
            <p className="flex items-start gap-1.5">
              <MapPin className="w-3 h-3 text-yellow-400/80 shrink-0 mt-0.5" />
              <span className="line-clamp-2">{shopProfile.address}</span>
            </p>
            <p className="flex items-center gap-1.5 text-slate-300">
              <Phone className="w-3 h-3 text-sky-400 shrink-0" />
              <span className="truncate">{shopProfile.phone}</span>
            </p>
            {shopProfile.whatsapp && shopProfile.whatsapp !== shopProfile.phone && (
              <p className="flex items-center gap-1.5 text-emerald-400">
                <MessageCircle className="w-3 h-3 shrink-0" />
                <span className="truncate">{shopProfile.whatsapp}</span>
              </p>
            )}
            <p className="flex items-center gap-1.5 text-yellow-400/80">
              <Mail className="w-3 h-3 shrink-0" />
              <span className="truncate">{shopProfile.email}</span>
            </p>
          </div>
        </div>

        <nav className="p-2.5 space-y-0.5">
          {MENU.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-yellow-400 text-black font-bold shadow-md shadow-yellow-400/20'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-yellow-300'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {item.badge && (
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${isActive ? 'bg-black/20 text-black' : 'bg-emerald-500/20 text-emerald-400'}`}>
                      {item.badge}
                    </span>
                  )}
                  {item.id === 'quotations' && openQuotesCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-black/20 text-black' : 'bg-sky-500/20 text-sky-300'}`}>
                      {openQuotesCount}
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

      <div className="p-3 border-t border-slate-800/80">
        <div className="bg-[#141923] border border-slate-800 rounded-xl p-2.5 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center text-yellow-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-100 truncate">Admin: {shopProfile.adminName}</p>
            <p className="text-[10px] text-emerald-400">v{appVersion} • Auto-Backup ON</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
