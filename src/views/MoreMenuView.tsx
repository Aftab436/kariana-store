import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ApkGuideModal } from '../components/ApkGuideModal';
import {
  ShoppingBag,
  Receipt,
  Wallet,
  TrendingUp,
  Settings,
  Smartphone,
  BookOpen,
  Package,
  Layers,
  Store,
} from 'lucide-react';

export const MoreMenuView: React.FC<{ setActiveTab?: (tab: string) => void }> = ({
  setActiveTab: propSetActiveTab,
}) => {
  const { t, setActiveView } = useApp();
  const setActiveTab = propSetActiveTab || setActiveView;
  const [isApkGuideOpen, setIsApkGuideOpen] = useState(false);

  const menuItems = [
    {
      id: 'purchases',
      title: t('purchases'),
      description: 'Record stock purchases & vendor bills',
      icon: ShoppingBag,
      color: 'bg-purple-600 text-white',
      bgColor: 'bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-900',
    },
    {
      id: 'expenses',
      title: t('expenses'),
      description: 'Track shop daily operating expenses',
      icon: Receipt,
      color: 'bg-rose-600 text-white',
      bgColor: 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900',
    },
    {
      id: 'cash',
      title: t('cashInHand'),
      description: 'Manage daily cash flow & drawer balance',
      icon: Wallet,
      color: 'bg-emerald-600 text-white',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900',
    },
    {
      id: 'reports',
      title: t('reports'),
      description: 'View sales, profit & loss analytics',
      icon: TrendingUp,
      color: 'bg-blue-600 text-white',
      bgColor: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900',
    },
    {
      id: 'settings',
      title: t('settingsTitle'),
      description: 'Backup, restore, language & security PIN',
      icon: Settings,
      color: 'bg-slate-700 text-white',
      bgColor: 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    },
  ];

  return (
    <div className="space-y-5 pb-20 pt-2 animate-in fade-in duration-200">
      <ApkGuideModal isOpen={isApkGuideOpen} onClose={() => setIsApkGuideOpen(false)} />

      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('more')} {t('quickActions')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Access all shop management modules
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsApkGuideOpen(true)}
          className="py-2 px-3 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
        >
          <Smartphone className="w-4 h-4" />
          <span>APK Guide</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`${item.bgColor} p-4 rounded-2xl border hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group`}
            >
              <div
                className={`w-12 h-12 rounded-2xl ${item.color} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-sm`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
