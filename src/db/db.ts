import Dexie, { type Table } from 'dexie';
import type {
  Product,
  Customer,
  Supplier,
  Sale,
  Purchase,
  CustomerTransaction,
  SupplierTransaction,
  Expense,
  CashTransaction,
  StockTransaction,
  AppSettings,
} from '../types';

export class KaryanaDatabase extends Dexie {
  products!: Table<Product, number>;
  customers!: Table<Customer, number>;
  suppliers!: Table<Supplier, number>;
  sales!: Table<Sale, number>;
  purchases!: Table<Purchase, number>;
  customerTransactions!: Table<CustomerTransaction, number>;
  supplierTransactions!: Table<SupplierTransaction, number>;
  expenses!: Table<Expense, number>;
  cashTransactions!: Table<CashTransaction, number>;
  stockTransactions!: Table<StockTransaction, number>;
  settings!: Table<{ key: string; value: any }, string>;

  constructor() {
    super('KaryanaStoreDB');
    this.version(1).stores({
      products: '++id, name, category, barcode, stock, minStock, expiryDate',
      customers: '++id, name, phone, balance',
      suppliers: '++id, name, phone, company, balance',
      sales: '++id, invoiceNo, customerId, customerName, date, paymentType',
      purchases: '++id, invoiceNo, supplierId, supplierName, date',
      customerTransactions: '++id, customerId, type, date',
      supplierTransactions: '++id, supplierId, type, date',
      expenses: '++id, category, date',
      cashTransactions: '++id, type, category, date',
      stockTransactions: '++id, productId, type, date',
      settings: 'key',
    });
  }
}

export const db = new KaryanaDatabase();

// Default App Settings
export const DEFAULT_SETTINGS: AppSettings = {
  storeName: 'Al-Madina Karyana Store',
  storePhone: '0300-1234567',
  storeAddress: 'Main Bazaar, Market Road',
  currency: 'Rs.',
  language: 'en',
  darkMode: false,
  pinEnabled: false,
  pinCode: '1234',
  allowNegativeStock: false,
  openingCash: 10000,
};

// Seed database with realistic initial data if clean
export async function seedInitialDataIfNeeded() {
  const productsCount = await db.products.count();
  const settingsCount = await db.settings.count();

  if (settingsCount === 0) {
    await db.settings.put({ key: 'appSettings', value: DEFAULT_SETTINGS });
  }

  if (productsCount === 0) {
    const now = new Date().toISOString().split('T')[0];
    
    // Seed Products
    const sampleProducts: Product[] = [
      {
        name: 'Sugar (Chini)',
        category: 'Grocery',
        unit: 'Kg',
        purchasePrice: 140,
        salePrice: 160,
        stock: 50,
        minStock: 10,
        barcode: '890123456701',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Kisan Cooking Oil 1L',
        category: 'Oil & Ghee',
        unit: 'Liter',
        purchasePrice: 480,
        salePrice: 520,
        stock: 24,
        minStock: 5,
        barcode: '890123456702',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Super Kernel Basmati Rice',
        category: 'Grains & Pulses',
        unit: 'Kg',
        purchasePrice: 310,
        salePrice: 350,
        stock: 40,
        minStock: 15,
        barcode: '890123456703',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Tapal Danedar Tea 450g',
        category: 'Tea & Coffee',
        unit: 'Packet',
        purchasePrice: 650,
        salePrice: 720,
        stock: 15,
        minStock: 4,
        barcode: '890123456704',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Olper Milk 1L',
        category: 'Dairy',
        unit: 'Pack',
        purchasePrice: 270,
        salePrice: 290,
        stock: 30,
        minStock: 8,
        barcode: '890123456705',
        expiryDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Lux Beauty Soap 140g',
        category: 'Personal Care',
        unit: 'Piece',
        purchasePrice: 110,
        salePrice: 130,
        stock: 3, // Low stock on purpose
        minStock: 10,
        barcode: '890123456706',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Surf Excel 1Kg',
        category: 'Household',
        unit: 'Packet',
        purchasePrice: 580,
        salePrice: 650,
        stock: 12,
        minStock: 5,
        barcode: '890123456707',
        createdAt: now,
        updatedAt: now,
      },
    ];

    await db.products.bulkAdd(sampleProducts);

    // Seed Customers
    const sampleCustomers: Customer[] = [
      {
        name: 'Ali Raza',
        phone: '0301-9876543',
        address: 'House #12, Street 3',
        balance: 4500, // owes 4500 credit
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Usman Ghani',
        phone: '0322-5551234',
        address: 'Bazaar Chowk',
        balance: 1200,
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Bilal Ahmad',
        phone: '0333-4448899',
        address: 'Mohallah Model Town',
        balance: 0,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const customerIds = await db.customers.bulkAdd(sampleCustomers, { allKeys: true });

    // Customer opening balance transaction
    await db.customerTransactions.add({
      customerId: customerIds[0],
      type: 'opening',
      amount: 4500,
      balanceAfter: 4500,
      date: now,
      note: 'Opening Credit Balance',
    });

    await db.customerTransactions.add({
      customerId: customerIds[1],
      type: 'opening',
      amount: 1200,
      balanceAfter: 1200,
      date: now,
      note: 'Opening Credit Balance',
    });

    // Seed Suppliers (including "Salman" supplier account as explicitly highlighted!)
    const sampleSuppliers: Supplier[] = [
      {
        name: 'Salman',
        company: 'Salman Traders Wholesale',
        phone: '0345-7771122',
        balance: 15000, // store owes Salman 15,000 payable
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Tariq Wholesale Agency',
        company: 'Tariq & Sons',
        phone: '0312-8889900',
        balance: 8000,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const supplierIds = await db.suppliers.bulkAdd(sampleSuppliers, { allKeys: true });

    await db.supplierTransactions.add({
      supplierId: supplierIds[0],
      type: 'opening',
      amount: 15000,
      balanceAfter: 15000,
      date: now,
      note: 'Opening Payable Balance',
    });

    // Initial Cash Transaction
    await db.cashTransactions.add({
      type: 'in',
      category: 'opening',
      amount: 10000,
      balanceAfter: 10000,
      date: now,
      description: 'Opening Cash in Hand',
    });

    // Seed an initial sample expense
    const sampleExpense: Expense = {
      category: 'Electricity',
      amount: 1800,
      date: now,
      description: 'Shop Electricity Bill',
      createdAt: now,
    };
    await db.expenses.add(sampleExpense);

    await db.cashTransactions.add({
      type: 'out',
      category: 'expense',
      amount: 1800,
      balanceAfter: 8200,
      date: now,
      description: 'Shop Electricity Bill',
    });
  }
}

// Calculate Current Cash in Hand dynamically from transactions
export async function getCashInHand(): Promise<number> {
  const transactions = await db.cashTransactions.orderBy('id').toArray();
  if (transactions.length === 0) return 0;
  return transactions[transactions.length - 1].balanceAfter;
}

// Get App Settings
export async function getAppSettings(): Promise<AppSettings> {
  const res = await db.settings.get('appSettings');
  return res ? res.value : DEFAULT_SETTINGS;
}

// Save App Settings
export async function saveAppSettings(settings: AppSettings) {
  await db.settings.put({ key: 'appSettings', value: settings });
}
