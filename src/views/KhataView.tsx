import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CustomerKhataTab } from './CustomerKhataTab';
import { SupplierKhataTab } from './SupplierKhataTab';
import { Users, Building2 } from 'lucide-react';

export const KhataView: React.FC = () => {
  const { t } = useApp();
  const [activeTab, setActiveTab] = useState<'customer' | 'supplier'>('customer');

  return (
    <div className="space-y-4 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Tab Switcher */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-1.5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('customer')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
            activeTab === 'customer'
              ? 'bg-rose-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>{t('customerKhata')}</span>
        </button>
        <button
          onClick={() => setActiveTab('supplier')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
            activeTab === 'supplier'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>{t('supplierKhata')}</span>
        </button>
      </div>

      {activeTab === 'customer' ? <CustomerKhataTab /> : <SupplierKhataTab />}
    </div>
  );
};
