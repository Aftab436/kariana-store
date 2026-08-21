import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db, getCashInHand } from '../db/db';
import type { CashTransaction } from '../types';
import {
  Wallet,
  Plus,
  Minus,
  TrendingUp,
  TrendingDown,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  X,
} from 'lucide-react';

export const CashView: React.FC = () => {
  const { t, settings, triggerRefresh, refreshTrigger } = useApp();

  const [currentCash, setCurrentCash] = useState<number>(0);
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>([]);

  // Breakdown metrics
  const [breakdown, setBreakdown] = useState({
    opening: 0,
    sales: 0,
    customerPayments: 0,
    supplierPayments: 0,
    expenses: 0,
  });

  // Manual Adjustment Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [adjustType, setAdjustType] = useState<'in' | 'out'>('in');
  const [adjustAmount, setAdjustAmount] = useState<number | ''>('');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    async function loadCashData() {
      const cash = await getCashInHand();
      setCurrentCash(cash);

      const txs = await db.cashTransactions.orderBy('id').reverse().toArray();
      setCashTransactions(txs);

      // Calculate breakdown sums
      let opening = 0;
      let sales = 0;
      let customerPayments = 0;
      let supplierPayments = 0;
      let expenses = 0;

      txs.forEach((t) => {
        if (t.category === 'opening') opening += t.amount;
        else if (t.category === 'sale') sales += t.amount;
        else if (t.category === 'customer_payment') customerPayments += t.amount;
        else if (t.category === 'supplier_payment') supplierPayments += t.amount;
        else if (t.category === 'expense') expenses += t.amount;
      });

      setBreakdown({ opening, sales, customerPayments, supplierPayments, expenses });
    }
    loadCashData();
  }, [refreshTrigger]);

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustAmount || Number(adjustAmount) <= 0) return;

    const amount = Number(adjustAmount);
    const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newCash = adjustType === 'in' ? currentCash + amount : currentCash - amount;

    await db.cashTransactions.add({
      type: adjustType,
      category: adjustType === 'in' ? 'manual_add' : 'manual_withdraw',
      amount,
      balanceAfter: newCash,
      date: dateStr,
      description: adjustReason.trim() || `Manual Cash ${adjustType === 'in' ? 'Deposit' : 'Withdrawal'}`,
    });

    setIsModalOpen(false);
    setAdjustAmount('');
    setAdjustReason('');
    triggerRefresh();
  };

  return (
    <div className="space-y-4 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Current Cash in Hand Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-6 rounded-3xl shadow-lg border border-emerald-700/60 flex items-center justify-between">
        <div>
          <span className="text-xs text-emerald-200 font-bold tracking-wider uppercase">
            {t('expectedCash')}
          </span>
          <h2 className="text-3xl font-black mt-1 text-amber-300">
            {settings.currency} {currentCash.toLocaleString()}
          </h2>
          <p className="text-xs text-emerald-200 mt-1">Live Calculated Cash Balance</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold rounded-2xl text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center gap-1.5"
        >
          <Wallet className="w-4 h-4" />
          <span>{t('adjustCash')}</span>
        </button>
      </div>

      {/* Cash Flow Formula Breakdown */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600" />
          <span>Cash Flow Breakdown</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-slate-400 text-[10px] block font-semibold">{t('cashSales')}</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
              +{settings.currency}{breakdown.sales.toLocaleString()}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-slate-400 text-[10px] block font-semibold">{t('customerPayments')}</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
              +{settings.currency}{breakdown.customerPayments.toLocaleString()}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-slate-400 text-[10px] block font-semibold">{t('supplierPayments')}</span>
            <span className="font-bold text-red-600 dark:text-red-400 text-sm">
              -{settings.currency}{breakdown.supplierPayments.toLocaleString()}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="text-slate-400 text-[10px] block font-semibold">{t('expensesPaid')}</span>
            <span className="font-bold text-rose-600 dark:text-rose-400 text-sm">
              -{settings.currency}{breakdown.expenses.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Cash Ledger History */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <History className="w-4 h-4 text-emerald-600" />
          <span>{t('transactionHistory')}</span>
        </h3>

        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1 text-xs">
          {cashTransactions.length === 0 ? (
            <p className="text-center py-8 text-slate-400">No cash transactions recorded.</p>
          ) : (
            cashTransactions.map((tx) => (
              <div
                key={tx.id}
                className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700 flex justify-between items-center"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold shrink-0 ${
                      tx.type === 'in'
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600'
                        : 'bg-red-100 dark:bg-red-950 text-red-600'
                    }`}
                  >
                    {tx.type === 'in' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </div>

                  <div>
                    <h5 className="font-bold text-slate-900 dark:text-white">{tx.description}</h5>
                    <p className="text-[10px] text-slate-400">{tx.date}</p>
                  </div>
                </div>

                <div className="text-right font-bold">
                  <span
                    className={
                      tx.type === 'in' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    }
                  >
                    {tx.type === 'in' ? '+' : '-'}{settings.currency}{tx.amount}
                  </span>
                  <span className="block text-[10px] text-slate-400 font-normal">
                    Bal: {settings.currency}{tx.balanceAfter}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Manual Cash Adjustment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-sm">{t('adjustCash')}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdjustment} className="space-y-3 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustType('in')}
                  className={`flex-1 py-2 rounded-xl font-bold ${
                    adjustType === 'in' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800'
                  }`}
                >
                  {t('addCash')}
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('out')}
                  className={`flex-1 py-2 rounded-xl font-bold ${
                    adjustType === 'out' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800'
                  }`}
                >
                  {t('withdrawCash')}
                </button>
              </div>

              <div>
                <label className="block font-semibold mb-1">Amount ({settings.currency}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Enter cash amount"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-base"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('reason')}</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Added personal float / Bank deposit"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-emerald-700 text-white font-bold rounded-xl"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
