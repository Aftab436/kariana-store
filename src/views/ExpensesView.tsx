import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db, getCashInHand } from '../db/db';
import type { Expense } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Receipt,
  Plus,
  Search,
  Trash2,
  Calendar,
  X,
  Zap,
  Home,
  Truck,
  UserCheck,
  Wrench,
  Coffee,
  MoreHorizontal,
} from 'lucide-react';

const EXPENSE_CATEGORIES = [
  { id: 'Electricity', icon: Zap, label: 'electricity' },
  { id: 'Rent', icon: Home, label: 'rent' },
  { id: 'Transport', icon: Truck, label: 'transport' },
  { id: 'Salary', icon: UserCheck, label: 'salary' },
  { id: 'Maintenance', icon: Wrench, label: 'maintenance' },
  { id: 'Tea & Refreshment', icon: Coffee, label: 'teaFood' },
  { id: 'Other', icon: MoreHorizontal, label: 'other' },
];

export const ExpensesView: React.FC = () => {
  const { t, settings, triggerRefresh, refreshTrigger } = useApp();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    category: 'Electricity',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadExpenses() {
      const list = await db.expenses.orderBy('id').reverse().toArray();
      setExpenses(list);
    }
    loadExpenses();
  }, [refreshTrigger]);

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || Number(formData.amount) <= 0) return;

    const amount = Number(formData.amount);
    const dateStr = formData.date;
    const now = new Date().toISOString().split('T')[0];

    try {
      await db.transaction('rw', [db.expenses, db.cashTransactions], async () => {
        // 1. Add Expense
        const expenseId = await db.expenses.add({
          category: formData.category,
          amount,
          date: dateStr,
          description: formData.description.trim() || formData.category,
          createdAt: now,
        });

        // 2. Reduce Cash in Hand
        const currentCash = await getCashInHand();
        await db.cashTransactions.add({
          type: 'out',
          category: 'expense',
          amount,
          balanceAfter: currentCash - amount,
          date: dateStr,
          description: `Expense: ${formData.category} (${formData.description || ''})`,
          refType: 'expense',
          refId: expenseId,
        });
      });

      setIsModalOpen(false);
      setFormData({
        category: 'Electricity',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
      });
      triggerRefresh();
    } catch (err) {
      console.error('Error saving expense:', err);
    }
  };

  const handleDeleteExpense = async () => {
    if (deletingId) {
      await db.expenses.delete(deletingId);
      setDeletingId(null);
      triggerRefresh();
    }
  };

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch =
      e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalExpenseSum = filteredExpenses.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-4 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Header Summary */}
      <div className="bg-gradient-to-r from-rose-800 to-rose-700 text-white p-5 rounded-2xl shadow-sm flex items-center justify-between">
        <div>
          <span className="text-xs text-rose-200 font-bold uppercase">{t('totalExpenses')}</span>
          <h3 className="text-2xl font-black mt-0.5">
            {settings.currency} {totalExpenseSum.toLocaleString()}
          </h3>
          <p className="text-xs text-rose-200 mt-1">Recorded Store Operational Expenses</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="py-2.5 px-4 bg-white text-rose-900 font-bold rounded-xl text-xs sm:text-sm hover:bg-rose-50 transition-colors shadow-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addExpense')}</span>
        </button>
      </div>

      {/* Filter Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search expense description..."
            className="w-full pl-10 rtl:pl-3 rtl:pr-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full py-2.5 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
          >
            <option value="all">All Expense Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Expenses Cards */}
      <div className="space-y-2">
        {filteredExpenses.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <Receipt className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No expenses recorded yet.</p>
          </div>
        ) : (
          filteredExpenses.map((exp) => (
            <div
              key={exp.id}
              className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 flex items-center justify-center font-bold shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">
                    {exp.category}
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {exp.description || exp.category} • <span className="font-mono">{exp.date}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-black text-sm text-rose-600 dark:text-rose-400">
                  {settings.currency}{exp.amount}
                </span>
                <button
                  onClick={() => setDeletingId(exp.id!)}
                  className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-sm">{t('addExpense')}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">{t('expenseCategory')} *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.id}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('amount')} ({settings.currency}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="Enter amount"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-rose-600 text-base"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('description')}</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. July Electricity Bill"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('date')}</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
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
                  className="px-5 py-1.5 bg-rose-600 text-white font-bold rounded-xl"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmationModal
        isOpen={deletingId !== null}
        title="Delete Expense"
        message="Are you sure you want to delete this expense record?"
        onConfirm={handleDeleteExpense}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};
