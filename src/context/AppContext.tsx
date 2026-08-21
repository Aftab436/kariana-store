import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { AppSettings, Language } from '../types';
import { getAppSettings, saveAppSettings, seedInitialDataIfNeeded, db, DEFAULT_SETTINGS } from '../db/db';
import { getTranslation } from '../i18n/translations';

interface AppContextType {
  activeView: string;
  setActiveView: (view: string) => void;
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  isLocked: boolean;
  unlockApp: (pin: string) => boolean;
  lockApp: () => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
  t: (key: string) => string;
  isRtl: boolean;
  exportDatabaseJson: () => Promise<void>;
  restoreDatabaseJson: (jsonString: string) => Promise<boolean>;
  exportTableCsv: (tableName: string) => Promise<void>;
  resetDatabase: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  // Initialize DB and Settings on mount
  useEffect(() => {
    let isMounted = true;
    async function init() {
      try {
        await seedInitialDataIfNeeded();
        const loadedSettings = await getAppSettings();
        if (isMounted) {
          setSettings(loadedSettings);
          if (loadedSettings.pinEnabled && loadedSettings.pinCode) {
            setIsLocked(true);
          }
        }
      } catch (err) {
        console.error('Database initialization error:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    init();
    return () => {
      isMounted = false;
    };
  }, []);

  // Update HTML dir attribute whenever language changes
  const isRtl = settings.language === 'ur';

  useEffect(() => {
    document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', settings.language);
    
    // Toggle dark mode class on html
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.language, settings.darkMode, isRtl]);

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    await saveAppSettings(updated);
    triggerRefresh();
  };

  const setLanguage = async (lang: Language) => {
    await updateSettings({ language: lang });
  };

  const unlockApp = (pin: string): boolean => {
    if (!settings.pinEnabled || pin === settings.pinCode) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  const lockApp = () => {
    if (settings.pinEnabled) {
      setIsLocked(true);
    }
  };

  const t = useCallback(
    (key: string) => {
      return getTranslation(settings.language, key);
    },
    [settings.language]
  );

  // Backup Database as JSON file
  const exportDatabaseJson = async () => {
    const backupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: await db.settings.toArray(),
      products: await db.products.toArray(),
      customers: await db.customers.toArray(),
      suppliers: await db.suppliers.toArray(),
      sales: await db.sales.toArray(),
      purchases: await db.purchases.toArray(),
      customerTransactions: await db.customerTransactions.toArray(),
      supplierTransactions: await db.supplierTransactions.toArray(),
      expenses: await db.expenses.toArray(),
      cashTransactions: await db.cashTransactions.toArray(),
      stockTransactions: await db.stockTransactions.toArray(),
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().split('T')[0];
    const link = document.createElement('a');
    link.href = url;
    link.download = `Karyana_Backup_${dateStr}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Restore Database from JSON
  const restoreDatabaseJson = async (jsonString: string): Promise<boolean> => {
    try {
      const data = JSON.parse(jsonString);
      if (!data.products || !data.sales) {
        throw new Error('Invalid backup file format');
      }

      await db.transaction(
        'rw',
        [
          db.products,
          db.customers,
          db.suppliers,
          db.sales,
          db.purchases,
          db.customerTransactions,
          db.supplierTransactions,
          db.expenses,
          db.cashTransactions,
          db.stockTransactions,
          db.settings,
        ],
        async () => {
          await db.products.clear();
          await db.customers.clear();
          await db.suppliers.clear();
          await db.sales.clear();
          await db.purchases.clear();
          await db.customerTransactions.clear();
          await db.supplierTransactions.clear();
          await db.expenses.clear();
          await db.cashTransactions.clear();
          await db.stockTransactions.clear();
          await db.settings.clear();

          if (data.settings?.length) await db.settings.bulkAdd(data.settings);
          if (data.products?.length) await db.products.bulkAdd(data.products);
          if (data.customers?.length) await db.customers.bulkAdd(data.customers);
          if (data.suppliers?.length) await db.suppliers.bulkAdd(data.suppliers);
          if (data.sales?.length) await db.sales.bulkAdd(data.sales);
          if (data.purchases?.length) await db.purchases.bulkAdd(data.purchases);
          if (data.customerTransactions?.length) await db.customerTransactions.bulkAdd(data.customerTransactions);
          if (data.supplierTransactions?.length) await db.supplierTransactions.bulkAdd(data.supplierTransactions);
          if (data.expenses?.length) await db.expenses.bulkAdd(data.expenses);
          if (data.cashTransactions?.length) await db.cashTransactions.bulkAdd(data.cashTransactions);
          if (data.stockTransactions?.length) await db.stockTransactions.bulkAdd(data.stockTransactions);
        }
      );

      const loadedSettings = await getAppSettings();
      setSettings(loadedSettings);
      triggerRefresh();
      return true;
    } catch (err) {
      console.error('Error restoring database:', err);
      return false;
    }
  };

  // Export specific table to CSV
  const exportTableCsv = async (tableName: string) => {
    let rows: any[] = [];
    if (tableName === 'products') rows = await db.products.toArray();
    else if (tableName === 'customers') rows = await db.customers.toArray();
    else if (tableName === 'suppliers') rows = await db.suppliers.toArray();
    else if (tableName === 'sales') rows = await db.sales.toArray();
    else if (tableName === 'purchases') rows = await db.purchases.toArray();
    else if (tableName === 'expenses') rows = await db.expenses.toArray();

    if (!rows.length) return;

    const keys = Object.keys(rows[0]).filter((k) => typeof rows[0][k] !== 'object');
    let csv = keys.join(',') + '\n';

    rows.forEach((row) => {
      csv += keys.map((k) => `"${String(row[k] ?? '').replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tableName}_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Reset database completely
  const resetDatabase = async () => {
    await db.products.clear();
    await db.customers.clear();
    await db.suppliers.clear();
    await db.sales.clear();
    await db.purchases.clear();
    await db.customerTransactions.clear();
    await db.supplierTransactions.clear();
    await db.expenses.clear();
    await db.cashTransactions.clear();
    await db.stockTransactions.clear();
    await db.settings.clear();

    await seedInitialDataIfNeeded();
    const loadedSettings = await getAppSettings();
    setSettings(loadedSettings);
    triggerRefresh();
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-amber-50 dark:bg-slate-900 text-amber-900 dark:text-amber-100">
        <div className="text-center p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-amber-200 dark:border-slate-700">
          <div className="w-12 h-12 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-xl font-bold">Karyana Store Manager</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Loading offline database...</p>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider
      value={{
        activeView,
        setActiveView,
        settings,
        updateSettings,
        language: settings.language,
        setLanguage,
        isLocked,
        unlockApp,
        lockApp,
        refreshTrigger,
        triggerRefresh,
        t,
        isRtl,
        exportDatabaseJson,
        restoreDatabaseJson,
        exportTableCsv,
        resetDatabase,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
