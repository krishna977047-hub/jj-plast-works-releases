import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, Lock } from 'lucide-react';

export function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  const styles =
    toast.type === 'error'
      ? 'bg-red-950/95 border-red-500/70 text-red-200'
      : toast.type === 'info'
        ? 'bg-slate-900/95 border-yellow-400/60 text-yellow-200'
        : 'bg-emerald-950/95 border-emerald-500/70 text-emerald-200';
  const Icon = toast.type === 'error' ? AlertTriangle : toast.type === 'info' ? Info : CheckCircle2;

  return (
    <div className="no-print fixed bottom-5 right-5 z-[100] max-w-sm animate-fade-in">
      <div className={`flex items-start gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur ${styles}`}>
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <p className="text-xs font-semibold leading-snug flex-1 whitespace-pre-line">{toast.message}</p>
        <button onClick={onDismiss} className="text-slate-400 hover:text-white shrink-0">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ConfirmModal({ config, onClose }) {
  if (!config) return null;
  return (
    <div className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
      <div className="bg-[#141923] border border-yellow-400/50 rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${config.danger ? 'bg-red-500/20 text-red-400' : 'bg-yellow-400/20 text-yellow-400'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-white">{config.title || 'Confirm Action'}</h3>
            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{config.message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => { config.onCancel?.(); onClose(); }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
          >
            {config.cancelText || 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => { config.onConfirm?.(); onClose(); }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold ${
              config.danger
                ? 'bg-red-500 hover:bg-red-400 text-white'
                : 'bg-yellow-400 hover:bg-yellow-300 text-black'
            }`}
          >
            {config.confirmText || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PinModal({ open, title, subtitle, expectedPin, onSuccess, onClose }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (open) { setPin(''); setErr(''); }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pin === expectedPin) {
      onSuccess();
      onClose();
    } else {
      setErr('Galat PIN! Dobara try karein.');
      setPin('');
    }
  };

  return (
    <div className="no-print fixed inset-0 bg-black/80 backdrop-blur-sm z-[95] flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="bg-[#141923] border border-yellow-400/50 rounded-2xl p-6 w-full max-w-xs space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-yellow-400 flex items-center gap-2"><Lock className="w-4 h-4" /> {title || 'Admin PIN Required'}</h3>
          <button type="button" onClick={onClose}><X className="w-4 h-4 text-slate-400" /></button>
        </div>
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        <input
          autoFocus
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => { setPin(e.target.value); setErr(''); }}
          placeholder="Enter 4-digit Admin PIN"
          className="w-full bg-[#0D1017] border border-slate-700 focus:border-yellow-400 rounded-xl px-4 py-2.5 text-center text-lg tracking-[0.4em] font-mono text-yellow-400 outline-none"
        />
        {err && <p className="text-xs text-red-400 text-center font-semibold">{err}</p>}
        <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs">
          Verify PIN
        </button>
      </form>
    </div>
  );
}
