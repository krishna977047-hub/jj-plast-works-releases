import React from 'react';
import { LayoutDashboard, ShoppingCart, Wallet, BookOpen, Menu } from 'lucide-react';

export default function MobileBottomNav({ activeTab, setActiveTab, onOpenMenu, pendingUdharCount = 0 }) {
  const navItems = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'pos', label: 'Bill', icon: ShoppingCart },
    { id: 'udhar', label: 'Udhar', icon: Wallet, badge: pendingUdharCount },
    { id: 'khata', label: 'Khata', icon: BookOpen },
  ];

  return (
    <nav
      className="no-print lg:hidden bg-[#FFFDF5] border-t border-amber-300 shadow-[0_-2px_10px_rgba(0,0,0,0.08)]"
      style={{
        position: 'fixed',
        top: 'auto',
        bottom: 0,
        left: 0,
        right: 0,
        height: 'auto',
        maxHeight: '76px',
        zIndex: 35,
        paddingBottom: 'min(env(safe-area-inset-bottom, 0px), 18px)',
      }}
      aria-label="Mobile Navigation"
    >
      <div className="grid grid-cols-5 px-1" style={{ height: '54px' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg my-1 transition-colors ${
                isActive
                  ? 'bg-amber-400 text-stone-950 font-black shadow-sm'
                  : 'text-stone-600 active:bg-amber-100 font-semibold'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-3.5 px-1 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center leading-none">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] leading-none">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-0.5 rounded-lg my-1 text-stone-700 active:bg-amber-100 font-semibold"
        >
          <Menu className="w-4 h-4" />
          <span className="text-[10px] leading-none">More</span>
        </button>
      </div>
    </nav>
  );
}
