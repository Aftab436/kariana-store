import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, ShoppingCart, Package, BookOpen, Menu } from 'lucide-react';

export const BottomNav: React.FC<{ activeTab?: string; setActiveTab?: (tab: string) => void }> = ({
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
}) => {
  const { activeView, setActiveView, t } = useApp();
  const activeTab = propActiveTab || activeView;
  const setActiveTab = propSetActiveTab || setActiveView;

  const navItems = [
    { id: 'dashboard', label: t('home'), icon: Home },
    { id: 'sales', label: t('sales'), icon: ShoppingCart },
    { id: 'products', label: t('products'), icon: Package },
    { id: 'khata', label: t('khata'), icon: BookOpen },
    { id: 'more', label: t('more'), icon: Menu },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-lg px-2 py-1">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all ${
                isActive
                  ? 'text-emerald-700 dark:text-amber-400 font-bold scale-105'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
              <span className="text-[11px] leading-tight line-clamp-1">{item.label}</span>
              {isActive && (
                <span className="w-1.5 h-1.5 bg-emerald-600 dark:bg-amber-400 rounded-full mt-0.5"></span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
