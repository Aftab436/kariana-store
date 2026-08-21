import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { db } from '../db/db';
import type { Product, ProductUnit } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertTriangle,
  Calendar,
  X,
  CheckCircle,
  SlidersHorizontal,
  Barcode,
} from 'lucide-react';

const PRODUCT_UNITS: ProductUnit[] = [
  'Piece',
  'Packet',
  'Box',
  'Kg',
  'Gram',
  'Liter',
  'Ml',
  'Dozen',
  'Bottle',
];

const CATEGORIES = [
  'Grocery',
  'Oil & Ghee',
  'Grains & Pulses',
  'Tea & Coffee',
  'Dairy',
  'Personal Care',
  'Household',
  'Snacks & Biscuits',
  'Beverages',
  'Spices & Masala',
  'Other',
];

export const ProductsView: React.FC = () => {
  const { t, settings, triggerRefresh, refreshTrigger } = useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'all' | 'lowstock' | 'expiry'>('all');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [formData, setFormData] = useState<{
    name: string;
    category: string;
    unit: ProductUnit;
    purchasePrice: number | '';
    salePrice: number | '';
    stock: number | '';
    minStock: number | '';
    barcode: string;
    expiryDate: string;
  }>({
    name: '',
    category: 'Grocery',
    unit: 'Piece',
    purchasePrice: '',
    salePrice: '',
    stock: '',
    minStock: 5,
    barcode: '',
    expiryDate: '',
  });

  // Stock Adjustment Modal
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState<number | ''>('');
  const [adjustType, setAdjustType] = useState<'add' | 'subtract'>('add');

  // Delete Confirmation
  const [deletingProductId, setDeletingProductId] = useState<number | null>(null);

  useEffect(() => {
    async function loadProducts() {
      const allProducts = await db.products.orderBy('name').toArray();
      setProducts(allProducts);
    }
    loadProducts();
  }, [refreshTrigger]);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      category: 'Grocery',
      unit: 'Piece',
      purchasePrice: '',
      salePrice: '',
      stock: '',
      minStock: 5,
      barcode: '',
      expiryDate: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      unit: product.unit,
      purchasePrice: product.purchasePrice,
      salePrice: product.salePrice,
      stock: product.stock,
      minStock: product.minStock,
      barcode: product.barcode || '',
      expiryDate: product.expiryDate || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Product name cannot be empty');
      return;
    }

    const now = new Date().toISOString().split('T')[0];

    const productPayload: Omit<Product, 'id'> = {
      name: formData.name.trim(),
      category: formData.category,
      unit: formData.unit,
      purchasePrice: Number(formData.purchasePrice) || 0,
      salePrice: Number(formData.salePrice) || 0,
      stock: Number(formData.stock) || 0,
      minStock: Number(formData.minStock) || 0,
      barcode: formData.barcode.trim() || undefined,
      expiryDate: formData.expiryDate || undefined,
      createdAt: editingProduct ? editingProduct.createdAt : now,
      updatedAt: now,
    };

    if (editingProduct && editingProduct.id) {
      await db.products.update(editingProduct.id, productPayload);
    } else {
      await db.products.add(productPayload as Product);
    }

    setIsModalOpen(false);
    triggerRefresh();
  };

  const handleDeleteProduct = async () => {
    if (deletingProductId) {
      await db.products.delete(deletingProductId);
      setDeletingProductId(null);
      triggerRefresh();
    }
  };

  const handleSaveStockAdjustment = async () => {
    if (!adjustingProduct || !adjustingProduct.id || !adjustQty) return;

    const qtyNum = Number(adjustQty);
    const oldStock = adjustingProduct.stock;
    const newStock = adjustType === 'add' ? oldStock + qtyNum : oldStock - qtyNum;

    const now = new Date().toISOString().split('T')[0];

    await db.products.update(adjustingProduct.id, { stock: newStock });
    await db.stockTransactions.add({
      productId: adjustingProduct.id,
      productName: adjustingProduct.name,
      type: 'adjustment',
      qty: qtyNum,
      oldStock,
      newStock,
      date: now,
      reason: `Manual Adjustment (${adjustType})`,
    });

    setAdjustingProduct(null);
    setAdjustQty('');
    triggerRefresh();
  };

  // Filtering Logic
  const todayStr = new Date().toISOString().split('T')[0];
  const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.barcode && p.barcode.includes(searchQuery));

    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;

    if (activeTab === 'lowstock') {
      return matchesSearch && matchesCategory && p.stock <= p.minStock;
    }
    if (activeTab === 'expiry') {
      return matchesSearch && matchesCategory && p.expiryDate && p.expiryDate <= in30Days;
    }

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-4 pb-20 pt-2 animate-in fade-in duration-200">
      {/* Top Controls Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center font-bold">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('productsList')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total {products.length} Products in Inventory
            </p>
          </div>
        </div>

        <button
          onClick={openAddModal}
          className="py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-md shadow-emerald-700/20 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addProduct')}</span>
        </button>
      </div>

      {/* Tabs: All / Low Stock / Expiry Alert */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'all'
              ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-900 shadow-sm'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          All Items ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('lowstock')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'lowstock'
              ? 'bg-amber-500 text-slate-900 shadow-sm font-extrabold'
              : 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{t('lowStockAlert')} ({products.filter((p) => p.stock <= p.minStock).length})</span>
        </button>
        <button
          onClick={() => setActiveTab('expiry')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'expiry'
              ? 'bg-rose-600 text-white shadow-sm font-extrabold'
              : 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>{t('expiryAlert')} ({products.filter((p) => p.expiryDate && p.expiryDate <= in30Days).length})</span>
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 absolute left-3 rtl:left-auto rtl:right-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchProduct')}
            className="w-full pl-9 rtl:pl-3 rtl:pr-9 pr-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full py-2 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
          >
            <option value="all">{t('allCategories')}</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Product List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredProducts.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 dark:text-slate-500 text-xs bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p>No products match your criteria.</p>
          </div>
        ) : (
          filteredProducts.map((p) => {
            const isLow = p.stock <= p.minStock;
            const isExpired = p.expiryDate && p.expiryDate <= todayStr;
            const isNearExpiry = p.expiryDate && p.expiryDate > todayStr && p.expiryDate <= in30Days;

            return (
              <div
                key={p.id}
                className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-700 space-y-3 relative hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      {p.category}
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1">
                      {p.name}
                    </h3>
                    {p.barcode && (
                      <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                        <Barcode className="w-3 h-3" />
                        <span>{p.barcode}</span>
                      </span>
                    )}
                  </div>

                  {/* Stock Pill */}
                  <div
                    className={`px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1 ${
                      isLow
                        ? 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400 animate-pulse'
                        : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    <span>
                      {p.stock} {p.unit}
                    </span>
                    {isLow && <AlertTriangle className="w-3 h-3" />}
                  </div>
                </div>

                {/* Expiry Warning Badge if set */}
                {(isExpired || isNearExpiry) && (
                  <div
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5 ${
                      isExpired
                        ? 'bg-red-600 text-white'
                        : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {isExpired ? '⚠️ Expired on ' : '⏳ Expiring Soon: '} {p.expiryDate}
                    </span>
                  </div>
                )}

                {/* Price Details */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">{t('purchasePrice')}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      {settings.currency}{p.purchasePrice}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">{t('salePrice')}</span>
                    <span className="font-black text-emerald-700 dark:text-amber-400 text-sm">
                      {settings.currency}{p.salePrice}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                  <button
                    onClick={() => {
                      setAdjustingProduct(p);
                      setAdjustQty('');
                    }}
                    className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold rounded-lg text-[11px]"
                  >
                    {t('adjustStock')}
                  </button>
                  <button
                    onClick={() => openEditModal(p)}
                    className="px-2.5 py-1 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 hover:bg-amber-200 font-semibold rounded-lg text-[11px] flex items-center gap-1"
                    title={t('edit')}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{t('edit')}</span>
                  </button>
                  <button
                    onClick={() => setDeletingProductId(p.id!)}
                    className="p-1.5 bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-200 rounded-lg text-xs"
                    title={t('delete')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 my-auto text-slate-900 dark:text-white animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-base">
                {editingProduct ? t('editProduct') : t('addProduct')}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">{t('productName')} *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Sugar / Chini"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{t('category')}</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">{t('unit')}</label>
                  <select
                    value={formData.unit}
                    onChange={(e) =>
                      setFormData({ ...formData, unit: e.target.value as ProductUnit })
                    }
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{t('purchasePrice')} ({settings.currency})</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value === '' ? '' : Number(e.target.value) })}
                    placeholder="0"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">{t('salePrice')} ({settings.currency})</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value === '' ? '' : Number(e.target.value) })}
                    placeholder="0"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-emerald-700 dark:text-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{t('currentStock')}</label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value === '' ? '' : Number(e.target.value) })}
                    placeholder="0"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">{t('minStock')}</label>
                  <input
                    type="number"
                    value={formData.minStock}
                    onChange={(e) => setFormData({ ...formData, minStock: e.target.value === '' ? '' : Number(e.target.value) })}
                    placeholder="5"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{t('barcode')}</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    placeholder="Optional barcode"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">{t('expiryDate')}</label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 font-semibold rounded-xl text-xs"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-md"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Stock Adjustment Modal */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-4">
            <h3 className="font-bold text-sm">
              {t('adjustStock')}: {adjustingProduct.name}
            </h3>
            <p className="text-xs text-slate-500">
              Current Stock: <strong>{adjustingProduct.stock} {adjustingProduct.unit}</strong>
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAdjustType('add')}
                className={`flex-1 py-2 font-bold rounded-xl text-xs ${
                  adjustType === 'add' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                + Add Stock
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('subtract')}
                className={`flex-1 py-2 font-bold rounded-xl text-xs ${
                  adjustType === 'subtract' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                - Reduce Stock
              </button>
            </div>

            <input
              type="number"
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value === '' ? '' : Number(e.target.value))}
              placeholder="Enter quantity"
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setAdjustingProduct(null)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleSaveStockAdjustment}
                className="px-4 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-xs"
              >
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deletingProductId !== null}
        title={t('deleteProduct')}
        message="Are you sure you want to delete this product? This action cannot be undone."
        onConfirm={handleDeleteProduct}
        onCancel={() => setDeletingProductId(null)}
      />
    </div>
  );
};
