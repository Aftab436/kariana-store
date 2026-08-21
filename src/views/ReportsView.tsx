import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db } from '../db/db';
import {
  TrendingUp,
  Download,
  Calendar,
  DollarSign,
  PieChart,
  ShoppingBag,
  Receipt,
  Users,
  Building2,
  Package,
} from 'lucide-react';

export const ReportsView: React.FC = () => {
  const { t, settings, exportTableCsv, refreshTrigger } = useApp();

  const [dateMode, setDateMode] = useState<'today' | 'week' | 'month' | 'custom'>('month');
  const [fromDate, setFromDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [toDate, setToDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const [activeReportTab, setActiveReportTab] = useState<
    'pnl' | 'sales' | 'purchases' | 'expenses' | 'receivables' | 'payables' | 'stock'
  >('pnl');

  // Aggregated Report Metrics
  const [reportData, setReportData] = useState({
    totalSales: 0,
    cogs: 0,
    grossProfit: 0,
    totalExpenses: 0,
    netProfit: 0,
    totalPurchases: 0,
    customerReceivables: 0,
    supplierPayables: 0,
    stockValueCost: 0,
    stockValueRetail: 0,
    salesCount: 0,
    purchasesCount: 0,
  });

  const [salesList, setSalesList] = useState<any[]>([]);
  const [purchasesList, setPurchasesList] = useState<any[]>([]);
  const [expensesList, setExpensesList] = useState<any[]>([]);
  const [customersList, setCustomersList] = useState<any[]>([]);
  const [suppliersList, setSuppliersList] = useState<any[]>([]);
  const [productsList, setProductsList] = useState<any[]>([]);

  useEffect(() => {
    async function calculateReports() {
      // Date Range Calculation
      let start = fromDate;
      let end = toDate;

      const now = new Date();
      if (dateMode === 'today') {
        start = now.toISOString().split('T')[0];
        end = start;
      } else if (dateMode === 'week') {
        const firstDay = new Date(now.setDate(now.getDate() - now.getDay()));
        start = firstDay.toISOString().split('T')[0];
        end = new Date().toISOString().split('T')[0];
      } else if (dateMode === 'month') {
        start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        end = new Date().toISOString().split('T')[0];
      }

      // 1. Sales
      const allSales = await db.sales.toArray();
      const filteredSales = allSales.filter((s) => {
        const sDate = s.date.split(' ')[0];
        return sDate >= start && sDate <= end;
      });
      setSalesList(filteredSales);

      let totalSales = 0;
      let cogs = 0;
      filteredSales.forEach((s) => {
        totalSales += s.netAmount;
        s.items.forEach((item) => {
          cogs += item.purchasePrice * item.quantity;
        });
      });

      const grossProfit = totalSales - cogs;

      // 2. Purchases
      const allPurchases = await db.purchases.toArray();
      const filteredPurchases = allPurchases.filter((p) => {
        const pDate = p.date.split(' ')[0];
        return pDate >= start && pDate <= end;
      });
      setPurchasesList(filteredPurchases);
      const totalPurchases = filteredPurchases.reduce((acc, p) => acc + p.netAmount, 0);

      // 3. Expenses
      const allExpenses = await db.expenses.toArray();
      const filteredExpenses = allExpenses.filter((e) => e.date >= start && e.date <= end);
      setExpensesList(filteredExpenses);
      const totalExpenses = filteredExpenses.reduce((acc, e) => acc + e.amount, 0);

      const netProfit = grossProfit - totalExpenses;

      // 4. Receivables & Payables
      const customers = await db.customers.toArray();
      setCustomersList(customers);
      const customerReceivables = customers.reduce((acc, c) => acc + (c.balance > 0 ? c.balance : 0), 0);

      const suppliers = await db.suppliers.toArray();
      setSuppliersList(suppliers);
      const supplierPayables = suppliers.reduce((acc, s) => acc + (s.balance > 0 ? s.balance : 0), 0);

      // 5. Stock Valuation
      const products = await db.products.toArray();
      setProductsList(products);
      let stockValueCost = 0;
      let stockValueRetail = 0;
      products.forEach((p) => {
        stockValueCost += p.purchasePrice * p.stock;
        stockValueRetail += p.salePrice * p.stock;
      });

      setReportData({
        totalSales,
        cogs,
        grossProfit,
        totalExpenses,
        netProfit,
        totalPurchases,
        customerReceivables,
        supplierPayables,
        stockValueCost,
        stockValueRetail,
        salesCount: filteredSales.length,
        purchasesCount: filteredPurchases.length,
      });
    }

    calculateReports();
  }, [dateMode, fromDate, toDate, refreshTrigger]);

  const curr = settings.currency;

  return (
    <div className="space-y-4 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Date Filter Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <span>{t('monthlyReport')} & Analytics</span>
          </h2>

          {/* Preset Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setDateMode('today')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                dateMode === 'today'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('today')}
            </button>
            <button
              onClick={() => setDateMode('week')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                dateMode === 'week'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('thisWeek')}
            </button>
            <button
              onClick={() => setDateMode('month')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                dateMode === 'month'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('thisMonth')}
            </button>
            <button
              onClick={() => setDateMode('custom')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                dateMode === 'custom'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('customRange')}
            </button>
          </div>
        </div>

        {dateMode === 'custom' && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">{t('from')}</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">{t('to')}</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>
        )}
      </div>

      {/* Report Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
        <button
          onClick={() => setActiveReportTab('pnl')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeReportTab === 'pnl'
              ? 'bg-amber-400 text-slate-900 shadow-md font-extrabold'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          {t('profitLoss')}
        </button>

        <button
          onClick={() => setActiveReportTab('sales')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeReportTab === 'sales'
              ? 'bg-emerald-700 text-white shadow-md font-extrabold'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          {t('salesReport')}
        </button>

        <button
          onClick={() => setActiveReportTab('purchases')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeReportTab === 'purchases'
              ? 'bg-blue-700 text-white shadow-md font-extrabold'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          {t('purchaseReport')}
        </button>

        <button
          onClick={() => setActiveReportTab('expenses')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeReportTab === 'expenses'
              ? 'bg-rose-700 text-white shadow-md font-extrabold'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          {t('expenseReport')}
        </button>

        <button
          onClick={() => setActiveReportTab('stock')}
          className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeReportTab === 'stock'
              ? 'bg-purple-700 text-white shadow-md font-extrabold'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          {t('stockReport')}
        </button>
      </div>

      {/* Render Active Report */}
      {activeReportTab === 'pnl' ? (
        /* Profit & Loss Report Breakdown */
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">
            Statement of Profit & Loss
          </h3>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-700/60">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Total Revenue / Sales (+)</span>
              <span className="font-black text-emerald-700 dark:text-emerald-400">
                {curr} {reportData.totalSales.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-700/60">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Cost of Goods Sold (COGS) (-)</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {curr} {reportData.cogs.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center py-2.5 bg-amber-50 dark:bg-slate-900/60 px-3 rounded-xl border border-amber-200 dark:border-slate-700 font-extrabold text-amber-900 dark:text-amber-300">
              <span>{t('grossProfit')}</span>
              <span className="text-base">
                {curr} {reportData.grossProfit.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-700/60 text-rose-600 dark:text-rose-400 font-semibold">
              <span>Total Store Operational Expenses (-)</span>
              <span className="font-bold">
                -{curr} {reportData.totalExpenses.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center p-4 bg-emerald-900 text-white rounded-2xl font-black text-lg shadow-md">
              <span>{t('netProfit')}</span>
              <span className="text-amber-300">
                {curr} {reportData.netProfit.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      ) : activeReportTab === 'sales' ? (
        /* Sales Report */
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Sales Ledger ({salesList.length} Invoices)
            </h3>
            <button
              onClick={() => exportTableCsv('sales')}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('exportCSV')}</span>
            </button>
          </div>

          <div className="space-y-1.5 text-xs max-h-[400px] overflow-y-auto">
            {salesList.map((s) => (
              <div
                key={s.id}
                className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700 flex justify-between items-center"
              >
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    #{s.invoiceNo} — {s.customerName}
                  </span>
                  <p className="text-[10px] text-slate-400">{s.date}</p>
                </div>
                <div className="text-right font-black text-emerald-700 dark:text-amber-400">
                  {curr}{s.netAmount}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : activeReportTab === 'purchases' ? (
        /* Purchases Report */
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Purchase Ledger ({purchasesList.length} Entries)
            </h3>
            <button
              onClick={() => exportTableCsv('purchases')}
              className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('exportCSV')}</span>
            </button>
          </div>

          <div className="space-y-1.5 text-xs max-h-[400px] overflow-y-auto">
            {purchasesList.map((p) => (
              <div
                key={p.id}
                className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700 flex justify-between items-center"
              >
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    #{p.invoiceNo} — {p.supplierName}
                  </span>
                  <p className="text-[10px] text-slate-400">{p.date}</p>
                </div>
                <div className="text-right font-black text-blue-700 dark:text-blue-400">
                  {curr}{p.netAmount}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : activeReportTab === 'expenses' ? (
        /* Expenses Report */
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Expenses Ledger ({expensesList.length} Records)
            </h3>
            <button
              onClick={() => exportTableCsv('expenses')}
              className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl text-xs flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('exportCSV')}</span>
            </button>
          </div>

          <div className="space-y-1.5 text-xs max-h-[400px] overflow-y-auto">
            {expensesList.map((e) => (
              <div
                key={e.id}
                className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700 flex justify-between items-center"
              >
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">{e.category}</span>
                  <p className="text-[10px] text-slate-400">{e.description} ({e.date})</p>
                </div>
                <div className="text-right font-black text-rose-600 dark:text-rose-400">
                  {curr}{e.amount}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Stock Valuation Report */
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Stock Valuation Report ({productsList.length} Products)
            </h3>
            <button
              onClick={() => exportTableCsv('products')}
              className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('exportCSV')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-4 bg-purple-50 dark:bg-slate-900/60 rounded-2xl border border-purple-200 dark:border-slate-700">
              <span className="text-purple-900 dark:text-purple-300 font-bold block mb-1">
                Stock Value at Purchase Cost
              </span>
              <p className="text-2xl font-black text-purple-950 dark:text-amber-300">
                {curr} {reportData.stockValueCost.toLocaleString()}
              </p>
            </div>

            <div className="p-4 bg-emerald-50 dark:bg-slate-900/60 rounded-2xl border border-emerald-200 dark:border-slate-700">
              <span className="text-emerald-900 dark:text-emerald-300 font-bold block mb-1">
                Stock Value at Sale Price
              </span>
              <p className="text-2xl font-black text-emerald-950 dark:text-emerald-400">
                {curr} {reportData.stockValueRetail.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
