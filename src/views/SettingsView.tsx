import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { ApkGuideModal } from '../components/ApkGuideModal';
import {
  Settings,
  Store,
  Languages,
  Moon,
  Lock,
  Download,
  Upload,
  FileSpreadsheet,
  Trash2,
  Smartphone,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    setLanguage,
    t,
    exportDatabaseJson,
    restoreDatabaseJson,
    exportTableCsv,
    resetDatabase,
  } = useApp();

  const [formState, setFormState] = useState({
    storeName: settings.storeName,
    storePhone: settings.storePhone,
    storeAddress: settings.storeAddress,
    currency: settings.currency,
    pinEnabled: settings.pinEnabled,
    pinCode: settings.pinCode,
    allowNegativeStock: settings.allowNegativeStock,
  });

  const [isSavedNotice, setIsSavedNotice] = useState(false);

  // Modals
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [isApkGuideOpen, setIsApkGuideOpen] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(formState);
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (content) {
        if (confirm('Restoring backup will replace current data. Continue?')) {
          const ok = await restoreDatabaseJson(content);
          if (ok) alert('Backup restored successfully!');
          else alert('Failed to restore backup file.');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmReset = async () => {
    await resetDatabase();
    setIsClearModalOpen(false);
    alert('All data has been reset to defaults.');
  };

  return (
    <div className="space-y-6 pb-20 pt-2 animate-in fade-in duration-200">
      <ApkGuideModal isOpen={isApkGuideOpen} onClose={() => setIsApkGuideOpen(false)} />

      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-slate-700 text-amber-400 flex items-center justify-center font-bold">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('settingsTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure store details, language, security & backups
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsApkGuideOpen(true)}
          className="py-2 px-3 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
        >
          <Smartphone className="w-4 h-4" />
          <span>APK Guide</span>
        </button>
      </div>

      {isSavedNotice && (
        <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>Settings saved successfully!</span>
        </div>
      )}

      {/* Store Information Form */}
      <form onSubmit={handleSaveSettings} className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4 text-xs">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
          <Store className="w-4 h-4 text-emerald-600" />
          <span>{t('storeInfo')}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">{t('storeName')}</label>
            <input
              type="text"
              value={formState.storeName}
              onChange={(e) => setFormState({ ...formState, storeName: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">{t('storePhone')}</label>
            <input
              type="text"
              value={formState.storePhone}
              onChange={(e) => setFormState({ ...formState, storePhone: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">{t('storeAddress')}</label>
            <input
              type="text"
              value={formState.storeAddress}
              onChange={(e) => setFormState({ ...formState, storeAddress: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">{t('currency')}</label>
            <input
              type="text"
              value={formState.currency}
              onChange={(e) => setFormState({ ...formState, currency: e.target.value })}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
            />
          </div>
        </div>

        {/* Language Selection */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60">
          <label className="block font-bold mb-2 flex items-center gap-1.5">
            <Languages className="w-4 h-4 text-emerald-600" />
            <span>{t('language')}</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['en', 'ur', 'roman'] as Language[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition-all ${
                  settings.language === lang
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {lang === 'en' ? '🇬🇧 English' : lang === 'ur' ? '🇵🇰 اردو' : '📝 Roman Urdu'}
              </button>
            ))}
          </div>
        </div>

        {/* PIN Security Lock */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold">
              <Lock className="w-4 h-4 text-emerald-600" />
              <span>{t('pinLock')}</span>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formState.pinEnabled}
                onChange={(e) => setFormState({ ...formState, pinEnabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {formState.pinEnabled && (
            <div className="max-w-xs">
              <label className="block font-semibold mb-1">{t('pinCode')} (4 Digits)</label>
              <input
                type="password"
                maxLength={4}
                value={formState.pinCode}
                onChange={(e) => setFormState({ ...formState, pinCode: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold tracking-widest text-center text-lg"
              />
            </div>
          )}
        </div>

        {/* Negative Stock Option */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
          <div>
            <span className="font-bold block">{t('allowNegativeStock')}</span>
            <span className="text-[11px] text-slate-400">Allow completing sale even if stock is 0</span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={formState.allowNegativeStock}
              onChange={(e) => setFormState({ ...formState, allowNegativeStock: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-end">
          <button
            type="submit"
            className="py-2.5 px-6 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-700/20"
          >
            {t('save')}
          </button>
        </div>
      </form>

      {/* Backup, Restore & CSV Export Card */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4 text-xs">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
          <Download className="w-4 h-4 text-emerald-600" />
          <span>{t('backupData')}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={exportDatabaseJson}
            className="p-3.5 bg-emerald-50 dark:bg-slate-900 hover:bg-emerald-100 border border-emerald-200 dark:border-slate-700 rounded-2xl text-left rtl:text-right space-y-1 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300 text-sm">
              <Download className="w-4 h-4" />
              <span>{t('backupData')}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Export full database JSON backup to phone memory.
            </p>
          </button>

          <label className="p-3.5 bg-blue-50 dark:bg-slate-900 hover:bg-blue-100 border border-blue-200 dark:border-slate-700 rounded-2xl text-left rtl:text-right space-y-1 cursor-pointer transition-colors block">
            <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-300 text-sm">
              <Upload className="w-4 h-4" />
              <span>{t('restoreData')}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Select backup file from phone to restore database.
            </p>
            <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>

        {/* CSV Export Quick Buttons */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-2">
          <span className="font-bold text-slate-700 dark:text-slate-300 block">Export Tables to CSV</span>
          <div className="flex flex-wrap gap-2">
            {['products', 'sales', 'purchases', 'customers', 'suppliers', 'expenses'].map((table) => (
              <button
                key={table}
                onClick={() => exportTableCsv(table)}
                className="py-1.5 px-3 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-lg font-semibold uppercase text-[10px] flex items-center gap-1"
              >
                <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                <span>{table}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Clear Data Reset Card */}
      <div className="bg-rose-50/50 dark:bg-rose-950/20 p-5 rounded-2xl border border-rose-200 dark:border-rose-900/40 space-y-3 text-xs">
        <h3 className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-2">
          <Trash2 className="w-4 h-4" />
          <span>{t('clearAllData')}</span>
        </h3>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{t('clearWarning')}</p>

        <button
          onClick={() => setIsClearModalOpen(true)}
          className="py-2 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs shadow-sm"
        >
          {t('clearAllData')}
        </button>
      </div>

      {/* Confirmation for Clear Data */}
      <ConfirmationModal
        isOpen={isClearModalOpen}
        title={t('clearAllData')}
        message={t('clearWarning')}
        confirmLabel="Reset Everything"
        onConfirm={handleConfirmReset}
        onCancel={() => setIsClearModalOpen(false)}
      />
    </div>
  );
};
