import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db, getCashInHand } from '../db/db';
import type { Supplier, SupplierTransaction } from '../types';
import {
  Building2,
  Plus,
  Search,
  Phone,
  ArrowUpRight,
  History,
  DollarSign,
  X,
  Edit2,
  Trash2,
} from 'lucide-react';

export const SupplierKhataTab: React.FC = () => {
  const { t, settings, triggerRefresh, refreshTrigger } = useApp();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Supplier for details
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [supplierTransactions, setSupplierTransactions] = useState<SupplierTransaction[]>([]);

  // Modals
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierForm, setSupplierForm] = useState({ name: '', company: '', phone: '', balance: '' });

  // Pay Supplier Modal
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState<number | ''>('');
  const [payNote, setPayNote] = useState('');

  useEffect(() => {
    async function loadSuppliers() {
      const list = await db.suppliers.orderBy('name').toArray();
      setSuppliers(list);
    }
    loadSuppliers();
  }, [refreshTrigger]);

  useEffect(() => {
    async function loadTransactions() {
      if (selectedSupplier && selectedSupplier.id) {
        const txs = await db.supplierTransactions
          .where('supplierId')
          .equals(selectedSupplier.id)
          .reverse()
          .toArray();
        setSupplierTransactions(txs);
      }
    }
    loadTransactions();
  }, [selectedSupplier, refreshTrigger]);

  const totalPayables = suppliers.reduce((acc, s) => acc + (s.balance > 0 ? s.balance : 0), 0);

  // Add / Edit Supplier
  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierForm.name.trim()) return;

    const now = new Date().toISOString().split('T')[0];
    const initialBal = Number(supplierForm.balance) || 0;

    if (editingSupplier && editingSupplier.id) {
      await db.suppliers.update(editingSupplier.id, {
        name: supplierForm.name.trim(),
        company: supplierForm.company.trim(),
        phone: supplierForm.phone.trim(),
        updatedAt: now,
      });
    } else {
      const id = await db.suppliers.add({
        name: supplierForm.name.trim(),
        company: supplierForm.company.trim(),
        phone: supplierForm.phone.trim(),
        balance: initialBal,
        createdAt: now,
        updatedAt: now,
      });

      if (initialBal !== 0) {
        await db.supplierTransactions.add({
          supplierId: id,
          type: 'opening',
          amount: initialBal,
          balanceAfter: initialBal,
          date: now,
          note: 'Opening Payable Balance',
        });
      }
    }

    setIsSupplierModalOpen(false);
    triggerRefresh();
  };

  // Record Payment to Supplier
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier || !selectedSupplier.id || !payAmount) return;

    const amount = Number(payAmount);
    const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newBalance = selectedSupplier.balance - amount;

    try {
      await db.transaction(
        'rw',
        [db.suppliers, db.supplierTransactions, db.cashTransactions],
        async () => {
          // Update supplier balance
          await db.suppliers.update(selectedSupplier.id!, { balance: newBalance });

          // Record supplier transaction
          await db.supplierTransactions.add({
            supplierId: selectedSupplier.id!,
            type: 'payment',
            amount,
            balanceAfter: newBalance,
            date: dateStr,
            note: payNote.trim() || 'Payment to Supplier',
          });

          // Record cash out transaction
          const currentCash = await getCashInHand();
          await db.cashTransactions.add({
            type: 'out',
            category: 'supplier_payment',
            amount,
            balanceAfter: currentCash - amount,
            date: dateStr,
            description: `Payment to ${selectedSupplier.name} (${payNote || 'Supplier Payment'})`,
          });
        }
      );

      setSelectedSupplier({ ...selectedSupplier, balance: newBalance });
      setIsPayModalOpen(false);
      setPayAmount('');
      setPayNote('');
      triggerRefresh();
    } catch (err) {
      console.error('Error recording supplier payment:', err);
    }
  };

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.company && s.company.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      {/* Supplier Header Stats */}
      <div className="bg-gradient-to-r from-amber-700 to-amber-600 text-white p-5 rounded-2xl shadow-sm flex items-center justify-between">
        <div>
          <span className="text-xs text-amber-200 font-bold uppercase">{t('supplierKhata')}</span>
          <h3 className="text-2xl font-black mt-0.5">
            {settings.currency} {totalPayables.toLocaleString()}
          </h3>
          <p className="text-xs text-amber-100 mt-1">Total Payables to Wholesalers / Suppliers</p>
        </div>

        <button
          onClick={() => {
            setEditingSupplier(null);
            setSupplierForm({ name: '', company: '', phone: '', balance: '' });
            setIsSupplierModalOpen(true);
          }}
          className="py-2.5 px-4 bg-white text-slate-900 font-bold rounded-xl text-xs sm:text-sm hover:bg-amber-50 transition-colors shadow-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addSupplier')}</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search supplier name or company (e.g. Salman)..."
          className="w-full pl-10 rtl:pl-3 rtl:pr-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
        />
      </div>

      {/* Suppliers Grid & Statement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Supplier Cards */}
        <div className="lg:col-span-6 space-y-2 max-h-[500px] overflow-y-auto pr-1">
          {filteredSuppliers.map((s) => {
            const isSelected = selectedSupplier?.id === s.id;
            return (
              <div
                key={s.id}
                onClick={() => setSelectedSupplier(s)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-amber-50 dark:bg-slate-800 border-amber-400 dark:border-amber-400/80 shadow-sm'
                    : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{s.name}</span>
                    {s.name.toLowerCase() === 'salman' && (
                      <span className="text-[10px] bg-amber-400 text-slate-900 font-bold px-1.5 py-0.2 rounded">
                        Main Supplier
                      </span>
                    )}
                  </h4>
                  {s.company && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.company}</p>
                  )}
                  {s.phone && (
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" />
                      <span>{s.phone}</span>
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Payable</span>
                  <span
                    className={`font-black text-sm ${
                      s.balance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600'
                    }`}
                  >
                    {settings.currency}{s.balance}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Supplier Details */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
          {selectedSupplier ? (
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                    {selectedSupplier.name}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedSupplier.company || 'Wholesaler'}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Payable Balance</span>
                  <span className="text-lg font-black text-amber-600 dark:text-amber-400">
                    {settings.currency}{selectedSupplier.balance}
                  </span>
                </div>
              </div>

              {/* Pay Supplier Button */}
              <div className="my-3">
                <button
                  onClick={() => setIsPayModalOpen(true)}
                  className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>{t('paySupplier')}</span>
                </button>
              </div>

              {/* Statement History */}
              <div className="space-y-2 mt-4">
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-amber-600" />
                  <span>{t('statementHistory')}</span>
                </h4>

                <div className="space-y-1.5 max-h-[300px] overflow-y-auto text-xs pr-1">
                  {supplierTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/60 dark:border-slate-700 flex justify-between items-center"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 font-bold">
                          <span
                            className={
                              tx.type === 'payment'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }
                          >
                            {tx.type === 'payment' ? '↓ Paid' : '↑ Purchase'}
                          </span>
                          <span className="text-[10px] text-slate-400">({tx.date})</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {tx.note}
                        </p>
                      </div>

                      <div className="text-right font-bold">
                        <span
                          className={
                            tx.type === 'payment'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {settings.currency}{tx.amount}
                        </span>
                        <span className="block text-[10px] text-slate-400 font-normal">
                          Bal: {settings.currency}{tx.balanceAfter}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">
              Select a supplier (e.g. Salman) to view khata statement & make payments.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Supplier Modal */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-3">
            <h3 className="font-bold text-sm">
              {editingSupplier ? t('edit') : t('addSupplier')}
            </h3>

            <form onSubmit={handleSaveSupplier} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">{t('supplierName')} *</label>
                <input
                  type="text"
                  required
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  placeholder="e.g. Salman Traders"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('company')}</label>
                <input
                  type="text"
                  value={supplierForm.company}
                  onChange={(e) => setSupplierForm({ ...supplierForm, company: e.target.value })}
                  placeholder="e.g. Salman Wholesale Agency"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('phone')}</label>
                <input
                  type="text"
                  value={supplierForm.phone}
                  onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  placeholder="0300-1234567"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              {!editingSupplier && (
                <div>
                  <label className="block font-semibold mb-1">Opening Payable Balance ({settings.currency})</label>
                  <input
                    type="number"
                    value={supplierForm.balance}
                    onChange={(e) => setSupplierForm({ ...supplierForm, balance: e.target.value })}
                    placeholder="0"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-amber-600"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 text-white font-bold rounded-xl"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Supplier Modal */}
      {isPayModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-3">
            <h3 className="font-bold text-sm">
              {t('paySupplier')}: {selectedSupplier.name}
            </h3>
            <p className="text-xs text-slate-500">
              Current Payable: <strong className="text-amber-600">{settings.currency}{selectedSupplier.balance}</strong>
            </p>

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Payment Amount ({settings.currency}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Enter amount paid"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-emerald-700 text-base"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('note')}</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="e.g. Bank Transfer / Cash"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 text-white font-bold rounded-xl"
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
