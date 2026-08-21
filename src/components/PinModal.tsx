import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Lock, KeyRound, AlertCircle } from 'lucide-react';

export const PinModal: React.FC = () => {
  const { unlockApp, settings, t } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      setError(false);
      if (newPin.length === 4) {
        setTimeout(() => {
          const ok = unlockApp(newPin);
          if (!ok) {
            setError(true);
            setPin('');
          }
        }, 100);
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 text-center animate-in zoom-in-95 duration-200">
        <div className="w-16 h-16 bg-emerald-100 dark:bg-slate-800 text-emerald-700 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
          <Lock className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {settings.storeName || t('appName')}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t('pinLock')} - {t('enterPIN')}
        </p>

        {/* PIN indicator dots */}
        <div className="flex justify-center items-center gap-3 my-6">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                pin.length > idx
                  ? 'bg-emerald-600 dark:bg-amber-400 border-emerald-600 dark:border-amber-400 scale-110'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800'
              }`}
            ></div>
          ))}
        </div>

        {error && (
          <div className="flex items-center justify-center gap-1.5 text-red-600 dark:text-red-400 text-xs font-semibold mb-4 animate-shake">
            <AlertCircle className="w-4 h-4" />
            <span>{t('error')} - Incorrect PIN</span>
          </div>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 my-2 max-w-[240px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              onClick={() => handleKeyPress(num)}
              className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-xl active:scale-95 transition-all"
            >
              {num}
            </button>
          ))}
          <button
            onClick={() => setPin('')}
            className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 font-semibold text-xs active:scale-95 transition-all"
          >
            Clear
          </button>
          <button
            onClick={() => handleKeyPress('0')}
            className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-xl active:scale-95 transition-all"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 font-semibold text-xs active:scale-95 transition-all"
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
};
