import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db, getCashInHand } from '../db/db';
import type { Product, Supplier, Purchase, PurchaseItem } from '../types';
import {
  ShoppingBag,
  Plus,
  Trash2,
  Search,
  CheckCircle,
  History,
  Building2,
  Package,
} from 'lucide-react';

export const PurchasesView: React.FC = () => {
  const { t, settings, triggerRefresh, refreshTrigger } = useApp();
  const [activeSubTab, setActiveSubTab] = useState<'entry' | 'history'>('entry');

  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const [selectedSupplierId, setSelectedSupplierId] = useState<number | ''>('');
  const [items, setItems] = useState<PurchaseItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [notes, setNotes] = useState('');

  // Item Picker
  const [selectedProductId, setSelectedProductId] = useState<number | ''>('');
  const [itemQty, setItemQty] = useState<number | ''>(1);
  const [itemPrice, setItemPrice] = useState<number | ''>('');

  const [purchaseHistory, setPurchaseHistory] = useState<Purchase[]>([]);

  useEffect(() => {
    async function loadData() {
      const allProducts = await db.products.toArray();
      setProducts(allProducts);

      const allSuppliers = await db.suppliers.toArray();
      setSuppliers(allSuppliers);
      if (allSuppliers.length > 0 && !selectedSupplierId) {
        setSelectedSupplierId(allSuppliers[0].id!);
      }

      const history = await db.purchases.orderBy('id').reverse().toArray();
      setPurchaseHistory(history);
    }
    loadData();
  }, [refreshTrigger]);

  const handleProductSelect = (id: number) => {
    setSelectedProductId(id);
    const p = products.find((prod) => prod.id === id);
    if (p) {
      setItemPrice(p.purchasePrice);
    }
  };

  const handleAddItem = () => {
    if (!selectedProductId || !itemQty || !itemPrice) return;

    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return;

    const qty = Number(itemQty);
    const price = Number(itemPrice);

    setItems((prev) => [
      ...prev,
      {
        productId: prod.id!,
        productName: prod.name,
        unit: prod.unit,
        purchasePrice: price,
        quantity: qty,
        total: qty * price,
      },
    ]);

    setSelectedProductId('');
    setItemQty(1);
    setItemPrice('');
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const totalAmount = items.reduce((acc, i) => acc + i.total, 0);
  const netAmount = Math.max(0, totalAmount - discount);
  const remainingPayable = Math.max(0, netAmount - paidAmount);

  const handleCompletePurchase = async () => {
    if (items.length === 0) {
      alert('Please add products to purchase entry.');
      return;
    }

    if (!selectedSupplierId) {
      alert('Please select a supplier.');
      return;
    }

    const supplierObj = suppliers.find((s) => s.id === selectedSupplierId);
    if (!supplierObj) return;

    const now = new Date();
    const invoiceNo = `PUR-${now.getFullYear()}${(now.getMonth() + 1)
      .toString()
      .padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const dateStr = now.toISOString().replace('T', ' ').substring(0, 19);

    const newPurchase: Purchase = {
      invoiceNo,
      supplierId: supplierObj.id,
      supplierName: supplierObj.name,
      totalAmount,
      discount,
      netAmount,
      paidAmount,
      balanceAmount: remainingPayable,
      items,
      date: dateStr,
      notes,
      createdAt: dateStr,
    };

    try {
      await db.transaction(
        'rw',
        [
          db.purchases,
          db.products,
          db.suppliers,
          db.supplierTransactions,
          db.cashTransactions,
          db.stockTransactions,
        ],
        async () => {
          // 1. Save purchase
          const purchaseId = await db.purchases.add(newPurchase);

          // 2. Increase stock for each product
          for (const item of items) {
            const product = await db.products.get(item.productId);
            if (product) {
              const oldStock = product.stock;
              const newStock = oldStock + item.quantity;

              // Update product stock and optionally purchasePrice
              await db.products.update(item.productId, {
                stock: newStock,
                purchasePrice: item.purchasePrice,
              });

              await db.stockTransactions.add({
                productId: item.productId,
                productName: item.productName,
                type: 'purchase',
                qty: item.quantity,
                oldStock,
                newStock,
                date: dateStr,
                reason: `Purchase #${invoiceNo}`,
              });
            }
          }

          // 3. Update Supplier Khata if remaining payable > 0
          if (remainingPayable > 0) {
            const newSupplierBalance = supplierObj.balance + remainingPayable;
            await db.suppliers.update(supplierObj.id!, { balance: newSupplierBalance });

            await db.supplierTransactions.add({
              supplierId: supplierObj.id!,
              type: 'purchase',
              amount: remainingPayable,
              balanceAfter: newSupplierBalance,
              date: dateStr,
              note: `Credit Purchase #${invoiceNo}`,
              purchaseId,
            });
          }

          // 4. Record Cash Out if paidAmount > 0
          if (paidAmount > 0) {
            const currentCash = await getCashInHand();
            await db.cashTransactions.add({
              type: 'out',
              category: 'supplier_payment',
              amount: paidAmount,
              balanceAfter: currentCash - paidAmount,
              date: dateStr,
              description: `Payment for Purchase #${invoiceNo} (${supplierObj.name})`,
            });
          }
        }
      );

      // Reset form
      setItems([]);
      setDiscount(0);
      setPaidAmount(0);
      setNotes('');
      triggerRefresh();
      alert('Purchase entry saved & stock updated successfully!');
    } catch (err) {
      console.error('Error completing purchase:', err);
      alert('Failed to save purchase.');
    }
  };

  return (
    <div className="space-y-4 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Sub Tabs */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-1.5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveSubTab('entry')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'entry'
              ? 'bg-blue-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>{t('purchaseTitle')}</span>
        </button>
        <button
          onClick={() => setActiveSubTab('history')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'history'
              ? 'bg-blue-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <History className="w-4 h-4" />
          <span>{t('purchaseHistory')}</span>
        </button>
      </div>

      {activeSubTab === 'entry' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          {/* Form */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
            {/* Select Supplier */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {t('selectSupplier')} *
              </label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-900 dark:text-white"
              >
                <option value="">-- Select Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.company || 'Wholesaler'}) - Payable: {settings.currency}{s.balance}
                  </option>
                ))}
              </select>
            </div>

            {/* Add Products to Purchase Box */}
            <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white">Add Item to Stock</h4>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6">
                  <select
                    value={selectedProductId}
                    onChange={(e) => handleProductSelect(Number(e.target.value))}
                    className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="">Select Product...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Cur Stock: {p.stock} {p.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <input
                    type="number"
                    min="1"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Qty"
                    className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  />
                </div>

                <div className="sm:col-span-3">
                  <input
                    type="number"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder={`Price (${settings.currency})`}
                    className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  />
                </div>
              </div>

              <button
                onClick={handleAddItem}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Item to Purchase</span>
              </button>
            </div>

            {/* Added Purchase Items Table */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white">Purchase Invoice Items</h4>
              {items.length === 0 ? (
                <p className="text-center py-6 text-slate-400">No items added yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {item.productName}
                        </span>
                        <p className="text-[11px] text-slate-500">
                          {item.quantity} {item.unit} x {settings.currency}{item.purchasePrice}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-black text-blue-700 dark:text-blue-400">
                          {settings.currency}{item.total}
                        </span>
                        <button
                          onClick={() => handleRemoveItem(idx)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Purchase Payment Summary
              </h3>

              <div>
                <label className="block font-semibold mb-1">Discount ({settings.currency})</label>
                <input
                  type="number"
                  min="0"
                  value={discount || ''}
                  onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                  placeholder="0"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Paid Amount ({settings.currency})</label>
                <input
                  type="number"
                  min="0"
                  value={paidAmount || ''}
                  onChange={(e) => setPaidAmount(Number(e.target.value))}
                  placeholder="Paid now"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-emerald-700 dark:text-amber-400"
                />
              </div>

              <div className="p-3 bg-slate-900 text-white rounded-xl space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-300">
                  <span>Subtotal:</span>
                  <span>
                    {settings.currency}{totalAmount}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-rose-400">
                    <span>Discount:</span>
                    <span>
                      -{settings.currency}{discount}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-amber-400 pt-1 border-t border-slate-800">
                  <span>Net Total:</span>
                  <span>
                    {settings.currency}{netAmount}
                  </span>
                </div>
                {remainingPayable > 0 && (
                  <div className="flex justify-between text-amber-300 font-bold">
                    <span>Remaining Payable:</span>
                    <span>
                      {settings.currency}{remainingPayable}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleCompletePurchase}
              disabled={items.length === 0}
              className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2 shadow-lg ${
                items.length === 0
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30'
              }`}
            >
              <CheckCircle className="w-5 h-5" />
              <span>{t('completePurchase')}</span>
            </button>
          </div>
        </div>
      ) : (
        /* Purchase History */
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
          {purchaseHistory.length === 0 ? (
            <p className="text-center py-8 text-slate-400">No purchase records found.</p>
          ) : (
            purchaseHistory.map((p) => (
              <div
                key={p.id}
                className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center"
              >
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    #{p.invoiceNo} — {p.supplierName}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">{p.date}</p>
                  <p className="text-slate-400 text-[10px] mt-0.5">
                    {p.items.length} items ({p.items.map((i) => i.productName).join(', ')})
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-black text-sm text-blue-700 dark:text-blue-400">
                    {settings.currency}{p.netAmount}
                  </p>
                  <p className="text-[10px] text-slate-500">Paid: {settings.currency}{p.paidAmount}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
