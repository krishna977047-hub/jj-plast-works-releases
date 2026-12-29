import React, { useEffect, useState } from 'react';
import {
  Search, Plus, Trash2, Sparkles, PauseCircle, RotateCcw, PlusCircle,
  User, Phone, MessageCircle, Mail, Calendar, Building2, FileText, X, Check, Tag,
} from 'lucide-react';
import { formatINR } from '../utils/format';

const CATEGORIES = ['All', 'Blank PVC Cards', 'Lanyards', 'Card Holders', 'PVC Badges', 'Diary Covers', 'Raw Material', 'Services'];

export default function POSBilling({
  shopProfile, items, customers, partyRates = {},
  editingDoc, onCancelEdit, onSaveInvoice, onSaveQuotation, onNotify,
}) {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [rateMode, setRateMode] = useState('Wholesale');
  const [gstEnabled, setGstEnabled] = useState(true);
  const [gstType, setGstType] = useState('CGST_SGST');
  const [gstRate, setGstRate] = useState(shopProfile.defaultGstRate ?? 18);
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || 'WALKIN');
  const [partyName, setPartyName] = useState(customers[0]?.name || 'Walk-in Customer');
  const [partyPhone, setPartyPhone] = useState(customers[0]?.phone || '');
  const [partyWhatsapp, setPartyWhatsapp] = useState(customers[0]?.whatsapp || customers[0]?.phone || '');
  const [partyEmail, setPartyEmail] = useState(customers[0]?.email || '');
  const [partyGstin, setPartyGstin] = useState(customers[0]?.gstin || '');
  const [partyState, setPartyState] = useState(customers[0]?.state || 'Madhya Pradesh (23)');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [paidMode, setPaidMode] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [discount, setDiscount] = useState(0);
  const [cart, setCart] = useState([]);
  const [heldCart, setHeldCart] = useState(null);

  // Clean in-app Manual Item Modal (replaces native prompt)
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({ name: '', hsn: '3926', unit: 'Pcs', qty: '1', rate: '' });

  // Load editing bill or quotation into POS when editingDoc changes
  useEffect(() => {
    if (!editingDoc) return;
    setBillDate(editingDoc.date || new Date().toISOString().slice(0, 10));
    setSelectedCustomerId(editingDoc.customerId || 'WALKIN');
    setPartyName(editingDoc.customerName || 'Walk-in Customer');
    setPartyPhone(editingDoc.customerPhone || '');
    setPartyWhatsapp(editingDoc.customerWhatsapp || editingDoc.customerPhone || '');
    setPartyEmail(editingDoc.customerEmail || '');
    setPartyGstin(editingDoc.customerGstin || '');
    setPartyState(editingDoc.customerState || 'Madhya Pradesh (23)');
    setRateMode(editingDoc.rateMode || 'Wholesale');
    setGstEnabled(Boolean(editingDoc.gstEnabled));
    setGstType(editingDoc.gstType || 'CGST_SGST');
    setGstRate(editingDoc.gstRate ?? (shopProfile.defaultGstRate ?? 18));
    setPaymentMode(editingDoc.paymentMode || 'Cash');
    setPaidMode(editingDoc.paidMode || 'Cash');
    setPaidAmount(editingDoc.paidAmount !== undefined ? String(editingDoc.paidAmount) : '');
    setDiscount(editingDoc.discount || 0);
    setCart((editingDoc.items || []).map((i) => ({
      id: i.id || `MANUAL-${Math.random().toString(36).slice(2, 7)}`,
      name: i.name,
      hsn: i.hsn || '',
      unit: i.unit || 'Pcs',
      qty: i.qty,
      rate: i.rate,
    })));
  }, [editingDoc]);

  // Sync party contact details when user picks a different customer (skip if currently loading editingDoc)
  const handleSelectCustomer = (val) => {
    setSelectedCustomerId(val);
    if (val === 'WALKIN') {
      setPartyName('Walk-in Customer');
      setPartyPhone('');
      setPartyWhatsapp('');
      setPartyEmail('');
      setPartyGstin('');
      setPartyState('Madhya Pradesh (23)');
    } else {
      const c = customers.find((x) => x.id === val);
      if (c) {
        setPartyName(c.name || '');
        setPartyPhone(c.phone || '');
        setPartyWhatsapp(c.whatsapp || c.phone || '');
        setPartyEmail(c.email || '');
        setPartyGstin(c.gstin || '');
        setPartyState(c.state || 'Madhya Pradesh (23)');
      }
    }
  };

  const filteredItems = items.filter((item) => {
    const matchCat = category === 'All' || item.category === category;
    const q = search.toLowerCase();
    return matchCat && (!q || item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q));
  });

  const getPartyFixedRate = (item) => {
    if (!selectedCustomerId || selectedCustomerId === 'WALKIN') return null;
    const map = partyRates[selectedCustomerId];
    if (!map) return null;
    const byId = map[item.id];
    if (byId !== undefined) return Number(byId);
    const byName = map[item.name.trim().toLowerCase()];
    return byName !== undefined ? Number(byName) : null;
  };

  const getDefaultRate = (item) => {
    const fixed = getPartyFixedRate(item);
    if (fixed !== null) return fixed;
    return rateMode === 'Wholesale' ? item.wholesale : item.retail;
  };

  const addToCart = (item) => {
    const r = getDefaultRate(item);
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) return prev.map((c) => (c.id === item.id ? { ...c, qty: Number(c.qty) + 1 } : c));
      return [...prev, { id: item.id, name: item.name, hsn: item.hsn || '', unit: item.unit, qty: 1, rate: r }];
    });
  };

  const handleAddManualItem = (e) => {
    e.preventDefault();
    if (!manualForm.name.trim()) return;
    setCart((prev) => [
      ...prev,
      {
        id: `MANUAL-${Date.now()}`,
        name: manualForm.name.trim(),
        hsn: manualForm.hsn.trim(),
        unit: manualForm.unit.trim() || 'Pcs',
        qty: Number(manualForm.qty || 1),
        rate: Number(manualForm.rate || 0),
      },
    ]);
    setManualForm({ name: '', hsn: '3926', unit: 'Pcs', qty: '1', rate: '' });
    setShowManualModal(false);
  };

  const updateCartField = (id, field, value) => setCart((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  const removeFromCart = (id) => setCart((prev) => prev.filter((c) => c.id !== id));

  const subtotal = cart.reduce((s, c) => s + Number(c.rate || 0) * Number(c.qty || 0), 0);
  const taxable = Math.max(0, subtotal - Number(discount || 0));
  const gstAmount = gstEnabled ? Math.round((taxable * Number(gstRate || 0)) / 100) : 0;
  const grandTotal = taxable + gstAmount;
  const halfGst = Math.round((gstAmount / 2) * 100) / 100;

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId);

  const buildPayload = (asQuotation = false) => {
    const cleanItems = cart.map((c) => ({
      id: c.id,
      name: c.name,
      hsn: c.hsn || '',
      qty: Number(c.qty || 0),
      unit: c.unit || 'Pcs',
      rate: Number(c.rate || 0),
      total: Number(c.rate || 0) * Number(c.qty || 0),
    }));

    let paid = grandTotal;
    let status = 'PAID';
    if (asQuotation) {
      paid = 0;
      status = 'OPEN';
    } else if (paymentMode === 'Udhaar') {
      paid = 0;
      status = 'PENDING';
    } else if (paymentMode === 'Partial') {
      paid = Math.min(grandTotal, Math.max(0, Number(paidAmount || 0)));
      status = paid >= grandTotal ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'PENDING');
    }

    return {
      id: editingDoc?.id || null,
      isQuotation: asQuotation,
      date: billDate,
      customerId: activeCustomer ? activeCustomer.id : null,
      customerName: partyName.trim() || 'Walk-in Customer',
      customerPhone: partyPhone.trim(),
      customerWhatsapp: partyWhatsapp.trim() || partyPhone.trim(),
      customerEmail: partyEmail.trim(),
      customerGstin: partyGstin.trim().toUpperCase(),
      customerState: partyState.trim(),
      rateMode,
      gstEnabled,
      gstType,
      gstRate: Number(gstRate || 0),
      paymentMode: asQuotation ? 'Quotation' : paymentMode,
      paidMode: paymentMode === 'Partial' ? paidMode : paymentMode,
      paidAmount: paid,
      balanceDue: Math.max(0, grandTotal - paid),
      status,
      items: cleanItems,
      subtotal,
      discount: Number(discount || 0),
      gstAmount,
      grandTotal,
    };
  };

  const resetPOS = () => {
    setCart([]);
    setDiscount(0);
    setPaidAmount('');
    setPaymentMode('Cash');
    onCancelEdit?.();
  };

  const handleGenerateBill = () => {
    if (cart.length === 0) {
      onNotify?.('Pehle kam se kam 1 item cart me add karein!', 'error');
      return;
    }
    if ((paymentMode === 'Udhaar' || paymentMode === 'Partial') && !activeCustomer) {
      onNotify?.('Udhaar ya Partial payment ke liye upar se saved Party select karein (ya pehle Khata me Party add karein).', 'info');
    }
    const payload = buildPayload(false);
    onSaveInvoice(payload, Boolean(editingDoc && !editingDoc.isQuotation));
    resetPOS();
  };

  const handleSaveQuote = () => {
    if (cart.length === 0) {
      onNotify?.('Quotation banane ke liye kam se kam 1 item add karein!', 'error');
      return;
    }
    const payload = buildPayload(true);
    onSaveQuotation(payload, Boolean(editingDoc && editingDoc.isQuotation));
    resetPOS();
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left: Catalog */}
      <div className="no-print xl:col-span-5 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setCategory(cat)} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${category === cat ? 'bg-yellow-400 text-black font-bold' : 'bg-[#141923] text-slate-300 border border-slate-800'}`}>{cat}</button>
          ))}
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items..." className="w-full bg-[#141923] border border-slate-800 focus:border-yellow-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white outline-none" />
          </div>
          <button onClick={() => setShowManualModal(true)} className="px-3.5 py-2.5 rounded-xl bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 hover:bg-yellow-400 hover:text-black text-xs font-bold flex items-center gap-1.5 shrink-0">
            <PlusCircle className="w-4 h-4" /> Manual Item
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto pr-1">
          {filteredItems.length === 0 ? (
            <div className="sm:col-span-2 bg-[#141923] border border-dashed border-slate-700 rounded-2xl p-8 text-center space-y-2.5">
              <p className="text-xs text-slate-400">
                {items.length === 0
                  ? 'Abhi Inventory khali hai. Direct "+ Manual Item" se bill banayein ya Inventory tab me items add karein.'
                  : 'Is search / category me koi item nahi mila.'}
              </p>
              <button onClick={() => setShowManualModal(true)} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs inline-flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4" /> + Add Manual Item to Bill
              </button>
            </div>
          ) : filteredItems.map((item) => {
            const fixed = getPartyFixedRate(item);
            return (
              <button key={item.id} onClick={() => addToCart(item)} className="text-left bg-[#141923] border border-slate-800 hover:border-yellow-400 rounded-2xl p-3.5 transition group flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-mono text-slate-400">{item.id}</span>
                    {fixed !== null ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold flex items-center gap-0.5"><Tag className="w-2.5 h-2.5" /> Party Rate</span>
                    ) : (
                      <span className="w-6 h-6 rounded-lg bg-yellow-400/15 text-yellow-400 group-hover:bg-yellow-400 group-hover:text-black flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></span>
                    )}
                  </div>
                  <h3 className="text-xs font-bold text-slate-100">{item.name}</h3>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-end justify-between">
                  <div>
                    <p className="text-base font-extrabold text-yellow-400">{formatINR(getDefaultRate(item))}</p>
                    <p className="text-[10px] text-slate-400">per {item.unit}</p>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${item.stock <= item.minStock ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-300'}`}>Stock: {item.stock}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Bill Builder */}
      <div className="no-print xl:col-span-7 bg-[#141923] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
        <div className="space-y-3">
          {editingDoc && (
            <div className="bg-sky-500/15 border border-sky-400/50 rounded-xl px-3.5 py-2 flex items-center justify-between text-xs">
              <span className="font-bold text-sky-300">Editing {editingDoc.isQuotation ? 'Quotation' : 'Bill'}: <strong className="font-mono text-white">{editingDoc.id}</strong></span>
              <button onClick={resetPOS} className="text-sky-200 hover:text-white underline font-semibold">Cancel Edit</button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1"><User className="w-3 h-3 text-yellow-400" /> Party / School</label>
              <select value={selectedCustomerId} onChange={(e) => handleSelectCustomer(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white mt-1">
                <option value="WALKIN">Walk-in / Cash Customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3 text-yellow-400" /> Bill Date</label>
              <input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white mt-1" />
            </div>
          </div>

          {/* Party Contact & GSTIN Box */}
          <div className="bg-[#0D1017] border border-slate-800/90 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-400/90">Party Contact &amp; GST Details</span>
              {partyPhone && partyWhatsapp !== partyPhone && (
                <button type="button" onClick={() => setPartyWhatsapp(partyPhone)} className="text-[10px] text-emerald-400 hover:underline font-semibold">WhatsApp = Mobile</button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative">
                <User className="w-3.5 h-3.5 text-yellow-400 absolute left-2.5 top-2.5" />
                <input value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="Party Name" className="w-full bg-[#141923] border border-slate-800 focus:border-yellow-400 rounded-lg pl-8 pr-2 py-1.5 text-xs text-white outline-none" />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-sky-400 absolute left-2.5 top-2.5" />
                <input value={partyPhone} onChange={(e) => { const v = e.target.value; setPartyPhone(v); if (!partyWhatsapp || partyWhatsapp === partyPhone) setPartyWhatsapp(v); }} placeholder="Mobile Number" className="w-full bg-[#141923] border border-slate-800 focus:border-sky-400 rounded-lg pl-8 pr-2 py-1.5 text-xs text-white outline-none" />
              </div>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-2.5" />
                <input value={partyWhatsapp} onChange={(e) => setPartyWhatsapp(e.target.value)} placeholder="WhatsApp Number" className="w-full bg-[#141923] border border-slate-800 focus:border-emerald-400 rounded-lg pl-8 pr-2 py-1.5 text-xs text-white outline-none" />
              </div>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 top-2.5" />
                <input type="email" value={partyEmail} onChange={(e) => setPartyEmail(e.target.value)} placeholder="Email Address" className="w-full bg-[#141923] border border-slate-800 focus:border-amber-400 rounded-lg pl-8 pr-2 py-1.5 text-xs text-white outline-none" />
              </div>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input value={partyGstin} onChange={(e) => setPartyGstin(e.target.value)} placeholder="Party GSTIN (Optional)" className="w-full bg-[#141923] border border-slate-800 focus:border-yellow-400 rounded-lg pl-8 pr-2 py-1.5 text-xs text-white font-mono uppercase outline-none" />
              </div>
              <input value={partyState} onChange={(e) => setPartyState(e.target.value)} placeholder="State (e.g. MP 23)" className="w-full bg-[#141923] border border-slate-800 focus:border-yellow-400 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none" />
            </div>
          </div>

          {/* Rate Mode + GST Split Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-4 bg-[#0D1017] border border-slate-800 rounded-xl p-1 flex">
              {['Wholesale', 'Retail'].map((m) => (
                <button key={m} onClick={() => setRateMode(m)} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${rateMode === m ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>{m}</button>
              ))}
            </div>
            <div className="sm:col-span-8 bg-[#0D1017] border border-slate-800 rounded-xl p-1 flex flex-wrap items-center gap-1">
              <button onClick={() => setGstEnabled(true)} className={`px-2.5 py-1.5 text-xs font-bold rounded-lg ${gstEnabled ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>GST</button>
              <button onClick={() => setGstEnabled(false)} className={`px-2.5 py-1.5 text-xs font-bold rounded-lg ${!gstEnabled ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>Non-GST</button>
              {gstEnabled && (
                <>
                  <select value={gstType} onChange={(e) => setGstType(e.target.value)} className="bg-[#141923] border border-slate-700 rounded-lg px-1.5 py-1 text-[11px] text-emerald-400 font-bold">
                    <option value="CGST_SGST">CGST+SGST (MP)</option>
                    <option value="IGST">IGST (Other State)</option>
                  </select>
                  <select value={[5, 12, 18, 28].includes(Number(gstRate)) ? gstRate : 'custom'} onChange={(e) => { if (e.target.value !== 'custom') setGstRate(Number(e.target.value)); }} className="bg-[#141923] border border-slate-700 rounded-lg px-1.5 py-1 text-[11px] text-yellow-400 font-bold">
                    <option value={5}>5%</option><option value={12}>12%</option><option value={18}>18%</option><option value={28}>28%</option><option value="custom">Custom</option>
                  </select>
                  <input type="number" min="0" max="100" value={gstRate} onChange={(e) => setGstRate(e.target.value)} className="w-12 bg-[#141923] border border-yellow-400/50 rounded-lg px-1 py-1 text-[11px] text-center text-white font-bold" />
                </>
              )}
            </div>
          </div>

          {/* Cart Items (Editable Name, HSN, Qty, Rate) */}
          <div className="border-t border-b border-slate-800 py-2.5 max-h-48 overflow-y-auto space-y-2">
            {cart.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">Items select karein ya "+ Manual Item" dabayein. Naam, HSN, Qty aur Rate yahin edit kar sakte hain.</p>
            ) : (
              cart.map((c) => (
                <div key={c.id} className="grid grid-cols-12 items-center gap-1.5 bg-[#0D1017] p-2 rounded-xl border border-slate-800">
                  <div className="col-span-4">
                    <span className="text-[9px] text-slate-500 block">Item Name</span>
                    <input value={c.name} onChange={(e) => updateCartField(c.id, 'name', e.target.value)} className="w-full bg-transparent border-b border-slate-700 text-xs font-semibold text-white outline-none pb-0.5" />
                  </div>
                  <div className="col-span-2">
                    <span className="text-[9px] text-slate-500 block">HSN</span>
                    <input value={c.hsn || ''} onChange={(e) => updateCartField(c.id, 'hsn', e.target.value)} placeholder="3926" className="w-full bg-[#141923] border border-slate-700 rounded px-1.5 py-1 text-[11px] font-mono text-slate-300" />
                  </div>
                  <div className="col-span-1">
                    <span className="text-[9px] text-slate-500 block">Qty</span>
                    <input type="number" min="1" value={c.qty} onChange={(e) => updateCartField(c.id, 'qty', e.target.value)} className="w-full bg-[#141923] border border-slate-700 rounded px-1 py-1 text-xs text-center text-white" />
                  </div>
                  <div className="col-span-2">
                    <span className="text-[9px] text-slate-500 block">Rate ₹</span>
                    <input type="number" value={c.rate} onChange={(e) => updateCartField(c.id, 'rate', e.target.value)} className="w-full bg-[#141923] border border-slate-700 rounded px-1.5 py-1 text-xs text-right text-yellow-400 font-bold" />
                  </div>
                  <p className="col-span-2 text-right text-xs font-extrabold text-white">{formatINR(Number(c.rate || 0) * Number(c.qty || 0))}</p>
                  <button onClick={() => removeFromCart(c.id)} className="col-span-1 flex justify-end text-slate-500 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))
            )}
          </div>

          {/* Totals */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400"><span>Subtotal</span><span className="text-slate-200 font-semibold">{formatINR(subtotal)}</span></div>
            <div className="flex justify-between items-center text-slate-400">
              <span>Discount (₹)</span>
              <input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-24 text-right bg-[#0D1017] border border-slate-800 rounded-lg px-2 py-1 text-red-400 font-semibold" />
            </div>
            {gstEnabled && (
              gstType === 'IGST' ? (
                <div className="flex justify-between text-slate-400"><span>IGST ({gstRate}%)</span><span className="text-slate-200 font-semibold">{formatINR(gstAmount)}</span></div>
              ) : (
                <div className="flex justify-between text-slate-400">
                  <span>CGST ({gstRate / 2}%) + SGST ({gstRate / 2}%)</span>
                  <span className="text-slate-200 font-semibold">{formatINR(halfGst)} + {formatINR(Math.round((gstAmount - halfGst) * 100) / 100)}</span>
                </div>
              )
            )}
            <div className="flex justify-between items-center pt-2 border-t border-slate-800">
              <span className="text-sm font-bold text-white">Grand Total</span>
              <span className="text-2xl font-extrabold text-yellow-400">{formatINR(grandTotal)}</span>
            </div>
          </div>

          {/* Payment Mode + Partial Payment Box */}
          <div className="grid grid-cols-5 gap-1.5">
            {['Cash', 'UPI', 'Bank', 'Udhaar', 'Partial'].map((mode) => (
              <button key={mode} onClick={() => setPaymentMode(mode)} className={`py-2 rounded-xl text-xs font-bold border ${paymentMode === mode ? 'border-yellow-400 bg-yellow-400/15 text-yellow-300' : 'border-slate-800 bg-[#0D1017] text-slate-400'}`}>
                {mode}
              </button>
            ))}
          </div>

          {paymentMode === 'Partial' && (
            <div className="bg-sky-500/10 border border-sky-400/40 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center text-xs">
              <div>
                <label className="text-[10px] text-sky-300 block mb-1">Paid Now (₹)</label>
                <input type="number" min="0" max={grandTotal} value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} placeholder="e.g. 5000" className="w-full bg-[#0D1017] border border-sky-400/50 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold" />
              </div>
              <div>
                <label className="text-[10px] text-sky-300 block mb-1">Paid Via</label>
                <select value={paidMode} onChange={(e) => setPaidMode(e.target.value)} className="w-full bg-[#0D1017] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white font-bold">
                  <option>Cash</option><option>UPI</option><option>Bank</option>
                </select>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Balance Udhaar</span>
                <span className="text-base font-black text-yellow-400">{formatINR(Math.max(0, grandTotal - Number(paidAmount || 0)))}</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <button onClick={handleGenerateBill} className="sm:col-span-8 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-yellow-400/20">
              <Sparkles className="w-4 h-4" /> {editingDoc && !editingDoc.isQuotation ? 'Update Final Bill' : 'Generate Tax Invoice (PDF + WhatsApp)'}
            </button>
            <button onClick={handleSaveQuote} className="sm:col-span-4 py-3 rounded-xl bg-sky-500/20 border border-sky-400/50 hover:bg-sky-500 hover:text-black text-sky-300 font-extrabold text-xs flex items-center justify-center gap-1.5">
              <FileText className="w-4 h-4" /> {editingDoc?.isQuotation ? 'Update Quote' : 'Save Quotation'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => { if (cart.length) { setHeldCart(cart); setCart([]); } else if (heldCart) { setCart(heldCart); setHeldCart(null); } }} className="py-2 rounded-xl bg-[#0D1017] border border-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center gap-1"><PauseCircle className="w-3.5 h-3.5" /> {heldCart ? 'Resume Held Bill' : 'Hold Bill'}</button>
            <button onClick={() => setCart([])} className="py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold flex items-center justify-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Clear Cart</button>
          </div>
        </div>
      </div>

      {/* In-App Manual Item Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
          <form onSubmit={handleAddManualItem} className="bg-[#141923] border border-yellow-400/50 rounded-2xl p-6 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-yellow-400 flex items-center gap-1.5"><PlusCircle className="w-4 h-4" /> Add Manual Item to Bill</h3>
              <button type="button" onClick={() => setShowManualModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <input autoFocus required placeholder="Item Description / Name" value={manualForm.name} onChange={(e) => setManualForm({ ...manualForm, name: e.target.value })} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="HSN Code (e.g. 3926)" value={manualForm.hsn} onChange={(e) => setManualForm({ ...manualForm, hsn: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono" />
              <input placeholder="Unit (Pcs / Box)" value={manualForm.unit} onChange={(e) => setManualForm({ ...manualForm, unit: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" min="1" placeholder="Quantity" value={manualForm.qty} onChange={(e) => setManualForm({ ...manualForm, qty: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
              <input required type="number" placeholder="Rate / Price (₹)" value={manualForm.rate} onChange={(e) => setManualForm({ ...manualForm, rate: e.target.value })} className="bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-yellow-400 font-bold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1">
              <Check className="w-4 h-4" /> Add to Cart
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
