export type Language = 'en' | 'ur' | 'roman';

export type ProductUnit = 'Piece' | 'Packet' | 'Pack' | 'Box' | 'Kg' | 'Gram' | 'Liter' | 'Ml' | 'Dozen' | 'Bottle';

export interface Product {
  id?: number;
  name: string;
  category: string;
  unit: ProductUnit;
  purchasePrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  barcode?: string;
  expiryDate?: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id?: number;
  name: string;
  phone?: string;
  address?: string;
  balance: number; // positive = customer owes store (Credit receivable), negative = advance
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id?: number;
  name: string;
  phone?: string;
  company?: string;
  balance: number; // positive = store owes supplier (Payable)
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  productId: number;
  productName: string;
  unit: ProductUnit;
  purchasePrice: number;
  salePrice: number;
  quantity: number;
  total: number;
}

export type PaymentType = 'cash' | 'credit' | 'partial';

export interface Sale {
  id?: number;
  invoiceNo: string;
  customerId?: number;
  customerName: string;
  totalAmount: number;
  discount: number;
  netAmount: number;
  paidAmount: number;
  balanceAmount: number; // added to customer credit
  paymentType: PaymentType;
  items: SaleItem[];
  date: string; // YYYY-MM-DD HH:mm:ss
  notes?: string;
  createdAt: string;
}

export interface PurchaseItem {
  productId: number;
  productName: string;
  unit: ProductUnit;
  purchasePrice: number;
  quantity: number;
  total: number;
}

export interface Purchase {
  id?: number;
  invoiceNo: string;
  supplierId?: number;
  supplierName: string;
  totalAmount: number;
  discount: number;
  netAmount: number;
  paidAmount: number;
  balanceAmount: number; // added to supplier payable
  items: PurchaseItem[];
  date: string; // YYYY-MM-DD HH:mm:ss
  notes?: string;
  createdAt: string;
}

export interface CustomerTransaction {
  id?: number;
  customerId: number;
  type: 'sale' | 'payment' | 'debit' | 'credit' | 'opening';
  amount: number;
  balanceAfter: number;
  date: string;
  note: string;
  saleId?: number;
}

export interface SupplierTransaction {
  id?: number;
  supplierId: number;
  type: 'purchase' | 'payment' | 'opening' | 'adjustment';
  amount: number;
  balanceAfter: number;
  date: string;
  note: string;
  purchaseId?: number;
}

export interface Expense {
  id?: number;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
}

export interface CashTransaction {
  id?: number;
  type: 'in' | 'out';
  category: string; // 'sale', 'customer_payment', 'supplier_payment', 'expense', 'manual_add', 'manual_withdraw', 'opening'
  amount: number;
  balanceAfter: number;
  date: string;
  description: string;
  refType?: string;
  refId?: number;
}

export interface StockTransaction {
  id?: number;
  productId: number;
  productName: string;
  type: 'purchase' | 'sale' | 'adjustment' | 'return';
  qty: number;
  oldStock: number;
  newStock: number;
  date: string;
  reason?: string;
}

export interface AppSettings {
  storeName: string;
  storePhone: string;
  storeAddress: string;
  currency: string;
  language: Language;
  darkMode: boolean;
  pinEnabled: boolean;
  pinCode: string;
  allowNegativeStock: boolean;
  openingCash: number;
}

export interface DashboardMetrics {
  todaySales: number;
  todayPurchases: number;
  todayExpenses: number;
  todayProfit: number;
  cashInHand: number;
  totalProducts: number;
  lowStockCount: number;
  totalCustomers: number;
  totalSuppliers: number;
  customerReceivables: number;
  supplierPayables: number;
}
