import React, { useState, useMemo } from 'react';

const formatINR = (num) => Number(num || 0).toLocaleString('en-IN');

const getTodayDate = () =>
  new Date().toLocaleDateString('en-GB').replace(/\//g, '-');

async function copyTextSafely(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, 99999);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function QuickWhatsAppCopyModal({ open, onClose }) {
  const [mode, setMode] = useState('saman'); // 'saman' | 'jama'
  const [partyName, setPartyName] = useState('');
  const [oldBalance, setOldBalance] = useState('');
  const [todayPaid, setTodayPaid] = useState('');
  const [items, setItems] = useState([
    { name: '', qty: '1', unit: 'pcs', rate: '' },
  ]);
  const [copied, setCopied] = useState(false);

  const validItems = useMemo(
    () => items.filter((it) => it.name.trim() !== '' || Number(it.rate) > 0),
    [items]
  );

  const todayTotal = useMemo(
    () =>
      validItems.reduce(
        (sum, it) => sum + Number(it.qty || 0) * Number(it.rate || 0),
        0
      ),
    [validItems]
  );

  const finalBalance = useMemo(() => {
    const oldBal = Number(oldBalance || 0);
    const paid = Number(todayPaid || 0);
    return mode === 'saman' ? oldBal + todayTotal - paid : oldBal - paid;
  }, [mode, oldBalance, todayTotal, todayPaid]);

  const readyMessage = useMemo(() => {
    const name = partyName.trim() || 'Customer';
    const date = getTodayDate();

    if (mode === 'jama') {
      return [
        '*✅ PAYMENT RECEIVED — JJ PLAST WORKS*',
        `Namaste *${name}* ji,`,
        `Aapka *₹${formatINR(todayPaid)}* ka payment aaj ${date} ko jama ho gaya hai.`,
        '',
        `• Purana Balance: ₹${formatINR(oldBalance)}`,
        `• Aaj Jama: *₹${formatINR(todayPaid)}*`,
        `• *Ab Baki Balance: ₹${formatINR(finalBalance)}*`,
        '',
        'Dhanyawad! 🙏',
      ].join('\n');
    }

    const itemLines =
      validItems.length > 0
        ? '\n*Items:*\n' +
          validItems
            .map((it, idx) => {
              const itemName = it.name.trim() || 'Item';
              const qty = Number(it.qty || 0);
              const unit = (it.unit || 'pcs').trim() || 'pcs';
              const amt = qty * Number(it.rate || 0);
              return `${idx + 1}. ${itemName} (${qty} ${unit}) — ₹${formatINR(amt)}`;
            })
            .join('\n') +
          '\n'
        : '';

    return [
      '*🧾 ORDER SUMMARY — JJ PLAST WORKS*',
      `Namaste *${name}* ji,`,
      `Date: ${date}`,
      itemLines,
      `• Aaj ka Total: *₹${formatINR(todayTotal)}*`,
      `• Purana Baki: ₹${formatINR(oldBalance)}`,
      `• Aaj Jama: ₹${formatINR(todayPaid)}`,
      `• *Final Baki Balance: ₹${formatINR(finalBalance)}*`,
      '',
      'Please details check kar lein. Dhanyawad! 🙏',
    ].join('\n');
  }, [mode, partyName, validItems, todayTotal, oldBalance, todayPaid, finalBalance]);

  if (!open) return null;

  const updateItem = (idx, field, value) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it))
    );
  };

  const addItemRow = () => {
    setItems((prev) => [...prev, { name: '', qty: '1', unit: 'pcs', rate: '' }]);
  };

  const removeItemRow = (idx) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const resetForm = () => {
    setPartyName('');
    setOldBalance('');
    setTodayPaid('');
    setItems([{ name: '', qty: '1', unit: 'pcs', rate: '' }]);
    setCopied(false);
  };

  const handleCopy = async () => {
    const ok = await copyTextSafely(readyMessage);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } else {
      alert('Auto-copy fail hua, upar preview box se manually copy kar lein.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"
      style={{ position: 'fixed', inset: 0, zIndex: 9999 }}
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-amber-50 border-2 border-amber-400 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-amber-300 pb-2">
          <h2 className="text-base font-bold text-amber-950">
            📋 WhatsApp Reminder Copy
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg bg-amber-200 text-amber-950 font-bold text-sm"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('saman')}
            className={`py-2 rounded-xl text-sm font-bold border ${
              mode === 'saman'
                ? 'bg-amber-400 border-amber-600 text-black'
                : 'bg-white border-amber-200 text-gray-700'
            }`}
          >
            🧾 Saman Entry
          </button>
          <button
            type="button"
            onClick={() => setMode('jama')}
            className={`py-2 rounded-xl text-sm font-bold border ${
              mode === 'jama'
                ? 'bg-amber-400 border-amber-600 text-black'
                : 'bg-white border-amber-200 text-gray-700'
            }`}
          >
            ✅ Payment Jama
          </button>
        </div>

        <input
          type="text"
          value={partyName}
          onChange={(e) => setPartyName(e.target.value)}
          placeholder="Party ka naam (jaise Sharma Traders)"
          className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-sm text-gray-900"
        />

        {mode === 'saman' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900">Saman List</span>
              <button
                type="button"
                onClick={addItemRow}
                className="px-2.5 py-1 rounded-lg bg-amber-300 text-black text-xs font-bold"
              >
                + Item Jodein
              </button>
            </div>

            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="text"
                  value={it.name}
                  onChange={(e) => updateItem(idx, 'name', e.target.value)}
                  placeholder="Item (PVC Holder)"
                  className="col-span-5 px-2 py-1.5 rounded-lg border border-amber-300 bg-white text-xs text-gray-900"
                />
                <input
                  type="number"
                  value={it.qty}
                  onChange={(e) => updateItem(idx, 'qty', e.target.value)}
                  placeholder="Qty"
                  className="col-span-2 px-2 py-1.5 rounded-lg border border-amber-300 bg-white text-xs text-gray-900"
                />
                <input
                  type="number"
                  value={it.rate}
                  onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                  placeholder="Rate ₹"
                  className="col-span-3 px-2 py-1.5 rounded-lg border border-amber-300 bg-white text-xs text-gray-900"
                />
                <button
                  type="button"
                  onClick={() => removeItemRow(idx)}
                  className="col-span-2 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold"
                >
                  Hatao
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={oldBalance}
            onChange={(e) => setOldBalance(e.target.value)}
            placeholder="Purana Baki (₹)"
            className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-sm text-gray-900"
          />
          <input
            type="number"
            value={todayPaid}
            onChange={(e) => setTodayPaid(e.target.value)}
            placeholder="Aaj Jama (₹)"
            className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-sm text-gray-900"
          />
        </div>

        <div className="rounded-xl bg-white border border-amber-300 p-3">
          <div className="text-[11px] font-bold text-amber-800 mb-1">
            WhatsApp Message Preview:
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs text-gray-800 leading-relaxed select-all">
            {readyMessage}
          </pre>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-black font-bold text-sm shadow"
          >
            {copied ? '✅ Copied! Ab WhatsApp me Paste karein' : '📋 Copy WhatsApp Message'}
          </button>
          <button
            type="button"
            onClick={resetForm}
            className="px-3 py-2.5 rounded-xl bg-white border border-amber-300 text-amber-900 font-semibold text-sm"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
