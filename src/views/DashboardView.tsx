import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db, getCashInHand } from '../db/db';
import type { DashboardMetrics } from '../types';
import {
  TrendingUp,
  ShoppingBag,
  Receipt,
  DollarSign,
  Wallet,
  Package,
  AlertTriangle,
  Users,
  Building2,
  PlusCircle,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Clock,
  Sparkles,
  Layers,
} from 'lucide-react';

export const DashboardView: React.FC<{ setActiveTab?: (tab: string) => void }> = ({ setActiveTab: propSetActiveTab }) => {
  const { t, settings, refreshTrigger, isRtl, setActiveView } = useApp();
  const setActiveTab = propSetActiveTab || setActiveView;
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    todaySales: 0,
    todayPurchases: 0,
    todayExpenses: 0,
    todayProfit: 0,
    cashInHand: 0,
    totalProducts: 0,
    lowStockCount: 0,
    totalCustomers: 0,
    totalSuppliers: 0,
    customerReceivables: 0,
    supplierPayables: 0,
  });
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);

  useEffect(() => {
    async function loadDashboardData() {
      const todayStr = new Date().toISOString().split('T')[0];

      // Query Today's Sales
      const sales = await db.sales.toArray();
      const todaySalesList = sales.filter((s) => s.date.startsWith(todayStr));
      const todaySales = todaySalesList.reduce((acc, s) => acc + s.netAmount, 0);

      // Query Today's Purchases
      const purchases = await db.purchases.toArray();
      const todayPurchasesList = purchases.filter((p) => p.date.startsWith(todayStr));
      const todayPurchases = todayPurchasesList.reduce((acc, p) => acc + p.netAmount, 0);

      // Query Today's Expenses
      const expenses = await db.expenses.toArray();
      const todayExpensesList = expenses.filter((e) => e.date.startsWith(todayStr));
      const todayExpenses = todayExpensesList.reduce((acc, e) => acc + e.amount, 0);

      // Estimate Today's Gross Profit from Today Sales items
      let todayProfit = 0;
      todaySalesList.forEach((s) => {
        s.items.forEach((item) => {
          const cost = item.purchasePrice * item.quantity;
          const revenue = item.total;
          todayProfit += revenue - cost;
        });
      });
      todayProfit = todayProfit - todayExpenses;

      // Cash in hand
      const cashInHand = await getCashInHand();

      // Products & Low stock
      const products = await db.products.toArray();
      const totalProducts = products.length;
      const lowStockList = products.filter((p) => p.stock <= p.minStock);
      setLowStockItems(lowStockList);
      const lowStockCount = lowStockList.length;

      // Customers & Receivables
      const customers = await db.customers.toArray();
      const totalCustomers = customers.length;
      const customerReceivables = customers.reduce((acc, c) => acc + (c.balance > 0 ? c.balance : 0), 0);

      // Suppliers & Payables
      const suppliers = await db.suppliers.toArray();
      const totalSuppliers = suppliers.length;
      const supplierPayables = suppliers.reduce((acc, s) => acc + (s.balance > 0 ? s.balance : 0), 0);

      setMetrics({
        todaySales,
        todayPurchases,
        todayExpenses,
        todayProfit,
        cashInHand,
        totalProducts,
        lowStockCount,
        totalCustomers,
        totalSuppliers,
        customerReceivables,
        supplierPayables,
      });
    }

    loadDashboardData();
  }, [refreshTrigger]);

  const curr = settings.currency;

  return (
    <div className="space-y-6 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Top Banner / Store Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-xl pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs tracking-wider uppercase mb-1">
              <Sparkles className="w-4 h-4" />
              <span>{t('appName')}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {settings.storeName || 'Al-Madina Karyana Store'}
            </h2>
            <p className="text-xs text-emerald-100 mt-1 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {new Date().toLocaleDateString(settings.language === 'ur' ? 'ur-PK' : 'en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('sales')}
              className="px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold rounded-2xl shadow-lg transition-transform active:scale-95 flex items-center gap-2 text-sm"
            >
              <PlusCircle className="w-5 h-5" />
              <span>{t('newSale')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Low Stock Warning Alert Banner */}
      {metrics.lowStockCount > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 rounded-2xl p-4 flex items-center justify-between gap-3 text-amber-900 dark:text-amber-200 shadow-sm animate-pulse">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-200 dark:bg-amber-900/60 rounded-xl text-amber-700 dark:text-amber-300 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">
                ⚠️ {metrics.lowStockCount} {t('lowStockNotice')}
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300/80 mt-0.5 line-clamp-1">
                {lowStockItems.map((i) => i.name).join(', ')}
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('products')}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl text-xs shrink-0"
          >
            {t('view')}
          </button>
        </div>
      )}

      {/* Primary Financial Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Sales */}
        <div
          onClick={() => setActiveTab('sales')}
          className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-700 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('todaySales')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {curr} {metrics.todaySales.toLocaleString()}
          </p>
          <div className="mt-2 flex items-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Today Sales Recorded</span>
          </div>
        </div>

        {/* Today's Purchase */}
        <div
          onClick={() => setActiveTab('purchases')}
          className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-700 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('todayPurchases')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {curr} {metrics.todayPurchases.toLocaleString()}
          </p>
          <div className="mt-2 flex items-center text-[11px] font-semibold text-blue-600 dark:text-blue-400 gap-1">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Stock Stocking</span>
          </div>
        </div>

        {/* Today's Expenses */}
        <div
          onClick={() => setActiveTab('expenses')}
          className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-700 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('todayExpenses')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {curr} {metrics.todayExpenses.toLocaleString()}
          </p>
          <div className="mt-2 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
            Daily Operational Costs
          </div>
        </div>

        {/* Today's Estimated Profit */}
        <div
          onClick={() => setActiveTab('profitLoss')}
          className="bg-gradient-to-br from-amber-50 to-amber-100/60 dark:from-slate-800 dark:to-slate-800/90 p-5 rounded-2xl shadow-sm border border-amber-200 dark:border-slate-700 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
              {t('todayProfit')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center group-hover:scale-110 transition-transform font-bold">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-amber-950 dark:text-amber-300 tracking-tight">
            {curr} {metrics.todayProfit.toLocaleString()}
          </p>
          <div className="mt-2 text-[11px] font-semibold text-amber-800 dark:text-amber-400">
            Estimated Net Profit
          </div>
        </div>
      </div>

      {/* Secondary Row: Cash in Hand & Receivables/Payables */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Cash in Hand */}
        <div
          onClick={() => setActiveTab('cash')}
          className="bg-emerald-900 text-white p-5 rounded-2xl shadow-md border border-emerald-800 flex items-center justify-between cursor-pointer hover:bg-emerald-850 transition-colors"
        >
          <div>
            <span className="text-xs text-emerald-200 font-semibold">{t('cashInHand')}</span>
            <h3 className="text-2xl font-black mt-1">
              {curr} {metrics.cashInHand.toLocaleString()}
            </h3>
            <p className="text-[11px] text-emerald-300 mt-1">Tap to reconcile cash flow</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-amber-300 flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        {/* Customer Receivables (Total Credit) */}
        <div
          onClick={() => setActiveTab('khata')}
          className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 flex items-center justify-between cursor-pointer hover:shadow-md transition-all"
        >
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
              {t('customerReceivables')}
            </span>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1 text-red-600 dark:text-red-400">
              {curr} {metrics.customerReceivables.toLocaleString()}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              From {metrics.totalCustomers} Customers
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Supplier Payables */}
        <div
          onClick={() => setActiveTab('khata')}
          className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 flex items-center justify-between cursor-pointer hover:shadow-md transition-all"
        >
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
              {t('supplierPayables')}
            </span>
            <h3 className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              {curr} {metrics.supplierPayables.toLocaleString()}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              To {metrics.totalSuppliers} Suppliers
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Quick Actions Shortcuts Grid */}
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-600" />
          <span>{t('quickActions')}</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            onClick={() => setActiveTab('sales')}
            className="p-4 bg-emerald-50 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-slate-700 border border-emerald-200 dark:border-slate-700 rounded-2xl text-center space-y-2 transition-all active:scale-95 group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 block">
              {t('newSale')}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className="p-4 bg-blue-50 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 border border-blue-200 dark:border-slate-700 rounded-2xl text-center space-y-2 transition-all active:scale-95 group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Package className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-blue-900 dark:text-blue-300 block">
              {t('addProduct')}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('purchases')}
            className="p-4 bg-purple-50 dark:bg-slate-800 hover:bg-purple-100 dark:hover:bg-slate-700 border border-purple-200 dark:border-slate-700 rounded-2xl text-center space-y-2 transition-all active:scale-95 group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-purple-900 dark:text-purple-300 block">
              {t('newPurchase')}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('expenses')}
            className="p-4 bg-rose-50 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-slate-700 border border-rose-200 dark:border-slate-700 rounded-2xl text-center space-y-2 transition-all active:scale-95 group"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Receipt className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-rose-900 dark:text-rose-300 block">
              {t('addExpense')}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('khata')}
            className="p-4 bg-amber-50 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-700 border border-amber-200 dark:border-slate-700 rounded-2xl text-center space-y-2 transition-all active:scale-95 group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-amber-900 dark:text-amber-300 block">
              {t('receivePayment')}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className="p-4 bg-teal-50 dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-slate-700 border border-teal-200 dark:border-slate-700 rounded-2xl text-center space-y-2 transition-all active:scale-95 group"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-teal-900 dark:text-teal-300 block">
              {t('reports')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
