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
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF5]/95 backdrop-blur-md border-t-2 border-amber-300 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] safe-bottom"
      aria-label="Mobile Navigation"
    >
      <div className="grid grid-cols-5 h-16 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl my-1 transition-all ${
                isActive
                  ? 'bg-amber-400 text-stone-950 font-black shadow-sm'
                  : 'text-stone-600 active:bg-amber-100 font-semibold'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center">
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
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl my-1 text-stone-700 active:bg-amber-100 font-semibold"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] leading-none">More</span>
        </button>
      </div>
    </nav>
  );
}
