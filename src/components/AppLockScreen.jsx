import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, X, Check } from 'lucide-react';

export default function AppLockScreen({ open, expectedPin, shopName = 'JJ Plast Works', onUnlock }) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState('');

  const pinLength = Math.max(4, String(expectedPin || '').length || 4);

  useEffect(() => {
    if (open) {
      setEntered('');
      setError('');
    }
  }, [open]);

  const tryVerify = (candidate) => {
    if (candidate === String(expectedPin || '')) {
      setEntered('');
      setError('');
      onUnlock?.();
      return true;
    }
    setError('Galat PIN! Dobara koshish karein.');
    setTimeout(() => setEntered(''), 250);
    return false;
  };

  const handleDigit = (d) => {
    if (entered.length >= 6) return;
    const next = entered + d;
    setEntered(next);
    setError('');
    if (next.length === String(expectedPin || '').length) {
      setTimeout(() => tryVerify(next), 80);
    }
  };

  const handleBackspace = () => {
    setEntered((prev) => prev.slice(0, -1));
    setError('');
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && entered.length >= 4) {
        e.preventDefault();
        tryVerify(entered);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open || !expectedPin) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[120] bg-[#FFFDF5] flex flex-col items-center justify-center p-5 select-none"
      style={{ position: 'fixed', inset: 0, zIndex: 120 }}
    >
      <div className="w-full max-w-xs bg-white border-2 border-amber-400 rounded-3xl p-6 shadow-2xl space-y-5 text-center">
        <div className="space-y-1.5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-400 border-2 border-amber-500 flex items-center justify-center text-stone-950 shadow-md">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-base font-black text-stone-950 tracking-wide uppercase">{shopName}</h1>
          <p className="text-xs font-semibold text-stone-500">App Unlock karne ke liye {pinLength}-digit PIN dalein</p>
        </div>

        {/* PIN Dots */}
        <div className="flex items-center justify-center gap-3 py-1">
          {Array.from({ length: pinLength }).map((_, idx) => {
            const filled = idx < entered.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all ${
                  filled
                    ? 'bg-amber-500 border-amber-600 scale-110'
                    : 'bg-[#FFFDF5] border-amber-300'
                }`}
              />
            );
          })}
        </div>

        {error ? (
          <p className="text-xs font-bold text-red-600 min-h-[16px]">{error}</p>
        ) : (
          <p className="text-[11px] font-medium text-emerald-700 min-h-[16px] flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Protected by App Lock
          </p>
        )}

        {/* Touch Numpad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleDigit(n)}
              className="h-12 rounded-2xl bg-[#FAF3DC] hover:bg-amber-200 active:bg-amber-400 text-stone-950 text-lg font-black border border-amber-200 shadow-sm"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => { setEntered(''); setError(''); }}
            className="h-12 rounded-2xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-extrabold border border-red-200 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl bg-[#FAF3DC] hover:bg-amber-200 active:bg-amber-400 text-stone-950 text-lg font-black border border-amber-200 shadow-sm"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-12 rounded-2xl bg-amber-100 hover:bg-amber-200 text-stone-800 text-xs font-extrabold border border-amber-300"
          >
            ⌫
          </button>
        </div>

        <button
          type="button"
          onClick={() => tryVerify(entered)}
          disabled={entered.length < 4}
          className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-stone-950 font-black text-xs flex items-center justify-center gap-1.5 shadow"
        >
          <Check className="w-4 h-4" /> Unlock App
        </button>
      </div>
    </div>
  );
}
