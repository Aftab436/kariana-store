import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Store, Languages, Moon, Sun, Lock, ShieldCheck } from 'lucide-react';
import type { Language } from '../types';

export const Navbar: React.FC<{ activeTab?: string; setActiveTab?: (tab: string) => void }> = ({
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
}) => {
  const { activeView, setActiveView, settings, setLanguage, updateSettings, t, isRtl, lockApp } = useApp();
  const activeTab = propActiveTab || activeView;
  const setActiveTab = propSetActiveTab || setActiveView;
  const [showLangMenu, setShowLangMenu] = useState(false);

  const handleLangSelect = async (lang: Language) => {
    await setLanguage(lang);
    setShowLangMenu(false);
  };

  const toggleDarkMode = () => {
    updateSettings({ darkMode: !settings.darkMode });
  };

  return (
    <header className="sticky top-0 z-30 bg-emerald-800 dark:bg-slate-900 text-white shadow-md transition-colors border-b border-emerald-700 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Left / Store Title */}
        <div
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-3 cursor-pointer select-none group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center font-extrabold text-xl shadow-inner group-hover:scale-105 transition-transform">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight leading-tight line-clamp-1">
              {settings.storeName || t('appName')}
            </h1>
            <p className="text-xs text-emerald-200 dark:text-slate-400 leading-none">
              {t('subtitle')}
            </p>
          </div>
        </div>

        {/* Right Controls: Language Selector, Dark Mode, PIN Lock */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher */}
          <div className="relative">
            <button
              id="lang-menu-btn"
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700/80 hover:bg-emerald-700 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-xs sm:text-sm font-medium transition-colors border border-emerald-600/50 dark:border-slate-700"
              title={t('language')}
            >
              <Languages className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">
                {settings.language === 'ur' ? 'اردو' : settings.language === 'roman' ? 'Roman Urdu' : 'English'}
              </span>
              <span className="sm:hidden uppercase font-bold text-xs">{settings.language}</span>
            </button>

            {showLangMenu && (
              <div
                className={`absolute top-full mt-2 ${
                  isRtl ? 'left-0' : 'right-0'
                } w-40 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 text-sm overflow-hidden animate-in fade-in duration-150`}
              >
                <button
                  onClick={() => handleLangSelect('en')}
                  className={`w-full text-left rtl:text-right px-4 py-2 hover:bg-amber-50 dark:hover:bg-slate-700/50 font-medium ${
                    settings.language === 'en' ? 'text-emerald-700 dark:text-amber-400 font-bold bg-amber-50/60 dark:bg-slate-700' : ''
                  }`}
                >
                  🇬🇧 English
                </button>
                <button
                  onClick={() => handleLangSelect('ur')}
                  className={`w-full text-left rtl:text-right px-4 py-2 hover:bg-amber-50 dark:hover:bg-slate-700/50 font-medium font-urdu ${
                    settings.language === 'ur' ? 'text-emerald-700 dark:text-amber-400 font-bold bg-amber-50/60 dark:bg-slate-700' : ''
                  }`}
                >
                  🇵🇰 اردو (Urdu)
                </button>
                <button
                  onClick={() => handleLangSelect('roman')}
                  className={`w-full text-left rtl:text-right px-4 py-2 hover:bg-amber-50 dark:hover:bg-slate-700/50 font-medium ${
                    settings.language === 'roman' ? 'text-emerald-700 dark:text-amber-400 font-bold bg-amber-50/60 dark:bg-slate-700' : ''
                  }`}
                >
                  📝 Roman Urdu
                </button>
              </div>
            )}
          </div>

          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 bg-emerald-700/80 hover:bg-emerald-700 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors border border-emerald-600/50 dark:border-slate-700 text-amber-300"
            title={t('darkMode')}
          >
            {settings.darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-emerald-100" />}
          </button>

          {/* PIN Lock button if PIN enabled */}
          {settings.pinEnabled && (
            <button
              onClick={lockApp}
              className="p-2 bg-emerald-900/60 hover:bg-emerald-900 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-300 rounded-lg transition-colors border border-emerald-700"
              title="Lock App"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
