import React from 'react';
import {
  LayoutDashboard, ShoppingCart, FileText, FileSpreadsheet, Briefcase, Package, BookOpen,
  Wallet, Truck, FileBarChart2, Settings, IdCard, ShieldCheck, Info, MapPin, Phone, MessageCircle, Mail, X,
} from 'lucide-react';

const MENU = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', label: 'POS Billing', icon: ShoppingCart, shortcut: 'F1' },
  { id: 'quotations', label: 'Quotations / Est.', icon: FileText },
  { id: 'excel', label: 'Party Excel / List', icon: FileSpreadsheet, badge: 'PRO' },
  { id: 'daybook', label: 'Aaj Ka Hisaab', icon: Wallet },
  { id: 'jobs', label: 'Job Orders', icon: Briefcase, shortcut: 'F2' },
  { id: 'inventory', label: 'Inventory & Stock', icon: Package },
  { id: 'udhar', label: 'Udhar / Baki Recovery', icon: Wallet, badge: 'NEW' },
  { id: 'khata', label: 'Khata Book (Udhaar)', icon: BookOpen },
  { id: 'suppliers', label: 'Purchase & Suppliers', icon: Truck },
  { id: 'reports', label: 'Sales & Profit Reports', icon: FileBarChart2 },
  { id: 'audit', label: 'Activity & Audit Log', icon: ShieldCheck, badge: 'NEW' },
  { id: 'settings', label: 'Settings & Voice', icon: Settings },
  { id: 'about', label: 'About JJ Plast', icon: Info },
];

export default function Sidebar({ shopProfile, activeTab, setActiveTab, lowStockCount, activeJobsCount, openQuotesCount, pendingUdharCount = 0, appVersion, mobileOpen = false, onCloseMobile }) {
  return (
    <>
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 bg-stone-950/50 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside className={`no-print fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#FAF3DC] border-r border-amber-200 flex flex-col justify-between min-h-screen max-h-screen lg:max-h-none overflow-y-auto select-none transition-transform duration-200 safe-top safe-bottom ${
        mobileOpen ? 'translate-x-0 shadow-2xl pointer-events-auto' : '-translate-x-full lg:translate-x-0 pointer-events-none lg:pointer-events-auto'
      }`}>
        <div>
          <div className="p-4 border-b border-amber-200 bg-gradient-to-br from-amber-100/80 to-[#FAF3DC]">
            <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-400 border border-amber-500 flex items-center justify-center text-stone-950 shrink-0 shadow-sm">
              <IdCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-black tracking-wide text-stone-950 leading-tight truncate">{shopProfile.name}</h1>
              <p className="text-[10px] text-amber-900 font-semibold truncate">{shopProfile.tagline}</p>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg bg-white/80 border border-amber-300 text-stone-700 shrink-0"
              aria-label="Close Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-1.5 text-[10px] text-stone-600 space-y-0.5 leading-snug">
            <p className="flex items-start gap-1.5">
              <MapPin className="w-3 h-3 text-amber-700 shrink-0 mt-0.5" />
              <span className="line-clamp-2">{shopProfile.address}</span>
            </p>
            {shopProfile.phone && (
              <p className="flex items-center gap-1.5 text-stone-800 font-semibold">
                <Phone className="w-3 h-3 text-sky-700 shrink-0" />
                <span className="truncate">{shopProfile.phone}</span>
              </p>
            )}
            {shopProfile.whatsapp && shopProfile.whatsapp !== shopProfile.phone && (
              <p className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                <MessageCircle className="w-3 h-3 shrink-0" />
                <span className="truncate">{shopProfile.whatsapp}</span>
              </p>
            )}
            <p className="flex items-center gap-1.5 text-amber-800 font-medium">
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
                onClick={() => { setActiveTab(item.id); onCloseMobile?.(); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-amber-400 text-stone-950 font-extrabold shadow-sm border border-amber-500/60'
                    : 'text-stone-700 hover:bg-amber-200/60 hover:text-stone-950'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {item.badge && (
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${isActive ? 'bg-stone-950/15 text-stone-950' : (item.badge === 'NEW' ? 'bg-amber-400/40 text-amber-950' : 'bg-emerald-600/15 text-emerald-800')}`}>
                      {item.badge}
                    </span>
                  )}
                  {item.id === 'quotations' && openQuotesCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-stone-950/15 text-stone-950' : 'bg-sky-600/15 text-sky-800'}`}>
                      {openQuotesCount}
                    </span>
                  )}
                  {item.id === 'inventory' && lowStockCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-stone-950/15 text-stone-950' : 'bg-red-600/15 text-red-700'}`}>
                      {lowStockCount}
                    </span>
                  )}
                  {item.id === 'udhar' && pendingUdharCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-stone-950/15 text-stone-950' : 'bg-red-600/15 text-red-700'}`}>
                      {pendingUdharCount}
                    </span>
                  )}
                  {item.id === 'jobs' && activeJobsCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-stone-950/15 text-stone-950' : 'bg-amber-500/25 text-amber-900'}`}>
                      {activeJobsCount}
                    </span>
                  )}
                  {item.shortcut && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${isActive ? 'bg-stone-950/15 text-stone-950' : 'bg-amber-200/70 text-stone-700'}`}>
                      {item.shortcut}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-amber-200">
        <div className="bg-white border border-amber-200 rounded-xl p-2.5 flex items-center gap-2.5 shadow-sm">
          <div className="w-8 h-8 rounded-full bg-amber-400/25 border border-amber-400 flex items-center justify-center text-amber-800 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-stone-900 truncate">Admin: {shopProfile.adminName}</p>
            <p className="text-[10px] text-emerald-700 font-semibold">v{appVersion} • Ivory Edition</p>
          </div>
        </div>
      </div>
    </aside>
    </>
  );
}
