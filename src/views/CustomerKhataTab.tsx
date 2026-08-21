import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db, getCashInHand } from '../db/db';
import type { Customer, CustomerTransaction } from '../types';
import {
  UserCheck,
  Plus,
  Search,
  Phone,
  MapPin,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  DollarSign,
  X,
  Edit2,
  Trash2,
} from 'lucide-react';

export const CustomerKhataTab: React.FC = () => {
  const { t, settings, triggerRefresh, refreshTrigger } = useApp();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Customer for Details / Statement
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerTransactions, setCustomerTransactions] = useState<CustomerTransaction[]>([]);

  // Modals
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', address: '', balance: '' });

  // Payment Received Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [paymentNote, setPaymentNote] = useState('');

  // Add Manual Credit Modal
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState<number | ''>('');
  const [creditNote, setCreditNote] = useState('');

  useEffect(() => {
    async function loadCustomers() {
      const list = await db.customers.orderBy('name').toArray();
      setCustomers(list);
    }
    loadCustomers();
  }, [refreshTrigger]);

  // Load transactions when customer selected
  useEffect(() => {
    async function loadTransactions() {
      if (selectedCustomer && selectedCustomer.id) {
        const txs = await db.customerTransactions
          .where('customerId')
          .equals(selectedCustomer.id)
          .reverse()
          .toArray();
        setCustomerTransactions(txs);
      }
    }
    loadTransactions();
  }, [selectedCustomer, refreshTrigger]);

  const totalReceivables = customers.reduce((acc, c) => acc + (c.balance > 0 ? c.balance : 0), 0);

  // Add / Edit Customer
  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerForm.name.trim()) return;

    const now = new Date().toISOString().split('T')[0];
    const initialBal = Number(customerForm.balance) || 0;

    if (editingCustomer && editingCustomer.id) {
      await db.customers.update(editingCustomer.id, {
        name: customerForm.name.trim(),
        phone: customerForm.phone.trim(),
        address: customerForm.address.trim(),
        updatedAt: now,
      });
    } else {
      const id = await db.customers.add({
        name: customerForm.name.trim(),
        phone: customerForm.phone.trim(),
        address: customerForm.address.trim(),
        balance: initialBal,
        createdAt: now,
        updatedAt: now,
      });

      if (initialBal !== 0) {
        await db.customerTransactions.add({
          customerId: id,
          type: 'opening',
          amount: initialBal,
          balanceAfter: initialBal,
          date: now,
          note: 'Opening Credit Balance',
        });
      }
    }

    setIsCustomerModalOpen(false);
    triggerRefresh();
  };

  // Record Payment Received from Customer
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !selectedCustomer.id || !paymentAmount) return;

    const amount = Number(paymentAmount);
    const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newBalance = selectedCustomer.balance - amount;

    try {
      await db.transaction(
        'rw',
        [db.customers, db.customerTransactions, db.cashTransactions],
        async () => {
          // Update customer balance
          await db.customers.update(selectedCustomer.id!, { balance: newBalance });

          // Record customer transaction
          await db.customerTransactions.add({
            customerId: selectedCustomer.id!,
            type: 'payment',
            amount,
            balanceAfter: newBalance,
            date: dateStr,
            note: paymentNote.trim() || 'Payment Received',
          });

          // Record cash in transaction
          const currentCash = await getCashInHand();
          await db.cashTransactions.add({
            type: 'in',
            category: 'customer_payment',
            amount,
            balanceAfter: currentCash + amount,
            date: dateStr,
            description: `Payment from ${selectedCustomer.name} (${paymentNote || 'Khata Payment'})`,
          });
        }
      );

      setSelectedCustomer({ ...selectedCustomer, balance: newBalance });
      setIsPaymentModalOpen(false);
      setPaymentAmount('');
      setPaymentNote('');
      triggerRefresh();
    } catch (err) {
      console.error('Error recording payment:', err);
    }
  };

  // Add Manual Credit (Udhar)
  const handleAddManualCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !selectedCustomer.id || !creditAmount) return;

    const amount = Number(creditAmount);
    const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newBalance = selectedCustomer.balance + amount;

    await db.customers.update(selectedCustomer.id!, { balance: newBalance });
    await db.customerTransactions.add({
      customerId: selectedCustomer.id!,
      type: 'credit',
      amount,
      balanceAfter: newBalance,
      date: dateStr,
      note: creditNote.trim() || 'Manual Credit Added',
    });

    setSelectedCustomer({ ...selectedCustomer, balance: newBalance });
    setIsCreditModalOpen(false);
    setCreditAmount('');
    setCreditNote('');
    triggerRefresh();
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.phone && c.phone.includes(searchQuery))
  );

  return (
    <div className="space-y-4">
      {/* Customer Header Stats */}
      <div className="bg-gradient-to-r from-red-800 to-rose-700 text-white p-5 rounded-2xl shadow-sm flex items-center justify-between">
        <div>
          <span className="text-xs text-rose-200 font-bold uppercase">{t('customerKhata')}</span>
          <h3 className="text-2xl font-black mt-0.5">
            {settings.currency} {totalReceivables.toLocaleString()}
          </h3>
          <p className="text-xs text-rose-200 mt-1">Total Udhar Pending Across Customers</p>
        </div>

        <button
          onClick={() => {
            setEditingCustomer(null);
            setCustomerForm({ name: '', phone: '', address: '', balance: '' });
            setIsCustomerModalOpen(true);
          }}
          className="py-2.5 px-4 bg-white text-rose-900 font-bold rounded-xl text-xs sm:text-sm hover:bg-rose-50 transition-colors shadow-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addCustomer')}</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search customer by name or phone..."
          className="w-full pl-10 rtl:pl-3 rtl:pr-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
        />
      </div>

      {/* Customers List & Selected Statement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Customer Cards */}
        <div className="lg:col-span-6 space-y-2 max-h-[500px] overflow-y-auto pr-1">
          {filteredCustomers.map((c) => {
            const isSelected = selectedCustomer?.id === c.id;
            return (
              <div
                key={c.id}
                onClick={() => setSelectedCustomer(c)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-amber-50 dark:bg-slate-800 border-amber-400 dark:border-amber-400/80 shadow-sm'
                    : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{c.name}</span>
                  </h4>
                  {c.phone && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" />
                      <span>{c.phone}</span>
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('balance')}</span>
                  <span
                    className={`font-black text-sm ${
                      c.balance > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600'
                    }`}
                  >
                    {settings.currency}{c.balance}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Customer Statement Drawer / Details */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
          {selectedCustomer ? (
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                    {selectedCustomer.name}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedCustomer.phone || 'No Phone'}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">{t('balance')}</span>
                  <span className="text-lg font-black text-red-600 dark:text-red-400">
                    {settings.currency}{selectedCustomer.balance}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Receive Payment / Add Credit */}
              <div className="grid grid-cols-2 gap-2 my-3">
                <button
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>{t('receivePayment')}</span>
                </button>

                <button
                  onClick={() => setIsCreditModalOpen(true)}
                  className="py-2 px-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>{t('addCredit')}</span>
                </button>
              </div>

              {/* Transaction Statement History */}
              <div className="space-y-2 mt-4">
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-emerald-600" />
                  <span>{t('statementHistory')}</span>
                </h4>

                <div className="space-y-1.5 max-h-[300px] overflow-y-auto text-xs pr-1">
                  {customerTransactions.map((tx) => (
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
                                : 'text-red-600 dark:text-red-400'
                            }
                          >
                            {tx.type === 'payment' ? '↓ Payment' : '↑ Credit'}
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
                              : 'text-red-600 dark:text-red-400'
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
              Select a customer to view khata statement & record payments.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Customer Modal */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-3">
            <h3 className="font-bold text-sm">
              {editingCustomer ? t('edit') : t('addCustomer')}
            </h3>

            <form onSubmit={handleSaveCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">{t('customerName')} *</label>
                <input
                  type="text"
                  required
                  value={customerForm.name}
                  onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  placeholder="e.g. Ali Raza"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('phone')}</label>
                <input
                  type="text"
                  value={customerForm.phone}
                  onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                  placeholder="0300-1234567"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('address')}</label>
                <input
                  type="text"
                  value={customerForm.address}
                  onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                  placeholder="Address / Street"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              {!editingCustomer && (
                <div>
                  <label className="block font-semibold mb-1">Opening Credit Balance ({settings.currency})</label>
                  <input
                    type="number"
                    value={customerForm.balance}
                    onChange={(e) => setCustomerForm({ ...customerForm, balance: e.target.value })}
                    placeholder="0"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-red-600"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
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

      {/* Payment Received Modal */}
      {isPaymentModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-3">
            <h3 className="font-bold text-sm">
              {t('receivePayment')}: {selectedCustomer.name}
            </h3>
            <p className="text-xs text-slate-500">
              Current Udhar Balance: <strong className="text-red-600">{settings.currency}{selectedCustomer.balance}</strong>
            </p>

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">{t('paidAmount')} ({settings.currency}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Enter amount received"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-emerald-700 text-base"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('note')}</label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="e.g. Cash received by Ali"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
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

      {/* Manual Credit Modal */}
      {isCreditModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-3">
            <h3 className="font-bold text-sm">
              {t('addCredit')}: {selectedCustomer.name}
            </h3>

            <form onSubmit={handleAddManualCredit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Credit Amount ({settings.currency}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Enter credit amount"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-red-600 text-base"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">{t('note')}</label>
                <input
                  type="text"
                  value={creditNote}
                  onChange={(e) => setCreditNote(e.target.value)}
                  placeholder="e.g. Previous balance added"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreditModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-red-600 text-white font-bold rounded-xl"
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
