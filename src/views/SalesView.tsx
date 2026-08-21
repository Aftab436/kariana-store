import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db, getCashInHand } from '../db/db';
import type { Product, Customer, Sale, SaleItem, PaymentType } from '../types';
import { ReceiptModal } from '../components/ReceiptModal';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  User,
  CheckCircle,
  History,
  Printer,
  Sparkles,
  Barcode,
  Package,
} from 'lucide-react';

export const SalesView: React.FC = () => {
  const { t, settings, triggerRefresh, refreshTrigger } = useApp();
  const [activeSubTab, setActiveSubTab] = useState<'pos' | 'history'>('pos');

  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<SaleItem[]>([]);

  const [selectedCustomerId, setSelectedCustomerId] = useState<number | 'walkin'>('walkin');
  const [discount, setDiscount] = useState<number>(0);
  const [paymentType, setPaymentType] = useState<PaymentType>('cash');
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [salesHistory, setSalesHistory] = useState<Sale[]>([]);
  const [historySearch, setHistorySearch] = useState('');

  // Load products, customers, and sale history
  useEffect(() => {
    async function loadData() {
      const allProducts = await db.products.toArray();
      setProducts(allProducts);

      const allCustomers = await db.customers.toArray();
      setCustomers(allCustomers);

      const allSales = await db.sales.orderBy('id').reverse().toArray();
      setSalesHistory(allSales);
    }
    loadData();
  }, [refreshTrigger]);

  // Cart Calculations
  const totalAmount = cart.reduce((acc, item) => acc + item.total, 0);
  const netAmount = Math.max(0, totalAmount - discount);

  // Auto update paid amount based on payment type
  useEffect(() => {
    if (paymentType === 'cash') {
      setPaidAmount(netAmount);
    } else if (paymentType === 'credit') {
      setPaidAmount(0);
    }
  }, [paymentType, netAmount]);

  const remainingBalance = Math.max(0, netAmount - paidAmount);

  // Add Item to Cart
  const addToCart = (product: Product) => {
    // Check stock if negative stock not allowed
    if (!settings.allowNegativeStock && product.stock <= 0) {
      alert(`Out of stock! ${product.name} stock is 0.`);
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((i) => i.productId === product.id);
      if (existing) {
        if (!settings.allowNegativeStock && existing.quantity >= product.stock) {
          alert(`Cannot add more than current stock (${product.stock})`);
          return prevCart;
        }
        return prevCart.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.salePrice }
            : i
        );
      } else {
        return [
          ...prevCart,
          {
            productId: product.id!,
            productName: product.name,
            unit: product.unit,
            purchasePrice: product.purchasePrice,
            salePrice: product.salePrice,
            quantity: 1,
            total: product.salePrice,
          },
        ];
      }
    });
  };

  // Update Cart Qty
  const updateQty = (productId: number, delta: number) => {
    const product = products.find((p) => p.id === productId);
    setCart((prevCart) =>
      prevCart
        .map((item) => {
          if (item.productId === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (!settings.allowNegativeStock && product && newQty > product.stock) {
              alert(`Cannot exceed stock level (${product.stock})`);
              return item;
            }
            return { ...item, quantity: newQty, total: newQty * item.salePrice };
          }
          return item;
        })
        .filter(Boolean) as SaleItem[]
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.productId !== productId));
  };

  // Complete Sale Handler
  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      alert(t('emptyCart'));
      return;
    }

    if (paymentType === 'credit' && selectedCustomerId === 'walkin') {
      alert('Credit sales require selecting a registered Customer account!');
      return;
    }

    const now = new Date();
    const invoiceNo = `INV-${now.getFullYear()}${(now.getMonth() + 1)
      .toString()
      .padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    let customerName = t('walkInCustomer');
    let customerObj: Customer | undefined;

    if (selectedCustomerId !== 'walkin') {
      customerObj = customers.find((c) => c.id === selectedCustomerId);
      if (customerObj) customerName = customerObj.name;
    }

    const dateStr = now.toISOString().replace('T', ' ').substring(0, 19);

    const newSale: Sale = {
      invoiceNo,
      customerId: selectedCustomerId === 'walkin' ? undefined : selectedCustomerId,
      customerName,
      totalAmount,
      discount,
      netAmount,
      paidAmount,
      balanceAmount: remainingBalance,
      paymentType,
      items: cart,
      date: dateStr,
      notes,
      createdAt: dateStr,
    };

    try {
      await db.transaction(
        'rw',
        [
          db.sales,
          db.products,
          db.customers,
          db.customerTransactions,
          db.cashTransactions,
          db.stockTransactions,
        ],
        async () => {
          // 1. Save Sale record
          const saleId = await db.sales.add(newSale);
          newSale.id = saleId;

          // 2. Reduce Stock for each item & record stock movement
          for (const item of cart) {
            const product = await db.products.get(item.productId);
            if (product) {
              const oldStock = product.stock;
              const newStock = oldStock - item.quantity;
              await db.products.update(item.productId, { stock: newStock });

              await db.stockTransactions.add({
                productId: item.productId,
                productName: item.productName,
                type: 'sale',
                qty: item.quantity,
                oldStock,
                newStock,
                date: dateStr,
                reason: `Sale Invoice #${invoiceNo}`,
              });
            }
          }

          // 3. Update Customer Khata if credit or partial payment
          if (selectedCustomerId !== 'walkin' && customerObj && remainingBalance > 0) {
            const newCustomerBalance = customerObj.balance + remainingBalance;
            await db.customers.update(selectedCustomerId, { balance: newCustomerBalance });

            await db.customerTransactions.add({
              customerId: selectedCustomerId,
              type: 'sale',
              amount: remainingBalance,
              balanceAfter: newCustomerBalance,
              date: dateStr,
              note: `Credit Sale Invoice #${invoiceNo}`,
              saleId,
            });
          }

          // 4. Record Cash In Hand if paidAmount > 0
          if (paidAmount > 0) {
            const currentCash = await getCashInHand();
            const newCash = currentCash + paidAmount;
            await db.cashTransactions.add({
              type: 'in',
              category: 'sale',
              amount: paidAmount,
              balanceAfter: newCash,
              date: dateStr,
              description: `Cash Sale Invoice #${invoiceNo} (${customerName})`,
              refType: 'sale',
              refId: saleId,
            });
          }
        }
      );

      // Open receipt modal & reset POS
      setCompletedSale(newSale);
      setCart([]);
      setDiscount(0);
      setNotes('');
      setPaidAmount(0);
      setSelectedCustomerId('walkin');
      setPaymentType('cash');
      triggerRefresh();
    } catch (err) {
      console.error('Error completing sale:', err);
      alert('Error saving sale. Please try again.');
    }
  };

  // Filtered Products
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.barcode && p.barcode.includes(searchQuery))
  );

  // Filtered History
  const filteredHistory = salesHistory.filter(
    (s) =>
      s.invoiceNo.toLowerCase().includes(historySearch.toLowerCase()) ||
      s.customerName.toLowerCase().includes(historySearch.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Receipt Modal Popup */}
      <ReceiptModal sale={completedSale} onClose={() => setCompletedSale(null)} />

      {/* Sub Tabs: POS vs History */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-1.5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveSubTab('pos')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'pos'
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>{t('posTitle')}</span>
        </button>
        <button
          onClick={() => setActiveSubTab('history')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'history'
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <History className="w-4 h-4" />
          <span>{t('saleHistory')}</span>
        </button>
      </div>

      {activeSubTab === 'pos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left / Top: Product Picker */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchProductPOS')}
                className="w-full pl-11 rtl:pl-4 rtl:pr-11 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 text-slate-900 dark:text-white"
              />
            </div>

            {/* Product Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[480px] overflow-y-auto pr-1">
              {filteredProducts.map((product) => {
                const isOutOfStock = product.stock <= 0;
                return (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className={`p-3 rounded-xl border text-left rtl:text-right transition-all flex flex-col justify-between group active:scale-95 ${
                      isOutOfStock
                        ? 'bg-slate-100 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-60'
                        : 'bg-amber-50/40 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700 hover:border-emerald-500 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          {product.category}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                            product.stock <= product.minStock
                              ? 'bg-red-100 dark:bg-red-950 text-red-600'
                              : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700'
                          }`}
                        >
                          {product.stock} {product.unit}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white mt-1 line-clamp-2">
                        {product.name}
                      </h4>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                      <span className="font-black text-sm text-emerald-700 dark:text-amber-400">
                        {settings.currency}{product.salePrice}
                      </span>
                      <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                        +
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right / Bottom: Cart & POS Checkout */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4 flex flex-col justify-between">
            <div>
              {/* Cart Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-base">
                  <ShoppingCart className="w-5 h-5 text-emerald-600" />
                  <span>{t('cart')}</span>
                  <span className="text-xs bg-amber-100 dark:bg-slate-700 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded-full">
                    {cart.length} {t('itemsCount')}
                  </span>
                </div>
                {cart.length > 0 && (
                  <button
                    onClick={() => setCart([])}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Cart Items List */}
              <div className="space-y-2 my-3 max-h-[220px] overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>{t('emptyCart')}</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700"
                    >
                      <div className="flex-1 pr-2">
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {item.productName}
                        </h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {settings.currency}{item.salePrice} / {item.unit}
                        </p>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5">
                        <button
                          onClick={() => updateQty(item.productId, -1)}
                          className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-white flex items-center justify-center hover:bg-slate-200 text-xs font-bold"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-slate-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.productId, 1)}
                          className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-white flex items-center justify-center hover:bg-slate-200 text-xs font-bold"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="w-16 text-right font-black text-xs text-emerald-700 dark:text-amber-400 pl-2">
                        {settings.currency}{item.total}
                      </div>

                      <button
                        onClick={() => removeFromCart(item.productId)}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Checkout Form */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                {/* Select Customer */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {t('selectCustomer')}
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) =>
                      setSelectedCustomerId(
                        e.target.value === 'walkin' ? 'walkin' : Number(e.target.value)
                      )
                    }
                    className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                  >
                    <option value="walkin">{t('walkInCustomer')}</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({t('balance')}: {settings.currency}{c.balance})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Discount & Payment Type */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {t('discount')} ({settings.currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={discount || ''}
                      onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                      placeholder="0"
                      className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {t('paymentType')}
                    </label>
                    <select
                      value={paymentType}
                      onChange={(e) => setPaymentType(e.target.value as PaymentType)}
                      className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="cash">{t('cashPayment')}</option>
                      <option value="credit">{t('creditPayment')}</option>
                      <option value="partial">{t('partialPayment')}</option>
                    </select>
                  </div>
                </div>

                {/* Paid Amount (if partial) */}
                {paymentType === 'partial' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {t('paidAmount')} ({settings.currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={netAmount}
                      value={paidAmount || ''}
                      onChange={(e) => setPaidAmount(Number(e.target.value))}
                      className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-emerald-700 dark:text-amber-400"
                    />
                  </div>
                )}

                {/* Summary Box */}
                <div className="p-3 bg-slate-900 text-white rounded-xl space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-slate-300">
                    <span>{t('subtotal')}:</span>
                    <span>
                      {settings.currency}{totalAmount}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-rose-400">
                      <span>{t('discount')}:</span>
                      <span>
                        -{settings.currency}{discount}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-black text-amber-400 pt-1 border-t border-slate-800">
                    <span>{t('netTotal')}:</span>
                    <span>
                      {settings.currency}{netAmount}
                    </span>
                  </div>
                  {remainingBalance > 0 && (
                    <div className="flex justify-between text-amber-300 font-bold">
                      <span>{t('remaining')} (Udhar):</span>
                      <span>
                        {settings.currency}{remainingBalance}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Complete Sale Button */}
            <button
              onClick={handleCompleteSale}
              disabled={cart.length === 0}
              className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2 shadow-lg active:scale-98 ${
                cart.length === 0
                  ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
              }`}
            >
              <CheckCircle className="w-5 h-5" />
              <span>{t('completeSale')}</span>
            </button>
          </div>
        </div>
      ) : (
        /* History Sub Tab */
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search invoice number or customer..."
              className="w-full pl-11 rtl:pl-4 rtl:pr-11 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-2">
            {filteredHistory.length === 0 ? (
              <p className="text-center py-8 text-xs text-slate-400">No sale records found.</p>
            ) : (
              filteredHistory.map((sale) => (
                <div
                  key={sale.id}
                  className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        #{sale.invoiceNo}
                      </span>
                      <span className="uppercase text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {sale.paymentType}
                      </span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {sale.customerName} • {sale.date}
                    </p>
                    <p className="text-slate-400 text-[10px] mt-0.5">
                      {sale.items.length} items ({sale.items.map((i) => i.productName).join(', ')})
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-black text-sm text-emerald-700 dark:text-amber-400">
                      {settings.currency}{sale.netAmount}
                    </p>
                    {sale.balanceAmount > 0 && (
                      <p className="text-[10px] text-red-600 dark:text-red-400 font-bold">
                        Udhar: {settings.currency}{sale.balanceAmount}
                      </p>
                    )}
                    <button
                      onClick={() => setCompletedSale(sale)}
                      className="mt-1 px-2.5 py-1 bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold rounded-lg text-[10px] flex items-center gap-1 ml-auto rtl:mr-auto rtl:ml-0"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Receipt</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
