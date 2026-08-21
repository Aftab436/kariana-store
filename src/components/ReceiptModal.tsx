import React from 'react';
import { useApp } from '../context/AppContext';
import type { Sale } from '../types';
import { Printer, Share2, X, CheckCircle2, Store } from 'lucide-react';

interface ReceiptModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  const { settings, t } = useApp();

  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    let text = `*${settings.storeName || 'Karyana Store'}*\n`;
    text += `Invoice: #${sale.invoiceNo}\nDate: ${sale.date}\n`;
    text += `Customer: ${sale.customerName}\n------------------------\n`;
    sale.items.forEach((item) => {
      text += `${item.productName} x ${item.quantity} = ${settings.currency}${item.total}\n`;
    });
    text += `------------------------\nTotal: ${settings.currency}${sale.netAmount}\n`;
    text += `Paid: ${settings.currency}${sale.paidAmount}\n`;
    text += `Remaining: ${settings.currency}${sale.balanceAmount}\n`;
    text += `${t('thankYou')}`;

    if (navigator.share) {
      navigator.share({ title: `Invoice #${sale.invoiceNo}`, text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      alert('Receipt copied to clipboard!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 my-auto text-slate-900 dark:text-slate-100 animate-in zoom-in-95 duration-200 print:shadow-none print:border-none print:p-0">
        {/* Top Header Controls (Hidden on Print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>Sale Completed!</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thermal Receipt Paper Layout */}
        <div className="bg-amber-50/40 dark:bg-slate-950/40 border border-amber-200/60 dark:border-slate-800 rounded-2xl p-5 my-4 font-mono text-xs shadow-inner">
          {/* Store Header */}
          <div className="text-center pb-3 border-b border-dashed border-slate-300 dark:border-slate-700">
            <div className="flex items-center justify-center gap-1.5 font-sans font-extrabold text-base text-slate-900 dark:text-white">
              <Store className="w-4 h-4 text-emerald-600" />
              <span>{settings.storeName || 'Karyana Store Manager'}</span>
            </div>
            {settings.storeAddress && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{settings.storeAddress}</p>
            )}
            {settings.storePhone && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Tel: {settings.storePhone}</p>
            )}
          </div>

          {/* Invoice Info */}
          <div className="py-2.5 border-b border-dashed border-slate-300 dark:border-slate-700 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">{t('invoiceNo')}:</span>
              <span className="font-bold">#{sale.invoiceNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t('date')}:</span>
              <span>{sale.date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t('selectCustomer')}:</span>
              <span className="font-bold">{sale.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t('paymentType')}:</span>
              <span className="uppercase font-semibold text-emerald-700 dark:text-amber-400">
                {sale.paymentType}
              </span>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="py-2.5 border-b border-dashed border-slate-300 dark:border-slate-700">
            <div className="grid grid-cols-12 font-bold border-b border-slate-300 dark:border-slate-700 pb-1 mb-1 text-[11px]">
              <span className="col-span-6">{t('productName')}</span>
              <span className="col-span-2 text-center">{t('qty')}</span>
              <span className="col-span-4 text-right">{t('subtotal')}</span>
            </div>
            {sale.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 py-0.5 text-[11px] leading-tight">
                <span className="col-span-6 truncate">{item.productName}</span>
                <span className="col-span-2 text-center">{item.quantity}</span>
                <span className="col-span-4 text-right">
                  {settings.currency}{item.total}
                </span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="py-2.5 border-b border-dashed border-slate-300 dark:border-slate-700 space-y-1 text-[12px]">
            <div className="flex justify-between text-slate-500">
              <span>{t('subtotal')}:</span>
              <span>
                {settings.currency}{sale.totalAmount}
              </span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-red-600 dark:text-red-400">
                <span>{t('discount')}:</span>
                <span>
                  -{settings.currency}{sale.discount}
                </span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm text-slate-900 dark:text-white pt-1">
              <span>{t('netTotal')}:</span>
              <span>
                {settings.currency}{sale.netAmount}
              </span>
            </div>
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold pt-1">
              <span>{t('paidAmount')}:</span>
              <span>
                {settings.currency}{sale.paidAmount}
              </span>
            </div>
            {sale.balanceAmount > 0 && (
              <div className="flex justify-between text-amber-700 dark:text-amber-400 font-semibold">
                <span>{t('remaining')} (Udhar):</span>
                <span>
                  {settings.currency}{sale.balanceAmount}
                </span>
              </div>
            )}
          </div>

          {/* Footer Thank You */}
          <div className="pt-3 text-center text-[11px] text-slate-500 dark:text-slate-400 font-sans italic">
            <p>{t('thankYou')}</p>
          </div>
        </div>

        {/* Action Buttons (Hidden on Print) */}
        <div className="grid grid-cols-2 gap-3 pt-2 print:hidden">
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm transition-colors shadow-md shadow-emerald-700/20"
          >
            <Printer className="w-4 h-4" />
            <span>{t('printReceipt')}</span>
          </button>
          <button
            onClick={handleShare}
            className="flex items-center justify-center gap-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl text-sm transition-colors shadow-md shadow-amber-500/20"
          >
            <Share2 className="w-4 h-4" />
            <span>{t('shareReceipt')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
