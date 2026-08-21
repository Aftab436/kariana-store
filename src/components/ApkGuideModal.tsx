import React from 'react';
import { useApp } from '../context/AppContext';
import { Smartphone, CheckCircle, Download, Terminal, X, Code2 } from 'lucide-react';

export const ApkGuideModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useApp();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 my-auto max-h-[90vh] overflow-y-auto text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center font-bold">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t('apkGuideTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate KaryanaStoreManager.apk for Personal Phone Installation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6 text-sm">
          {/* Intro */}
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 text-amber-900 dark:text-amber-200 leading-relaxed">
            <p className="font-semibold text-base mb-1">📱 Ready for Personal Android APK Creation</p>
            <p className="text-xs sm:text-sm">
              This application is built with 100% offline IndexedDB database and zero cloud dependency.
              Follow these simple beginner steps on your computer to build <code className="font-bold bg-amber-200/60 dark:bg-amber-900/60 px-1.5 py-0.5 rounded">KaryanaStoreManager.apk</code> and install it directly on your Android phone!
            </p>
          </div>

          {/* Steps list */}
          <div className="space-y-4">
            {/* Step 1 */}
            <div className="flex gap-4 items-start p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
                1
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 dark:text-white">Download Code & Install Software</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Export project ZIP or clone repository to your computer. Install <strong>Node.js</strong> (v18+) and <strong>Android Studio</strong> on your computer.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-4 items-start p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
                2
              </div>
              <div className="space-y-2 w-full">
                <h3 className="font-bold text-slate-900 dark:text-white">Build Web Assets & Initialize Capacitor</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Open terminal inside the project folder and run:
                </p>
                <div className="bg-slate-950 text-emerald-400 p-3 rounded-xl font-mono text-xs overflow-x-auto border border-slate-800 space-y-1">
                  <p># Install dependencies</p>
                  <p className="text-white">npm install</p>
                  <p className="pt-1"># Install Capacitor CLI & Android package</p>
                  <p className="text-white">npm install @capacitor/core @capacitor/cli @capacitor/android</p>
                  <p className="pt-1"># Build production web bundle</p>
                  <p className="text-white">npm run build</p>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-4 items-start p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
                3
              </div>
              <div className="space-y-2 w-full">
                <h3 className="font-bold text-slate-900 dark:text-white">Add Android Platform & Sync</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Add the native Android wrapper and sync files:
                </p>
                <div className="bg-slate-950 text-emerald-400 p-3 rounded-xl font-mono text-xs overflow-x-auto border border-slate-800 space-y-1">
                  <p>npx cap add android</p>
                  <p>npx cap sync android</p>
                  <p>npx cap open android</p>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex gap-4 items-start p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
                4
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900 dark:text-white">Build & Install APK on Android Phone</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Android Studio will open automatically. In Android Studio top menu: Go to <strong>Build → Build APK(s)</strong>.
                  Once generated, click <em>locate</em> to get <code className="font-bold text-emerald-600">app-debug.apk</code>. Rename it to <code className="font-bold">KaryanaStoreManager.apk</code>, transfer it to your phone via USB or WhatsApp, tap to install, and enjoy 100% offline store management!
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm transition-colors shadow-md shadow-emerald-700/20"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
