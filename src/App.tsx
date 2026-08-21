import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { PinModal } from './components/PinModal';
import { DashboardView } from './views/DashboardView';
import { SalesView } from './views/SalesView';
import { ProductsView } from './views/ProductsView';
import { PurchasesView } from './views/PurchasesView';
import { KhataView } from './views/KhataView';
import { ExpensesView } from './views/ExpensesView';
import { CashView } from './views/CashView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';
import { MoreMenuView } from './views/MoreMenuView';

const MainLayout: React.FC = () => {
  const { activeView, setActiveView, isLocked, unlockApp, settings, t } = useApp();

  if (isLocked) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
        <PinModal
          correctPin={settings.pinCode}
          onSuccess={unlockApp}
          onCancel={() => {}}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-emerald-500 selection:text-white transition-colors duration-200">
      {/* Top Fixed Header Bar */}
      <Navbar activeTab={activeView} setActiveTab={setActiveView} />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-16 pb-20">
        {activeView === 'dashboard' && <DashboardView setActiveTab={setActiveView} />}
        {(activeView === 'pos' || activeView === 'sales') && <SalesView />}
        {activeView === 'products' && <ProductsView />}
        {activeView === 'purchases' && <PurchasesView />}
        {activeView === 'khata' && <KhataView />}
        {activeView === 'expenses' && <ExpensesView />}
        {activeView === 'cash' && <CashView />}
        {(activeView === 'reports' || activeView === 'profitLoss') && <ReportsView />}
        {activeView === 'settings' && <SettingsView />}
        {activeView === 'more' && <MoreMenuView setActiveTab={setActiveView} />}
      </main>

      {/* Bottom Sticky Mobile Navigation Bar */}
      <BottomNav activeTab={activeView} setActiveTab={setActiveView} />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
