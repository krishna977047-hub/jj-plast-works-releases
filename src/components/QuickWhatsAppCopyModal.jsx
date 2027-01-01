import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Check, MessageCircle, Plus, Trash2, X, User, Sparkles } from 'lucide-react';
import { copyTextSafely, openWhatsApp } from '../utils/format';
import { buildAutocompleteCatalog, searchAutocompleteCatalog } from '../utils/itemPresets';

const formatNum = (num) => Number(num || 0).toLocaleString('en-IN');

const getTodayDate = () =>
  new Date().toLocaleDateString('en-GB').replace(/\//g, '-');

function getCustomerDue(cust) {
  if (!cust) return 0;
  const udhaar = (cust.ledger || []).reduce((s, l) => s + Number(l.udhaar || 0), 0);
  const jama = (cust.ledger || []).reduce((s, l) => s + Number(l.jama || 0), 0);
  return Math.max(0, udhaar - jama);
}

export default function QuickWhatsAppCopyModal({
  open,
  onClose,
  customers = [],
  items = [],
  partyRates = {},
  shopProfile = {},
  initialData = null,
  onNotify,
}) {
  const [mode, setMode] = useState('saman'); // 'saman' | 'jama' | 'reminder'
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [oldBalance, setOldBalance] = useState('');
  const [todayPaid, setTodayPaid] = useState('');
  const [rowItems, setRowItems] = useState([{ name: '', qty: '1', unit: 'pcs', rate: '' }]);
  const [activeSuggestRow, setActiveSuggestRow] = useState(null);
  const [copied, setCopied] = useState(false);

  const shopName = (shopProfile?.name || 'JJ PLAST WORKS').toUpperCase();
  const shopUpi = shopProfile?.upiId || '';
  const shopPhone = shopProfile?.whatsapp || shopProfile?.phone || '';

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    setActiveSuggestRow(null);
    if (initialData) {
      setMode(initialData.mode || 'saman');
      const matched = initialData.customerId
        ? customers.find((c) => c.id === initialData.customerId)
        : customers.find((c) => c.name?.trim().toLowerCase() === String(initialData.partyName || '').trim().toLowerCase());
      setSelectedPartyId(matched?.id || '');
      setPartyName(initialData.partyName || matched?.name || '');
      setPartyPhone(initialData.partyPhone || matched?.whatsapp || matched?.phone || '');
      const liveDue = matched ? getCustomerDue(matched) : 0;
      setOldBalance(
        initialData.oldBalance !== undefined && initialData.oldBalance !== null
          ? String(initialData.oldBalance)
          : String(liveDue)
      );
      setTodayPaid(
        initialData.todayPaid !== undefined && initialData.todayPaid !== null
          ? String(initialData.todayPaid)
          : ''
      );
      if (Array.isArray(initialData.items) && initialData.items.length > 0) {
        setRowItems(
          initialData.items.map((it) => ({
            name: it.name || '',
            qty: String(it.qty || 1),
            unit: it.unit || 'pcs',
            rate: String(it.rate ?? ''),
          }))
        );
      } else {
        setRowItems([{ name: '', qty: '1', unit: 'pcs', rate: '' }]);
      }
    }
  }, [open, initialData, customers]);

  const catalog = useMemo(
    () => buildAutocompleteCatalog(items, partyRates, selectedPartyId, 'Wholesale'),
    [items, partyRates, selectedPartyId]
  );

  const validItems = useMemo(
    () => rowItems.filter((it) => it.name.trim() !== '' || Number(it.rate) > 0),
    [rowItems]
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
    if (mode === 'saman') return oldBal + todayTotal - paid;
    if (mode === 'jama') return Math.max(0, oldBal - paid);
    return oldBal;
  }, [mode, oldBalance, todayTotal, todayPaid]);

  const readyMessage = useMemo(() => {
    const name = partyName.trim() || 'Customer';
    const date = getTodayDate();

    if (mode === 'reminder') {
      const due = Number(oldBalance || 0);
      return [
        `*🔔 PAYMENT REMINDER — ${shopName}*`,
        `Namaste *${name}* ji,`,
        `Date: ${date}`,
        '',
        `Aapka *₹${formatNum(due)}* baki balance pending hai. Kripya suvidha anusar payment kar dein.`,
        shopUpi ? `• UPI ID: *${shopUpi}*` : '',
        shopPhone ? `• Contact: ${shopPhone}` : '',
        '',
        'Dhanyawad! 🙏',
      ]
        .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
        .join('\n');
    }

    if (mode === 'jama') {
      return [
        `*✅ PAYMENT RECEIVED — ${shopName}*`,
        `Namaste *${name}* ji,`,
        `Aapka *₹${formatNum(todayPaid)}* ka payment aaj ${date} ko jama ho gaya hai.`,
        '',
        `• Purana Balance: ₹${formatNum(oldBalance)}`,
        `• Aaj Jama: *₹${formatNum(todayPaid)}*`,
        `• *Ab Baki Balance: ₹${formatNum(finalBalance)}*`,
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
              return `${idx + 1}. ${itemName} (${qty} ${unit}) — ₹${formatNum(amt)}`;
            })
            .join('\n') +
          '\n'
        : '';

    return [
      `*🧾 ORDER SUMMARY — ${shopName}*`,
      `Namaste *${name}* ji,`,
      `Date: ${date}`,
      itemLines,
      `• Aaj ka Total: *₹${formatNum(todayTotal)}*`,
      `• Purana Baki: ₹${formatNum(oldBalance)}`,
      `• Aaj Jama: ₹${formatNum(todayPaid)}`,
      `• *Final Baki Balance: ₹${formatNum(finalBalance)}*`,
      '',
      'Please details check kar lein. Dhanyawad! 🙏',
    ].join('\n');
  }, [mode, partyName, validItems, todayTotal, oldBalance, todayPaid, finalBalance, shopName, shopUpi, shopPhone]);

  if (!open) return null;

  const handleSelectSavedParty = (cid) => {
    setSelectedPartyId(cid);
    if (!cid) return;
    const cust = customers.find((c) => c.id === cid);
    if (cust) {
      setPartyName(cust.name || '');
      setPartyPhone(cust.whatsapp || cust.phone || '');
      setOldBalance(String(getCustomerDue(cust)));
    }
  };

  const updateItem = (idx, field, value) => {
    setRowItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it)));
  };

  const applySuggestion = (idx, suggestion) => {
    setRowItems((prev) =>
      prev.map((it, i) =>
        i === idx
          ? { ...it, name: suggestion.name, unit: suggestion.unit || 'pcs', rate: String(suggestion.rate || '') }
          : it
      )
    );
    setActiveSuggestRow(null);
  };

  const addItemRow = () => {
    setRowItems((prev) => [...prev, { name: '', qty: '1', unit: 'pcs', rate: '' }]);
  };

  const removeItemRow = (idx) => {
    setRowItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const resetForm = () => {
    setSelectedPartyId('');
    setPartyName('');
    setPartyPhone('');
    setOldBalance('');
    setTodayPaid('');
    setRowItems([{ name: '', qty: '1', unit: 'pcs', rate: '' }]);
    setCopied(false);
    setActiveSuggestRow(null);
  };

  const handleCopy = async () => {
    const ok = await copyTextSafely(readyMessage);
    if (ok) {
      setCopied(true);
      onNotify?.('WhatsApp message copy ho gaya! Ab WhatsApp me paste karein.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } else {
      onNotify?.('Auto-copy fail hua, preview box se manually copy kar lein.', 'error');
    }
  };

  const handleOpenWhatsAppDirect = async () => {
    await copyTextSafely(readyMessage);
    if (!partyPhone) {
      onNotify?.('Message copy ho gaya! Party ka phone number save nahi hai, WhatsApp kholkar paste karein.', 'info');
      return;
    }
    const res = openWhatsApp(partyPhone, readyMessage);
    onNotify?.(res.message, res.ok ? 'info' : 'error');
  };

  return (
    <div
      className="no-print fixed inset-0 z-[90] flex items-center justify-center bg-stone-950/60 backdrop-blur-[1px] p-2.5 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-[#FFFDF5] border-2 border-amber-400 shadow-2xl p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-black text-stone-950 leading-tight">
                WhatsApp Reminder Copy
              </h2>
              <p className="text-[10px] text-amber-800 font-semibold">
                Khata Connected • Bina Bill No. • 1-Click Copy
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-stone-800"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#FAF3DC] p-1 rounded-xl border border-amber-200">
          {[
            { id: 'saman', label: '🧾 Saman' },
            { id: 'jama', label: '✅ Jama' },
            { id: 'reminder', label: '🔔 Udhar' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`py-2 rounded-lg text-xs font-extrabold transition ${
                mode === m.id
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Khata Party Auto-Connect Picker */}
        <div className="space-y-2 bg-white border border-amber-200 rounded-xl p-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-extrabold text-amber-900 flex items-center gap-1">
              <User className="w-3.5 h-3.5" /> Khata se Party Chunein (Auto Balance)
            </label>
            {selectedPartyId && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                Live Khata Synced
              </span>
            )}
          </div>
          <select
            value={selectedPartyId}
            onChange={(e) => handleSelectSavedParty(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-[#FFFDF5] text-xs font-bold text-stone-900 outline-none"
          >
            <option value="">-- Manual Party / Walk-in --</option>
            {customers.map((c) => {
              const due = getCustomerDue(c);
              return (
                <option key={c.id} value={c.id}>
                  {c.name} {due > 0 ? `(Baki: ₹${formatNum(due)})` : '(Clear)'}
                </option>
              );
            })}
          </select>
          <input
            type="text"
            value={partyName}
            onChange={(e) => setPartyName(e.target.value)}
            placeholder="Party ka naam (jaise Sharma Traders)"
            className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-semibold text-stone-900 outline-none focus:border-amber-500"
          />
        </div>

        {/* Items with Live Rate Autocomplete (Saman Mode) */}
        {mode === 'saman' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-amber-900">
                Saman List (2 letter likhte hi Rate Auto-fill)
              </span>
              <button
                type="button"
                onClick={addItemRow}
                className="px-2.5 py-1.5 rounded-lg bg-amber-300 hover:bg-amber-400 text-stone-950 text-xs font-extrabold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Item
              </button>
            </div>

            {rowItems.map((it, idx) => {
              const suggestions =
                activeSuggestRow === idx ? searchAutocompleteCatalog(catalog, it.name, 6) : [];
              return (
                <div key={idx} className="relative space-y-1">
                  <div className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      value={it.name}
                      onFocus={() => setActiveSuggestRow(idx)}
                      onBlur={() => setTimeout(() => setActiveSuggestRow((cur) => (cur === idx ? null : cur)), 180)}
                      onChange={(e) => {
                        updateItem(idx, 'name', e.target.value);
                        setActiveSuggestRow(idx);
                      }}
                      placeholder="Item (PVC Holder, Lanyard...)"
                      className="col-span-5 px-2.5 py-2 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-stone-900 outline-none"
                    />
                    <input
                      type="number"
                      value={it.qty}
                      onChange={(e) => updateItem(idx, 'qty', e.target.value)}
                      placeholder="Qty"
                      className="col-span-2 px-2 py-2 rounded-lg border border-amber-300 bg-white text-xs text-center font-bold text-stone-900 outline-none"
                    />
                    <input
                      type="number"
                      value={it.rate}
                      onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                      placeholder="Rate ₹"
                      className="col-span-3 px-2 py-2 rounded-lg border border-amber-300 bg-white text-xs font-extrabold text-amber-900 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="col-span-2 py-2 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {suggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-10 z-30 bg-white border-2 border-amber-400 rounded-xl shadow-xl overflow-hidden max-h-44 overflow-y-auto">
                      {suggestions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            applySuggestion(idx, s);
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-amber-50 flex items-center justify-between border-b border-amber-100 last:border-b-0"
                        >
                          <span className="font-bold text-stone-900 truncate pr-2">{s.name}</span>
                          <span className="shrink-0 font-mono font-extrabold text-amber-800">
                            ₹{s.rate}/{s.unit} {s.isPartyRate ? '★' : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Balances */}
        <div className={`grid ${mode === 'reminder' ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
          <div>
            <label className="text-[10px] font-bold text-stone-600 ml-1">Purana Baki (₹)</label>
            <input
              type="number"
              value={oldBalance}
              onChange={(e) => setOldBalance(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-sm font-bold text-stone-900 mt-0.5"
            />
          </div>
          {mode !== 'reminder' && (
            <div>
              <label className="text-[10px] font-bold text-stone-600 ml-1">Aaj Jama (₹)</label>
              <input
                type="number"
                value={todayPaid}
                onChange={(e) => setTodayPaid(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-sm font-bold text-emerald-700 mt-0.5"
              />
            </div>
          )}
        </div>

        {/* Live WhatsApp Message Preview */}
        <div className="rounded-xl bg-white border border-amber-300 p-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-extrabold text-amber-800">
              WhatsApp Message Preview:
            </span>
            <span className="text-[10px] font-bold text-stone-500">
              Final Baki: ₹{formatNum(finalBalance)}
            </span>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs text-stone-800 leading-relaxed select-all">
            {readyMessage}
          </pre>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 min-w-[160px] py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow flex items-center justify-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied! WhatsApp me Paste karein' : 'Copy WhatsApp Message'}</span>
          </button>
          {partyPhone && (
            <button
              type="button"
              onClick={handleOpenWhatsAppDirect}
              className="px-3.5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1.5"
              title="Message copy karke seedha WhatsApp kholein"
            >
              <MessageCircle className="w-4 h-4" /> Open WA
            </button>
          )}
          <button
            type="button"
            onClick={resetForm}
            className="px-3 py-3 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-xs"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
