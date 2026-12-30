import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Plus, Trash2, Sparkles, PauseCircle, RotateCcw, PlusCircle,
  User, Phone, MessageCircle, Mail, Calendar, Building2, FileText, X, Check, Tag,
  Truck, ShieldAlert, ShieldCheck, Clock, TrendingUp,
} from 'lucide-react';
import { formatINR } from '../utils/format';
import { computePartyMetrics } from '../utils/partyMetrics';

const CATEGORIES = ['All', 'Blank PVC Cards', 'Lanyards', 'Card Holders', 'PVC Badges', 'Diary Covers', 'Raw Material', 'Services'];

export default function POSBilling({
  shopProfile, items, customers, invoices = [], partyRates = {},
  editingDoc, onCancelEdit, onSaveInvoice, onSaveQuotation, onNotify, adminLocked,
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
  const [partyAddress, setPartyAddress] = useState(customers[0]?.city || '');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [paidMode, setPaidMode] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [discount, setDiscount] = useState(0);
  const [courierName, setCourierName] = useState('');
  const [lrNumber, setLrNumber] = useState('');
  const [dispatchDate, setDispatchDate] = useState('');
  const [customNote, setCustomNote] = useState(shopProfile.defaultBillNote || '');
  const [showDispatch, setShowDispatch] = useState(false);
  const [cart, setCart] = useState([]);
  const [heldCart, setHeldCart] = useState(null);

  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({ name: '', hsn: '3926', unit: 'Pcs', qty: '1', rate: '' });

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
    setPartyAddress(editingDoc.customerAddress || '');
    setRateMode(editingDoc.rateMode || 'Wholesale');
    setGstEnabled(Boolean(editingDoc.gstEnabled));
    setGstType(editingDoc.gstType || 'CGST_SGST');
    setGstRate(editingDoc.gstRate ?? (shopProfile.defaultGstRate ?? 18));
    setPaymentMode(editingDoc.paymentMode || 'Cash');
    setPaidMode(editingDoc.paidMode || 'Cash');
    setPaidAmount(editingDoc.paidAmount !== undefined ? String(editingDoc.paidAmount) : '');
    setDiscount(editingDoc.discount || 0);
    setCourierName(editingDoc.courierName || '');
    setLrNumber(editingDoc.lrNumber || '');
    setDispatchDate(editingDoc.dispatchDate || '');
    setCustomNote(editingDoc.customNote ?? (shopProfile.defaultBillNote || ''));
    setCart((editingDoc.items || []).map((i) => ({
      id: i.id || `MANUAL-${Math.random().toString(36).slice(2, 7)}`,
      name: i.name,
      hsn: i.hsn || '',
      unit: i.unit || 'Pcs',
      qty: i.qty,
      rate: i.rate,
    })));
  }, [editingDoc]);

  const handleSelectCustomer = (val) => {
    setSelectedCustomerId(val);
    if (val === 'WALKIN') {
      setPartyName('Walk-in Customer');
      setPartyPhone(''); setPartyWhatsapp(''); setPartyEmail(''); setPartyGstin('');
      setPartyState('Madhya Pradesh (23)');
      setPartyAddress('');
    } else {
      const c = customers.find((x) => x.id === val);
      if (c) {
        setPartyName(c.name || '');
        setPartyPhone(c.phone || '');
        setPartyWhatsapp(c.whatsapp || c.phone || '');
        setPartyEmail(c.email || '');
        setPartyGstin(c.gstin || '');
        setPartyState(c.state || 'Madhya Pradesh (23)');
        setPartyAddress(c.city || '');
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

  // Live Profit Margin Check (Admin Only)
  const liveProfit = useMemo(() => {
    let cost = 0;
    let hasKnownCost = false;
    cart.forEach((c) => {
      const found = items.find((i) => i.id === c.id || i.name.trim().toLowerCase() === c.name.trim().toLowerCase());
      if (found && Number(found.purchase || 0) > 0) {
        cost += Number(found.purchase) * Number(c.qty || 0);
        hasKnownCost = true;
      }
    });
    if (!hasKnownCost) return null;
    return Math.round(taxable - cost);
  }, [cart, items, taxable]);

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId);
  const partyTrust = useMemo(() => (activeCustomer ? computePartyMetrics(activeCustomer, invoices, items, 30) : null), [activeCustomer, invoices, items]);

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
    let paidDate = billDate;
    if (asQuotation) {
      paid = 0; status = 'OPEN'; paidDate = null;
    } else if (paymentMode === 'Udhaar') {
      paid = 0; status = 'PENDING'; paidDate = null;
    } else if (paymentMode === 'Partial') {
      paid = Math.min(grandTotal, Math.max(0, Number(paidAmount || 0)));
      status = paid >= grandTotal ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'PENDING');
      paidDate = status === 'PAID' ? billDate : null;
    }

    return {
      id: editingDoc?.id || null,
      isQuotation: asQuotation,
      date: billDate,
      paidDate,
      customerId: activeCustomer ? activeCustomer.id : null,
      customerName: partyName.trim() || 'Walk-in Customer',
      customerPhone: partyPhone.trim(),
      customerWhatsapp: partyWhatsapp.trim() || partyPhone.trim(),
      customerEmail: partyEmail.trim(),
      customerGstin: partyGstin.trim().toUpperCase(),
      customerState: partyState.trim(),
      customerAddress: partyAddress.trim(),
      courierName: courierName.trim(),
      lrNumber: lrNumber.trim(),
      dispatchDate: dispatchDate.trim(),
      customNote: customNote.trim(),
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
    setCart([]); setDiscount(0); setPaidAmount(''); setPaymentMode('Cash');
    setCourierName(''); setLrNumber(''); setDispatchDate('');
    setCustomNote(shopProfile.defaultBillNote || '');
    onCancelEdit?.();
  };

  const handleGenerateBill = () => {
    if (cart.length === 0) {
      onNotify?.('Pehle kam se kam 1 item cart me add karein!', 'error');
      return;
    }
    if ((paymentMode === 'Udhaar' || paymentMode === 'Partial') && !activeCustomer) {
      onNotify?.('Udhaar ya Partial payment ke liye upar se saved Party select karein.', 'info');
    }
    const payload = buildPayload(false);
    onSaveInvoice(payload, Boolean(editingDoc && !editingDoc.isQuotation && !editingDoc._isDuplicate));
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
            <button key={cat} onClick={() => setCategory(cat)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${category === cat ? 'bg-amber-400 text-stone-950 shadow-sm' : 'bg-white text-stone-700 border border-amber-200 hover:bg-amber-50'}`}>{cat}</button>
          ))}
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items..." className="w-full bg-white border border-amber-200 focus:border-amber-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 outline-none shadow-sm" />
          </div>
          <button onClick={() => setShowManualModal(true)} className="px-3.5 py-2.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 hover:bg-amber-400 text-xs font-extrabold flex items-center gap-1.5 shrink-0">
            <PlusCircle className="w-4 h-4" /> Manual Item
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto pr-1">
          {filteredItems.length === 0 ? (
            <div className="sm:col-span-2 bg-white border border-dashed border-amber-300 rounded-2xl p-8 text-center space-y-2.5">
              <p className="text-xs text-stone-500">
                {items.length === 0
                  ? 'Abhi Inventory khali hai. Direct "+ Manual Item" se bill banayein ya Inventory tab me items add karein.'
                  : 'Is search / category me koi item nahi mila.'}
              </p>
              <button onClick={() => setShowManualModal(true)} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs inline-flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4" /> + Add Manual Item to Bill
              </button>
            </div>
          ) : filteredItems.map((item) => {
            const fixed = getPartyFixedRate(item);
            return (
              <button key={item.id} onClick={() => addToCart(item)} className="text-left bg-white border border-amber-200 hover:border-amber-500 rounded-2xl p-3.5 shadow-sm transition group flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-mono text-stone-500">{item.id}</span>
                    {fixed !== null ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold flex items-center gap-0.5"><Tag className="w-2.5 h-2.5" /> Party Rate</span>
                    ) : (
                      <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 group-hover:bg-amber-400 group-hover:text-stone-950 flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></span>
                    )}
                  </div>
                  <h3 className="text-xs font-bold text-stone-900">{item.name}</h3>
                </div>
                <div className="mt-2.5 pt-2 border-t border-amber-100 flex items-end justify-between">
                  <div>
                    <p className="text-base font-black text-amber-700">{formatINR(getDefaultRate(item))}</p>
                    <p className="text-[10px] text-stone-500">per {item.unit}</p>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${item.stock <= item.minStock ? 'bg-red-100 text-red-700' : 'bg-[#FAF3DC] text-stone-700'}`}>Stock: {item.stock}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Bill Builder */}
      <div className="no-print xl:col-span-7 bg-white border border-amber-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
        <div className="space-y-3">
          {editingDoc && (
            <div className="bg-sky-50 border border-sky-300 rounded-xl px-3.5 py-2 flex items-center justify-between text-xs">
              <span className="font-bold text-sky-900">
                {editingDoc._isDuplicate ? 'Duplicating Bill (New Serial Number)' : `Editing ${editingDoc.isQuotation ? 'Quotation' : 'Bill'}: ${editingDoc.id}`}
              </span>
              <button onClick={resetPOS} className="text-sky-700 hover:text-sky-950 underline font-bold">Cancel</button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-stone-600 flex items-center gap-1"><User className="w-3 h-3 text-amber-600" /> Party / School</label>
              <select value={selectedCustomerId} onChange={(e) => handleSelectCustomer(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-semibold mt-1">
                <option value="WALKIN">Walk-in / Cash Customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-stone-600 flex items-center gap-1"><Calendar className="w-3 h-3 text-amber-600" /> Bill Date</label>
              <input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-2.5 py-2 text-xs text-stone-900 font-semibold mt-1" />
            </div>
          </div>

          {/* Live Party Trust, Cash Flow & Payment Speed Strip */}
          {partyTrust && (
            <div className={`rounded-xl px-3 py-2 border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
              partyTrust.trustTone === 'red'
                ? 'bg-red-50 border-red-300 text-red-900'
                : partyTrust.trustTone === 'amber'
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}>
              <span className="font-extrabold flex items-center gap-1">
                {partyTrust.trustTone === 'red' ? <ShieldAlert className="w-3.5 h-3.5 text-red-600" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />}
                {partyTrust.trustLabel}
              </span>
              <div className="flex flex-wrap gap-3 font-semibold">
                <span>Udhaar: <strong>{formatINR(partyTrust.pendingDue)}</strong></span>
                <span>30d Cash Flow: <strong>{formatINR(partyTrust.cashFlow)}</strong></span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {partyTrust.speedLabel}</span>
              </div>
            </div>
          )}

          {/* Party Contact & GSTIN */}
          <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">Party Contact &amp; GST Details</span>
              <div className="flex items-center gap-3">
                {partyPhone && partyWhatsapp !== partyPhone && (
                  <button type="button" onClick={() => setPartyWhatsapp(partyPhone)} className="text-[10px] text-emerald-700 hover:underline font-bold">WhatsApp = Mobile</button>
                )}
                <button type="button" onClick={() => setShowDispatch((v) => !v)} className="text-[10px] text-amber-800 hover:underline font-bold flex items-center gap-1">
                  <Truck className="w-3 h-3" /> {showDispatch ? 'Hide Courier/Note' : '+ Courier / Bill Note'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative">
                <User className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-2" />
                <input value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="Party Name" className="w-full bg-white border border-amber-200 focus:border-amber-500 rounded-lg pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-sky-600 absolute left-2.5 top-2" />
                <input value={partyPhone} onChange={(e) => { const v = e.target.value; setPartyPhone(v); if (!partyWhatsapp || partyWhatsapp === partyPhone) setPartyWhatsapp(v); }} placeholder="Mobile Number" className="w-full bg-white border border-amber-200 focus:border-sky-500 rounded-lg pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600 absolute left-2.5 top-2" />
                <input value={partyWhatsapp} onChange={(e) => setPartyWhatsapp(e.target.value)} placeholder="WhatsApp Number" className="w-full bg-white border border-amber-200 focus:border-emerald-500 rounded-lg pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-2" />
                <input type="email" value={partyEmail} onChange={(e) => setPartyEmail(e.target.value)} placeholder="Email Address" className="w-full bg-white border border-amber-200 focus:border-amber-500 rounded-lg pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-2" />
                <input value={partyGstin} onChange={(e) => setPartyGstin(e.target.value)} placeholder="Party GSTIN (Optional)" className="w-full bg-white border border-amber-200 focus:border-amber-500 rounded-lg pl-8 pr-2 py-1.5 text-xs text-stone-900 font-mono uppercase outline-none" />
              </div>
              <input value={partyAddress} onChange={(e) => setPartyAddress(e.target.value)} placeholder="Party Address / City (M/s. Line 2)" className="w-full bg-white border border-amber-200 focus:border-amber-500 rounded-lg px-2.5 py-1.5 text-xs text-stone-900 outline-none" />
            </div>

            {showDispatch && (
              <div className="pt-2 border-t border-amber-200 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input value={courierName} onChange={(e) => setCourierName(e.target.value)} placeholder="Transport / Courier Name" className="bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs text-stone-900" />
                  <input value={lrNumber} onChange={(e) => setLrNumber(e.target.value)} placeholder="LR / Docket No." className="bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs text-stone-900 font-mono" />
                  <input type="date" value={dispatchDate} onChange={(e) => setDispatchDate(e.target.value)} title="Dispatch Date" className="bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs text-stone-900" />
                </div>
                <input value={customNote} onChange={(e) => setCustomNote(e.target.value)} placeholder="Custom Bill Note / Payment Terms (e.g. 50% advance, baaki delivery par)" className="w-full bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs text-stone-900" />
              </div>
            )}
          </div>

          {/* Rate Mode + GST Split */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-4 bg-[#FAF3DC] border border-amber-200 rounded-xl p-1 flex">
              {['Wholesale', 'Retail'].map((m) => (
                <button key={m} onClick={() => setRateMode(m)} className={`flex-1 py-1.5 text-xs font-extrabold rounded-lg ${rateMode === m ? 'bg-amber-400 text-stone-950 shadow-sm' : 'text-stone-600'}`}>{m}</button>
              ))}
            </div>
            <div className="sm:col-span-8 bg-[#FAF3DC] border border-amber-200 rounded-xl p-1 flex flex-wrap items-center gap-1">
              <button onClick={() => setGstEnabled(true)} className={`px-2.5 py-1.5 text-xs font-extrabold rounded-lg ${gstEnabled ? 'bg-amber-400 text-stone-950 shadow-sm' : 'text-stone-600'}`}>GST</button>
              <button onClick={() => setGstEnabled(false)} className={`px-2.5 py-1.5 text-xs font-extrabold rounded-lg ${!gstEnabled ? 'bg-amber-400 text-stone-950 shadow-sm' : 'text-stone-600'}`}>Non-GST</button>
              {gstEnabled && (
                <>
                  <select value={gstType} onChange={(e) => setGstType(e.target.value)} className="bg-white border border-amber-300 rounded-lg px-1.5 py-1 text-[11px] text-emerald-800 font-bold">
                    <option value="CGST_SGST">CGST+SGST (MP)</option>
                    <option value="IGST">IGST (Other State)</option>
                  </select>
                  <select value={[5, 12, 18, 28].includes(Number(gstRate)) ? gstRate : 'custom'} onChange={(e) => { if (e.target.value !== 'custom') setGstRate(Number(e.target.value)); }} className="bg-white border border-amber-300 rounded-lg px-1.5 py-1 text-[11px] text-amber-800 font-bold">
                    <option value={5}>5%</option><option value={12}>12%</option><option value={18}>18%</option><option value={28}>28%</option><option value="custom">Custom</option>
                  </select>
                  <input type="number" min="0" max="100" value={gstRate} onChange={(e) => setGstRate(e.target.value)} className="w-12 bg-white border border-amber-400 rounded-lg px-1 py-1 text-[11px] text-center text-stone-900 font-bold" />
                </>
              )}
            </div>
          </div>

          {/* Cart Items */}
          <div className="border-t border-b border-amber-200 py-2.5 max-h-48 overflow-y-auto space-y-2">
            {cart.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-6">Items select karein ya "+ Manual Item" dabayein. Naam, HSN, Qty aur Rate yahin edit kar sakte hain.</p>
            ) : (
              cart.map((c) => (
                <div key={c.id} className="grid grid-cols-12 items-center gap-1.5 bg-[#FFFDF5] p-2 rounded-xl border border-amber-200">
                  <div className="col-span-4">
                    <span className="text-[9px] text-stone-500 block">Item Name</span>
                    <input value={c.name} onChange={(e) => updateCartField(c.id, 'name', e.target.value)} className="w-full bg-transparent border-b border-amber-300 text-xs font-bold text-stone-900 outline-none pb-0.5" />
                  </div>
                  <div className="col-span-2">
                    <span className="text-[9px] text-stone-500 block">HSN</span>
                    <input value={c.hsn || ''} onChange={(e) => updateCartField(c.id, 'hsn', e.target.value)} placeholder="3926" className="w-full bg-white border border-amber-200 rounded px-1.5 py-1 text-[11px] font-mono text-stone-700" />
                  </div>
                  <div className="col-span-1">
                    <span className="text-[9px] text-stone-500 block">Qty</span>
                    <input type="number" min="1" value={c.qty} onChange={(e) => updateCartField(c.id, 'qty', e.target.value)} className="w-full bg-white border border-amber-200 rounded px-1 py-1 text-xs text-center text-stone-900 font-bold" />
                  </div>
                  <div className="col-span-2">
                    <span className="text-[9px] text-stone-500 block">Rate ₹</span>
                    <input type="number" value={c.rate} onChange={(e) => updateCartField(c.id, 'rate', e.target.value)} className="w-full bg-white border border-amber-300 rounded px-1.5 py-1 text-xs text-right text-amber-800 font-extrabold" />
                  </div>
                  <p className="col-span-2 text-right text-xs font-black text-stone-900">{formatINR(Number(c.rate || 0) * Number(c.qty || 0))}</p>
                  <button onClick={() => removeFromCart(c.id)} className="col-span-1 flex justify-end text-stone-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))
            )}
          </div>

          {/* Totals + Live Admin Profit Margin */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-stone-600"><span>Subtotal</span><span className="text-stone-900 font-bold">{formatINR(subtotal)}</span></div>
            <div className="flex justify-between items-center text-stone-600">
              <span>Discount (₹)</span>
              <input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-24 text-right bg-[#FFFDF5] border border-amber-200 rounded-lg px-2 py-1 text-red-600 font-bold" />
            </div>
            {gstEnabled && (
              gstType === 'IGST' ? (
                <div className="flex justify-between text-stone-600"><span>IGST ({gstRate}%)</span><span className="text-stone-900 font-bold">{formatINR(gstAmount)}</span></div>
              ) : (
                <div className="flex justify-between text-stone-600">
                  <span>CGST ({gstRate / 2}%) + SGST ({gstRate / 2}%)</span>
                  <span className="text-stone-900 font-bold">{formatINR(halfGst)} + {formatINR(Math.round((gstAmount - halfGst) * 100) / 100)}</span>
                </div>
              )
            )}
            <div className="flex justify-between items-center pt-2 border-t border-amber-200">
              <div>
                <span className="text-sm font-extrabold text-stone-900">Grand Total</span>
                {!adminLocked && liveProfit !== null && (
                  <span className={`ml-2 inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${liveProfit >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                    <TrendingUp className="w-3 h-3" /> Est. Profit: {formatINR(liveProfit)}
                  </span>
                )}
              </div>
              <span className="text-2xl font-black text-amber-700">{formatINR(grandTotal)}</span>
            </div>
          </div>

          {/* Payment Mode */}
          <div className="grid grid-cols-5 gap-1.5">
            {['Cash', 'UPI', 'Bank', 'Udhaar', 'Partial'].map((mode) => (
              <button key={mode} onClick={() => setPaymentMode(mode)} className={`py-2 rounded-xl text-xs font-extrabold border ${paymentMode === mode ? 'border-amber-500 bg-amber-400 text-stone-950 shadow-sm' : 'border-amber-200 bg-[#FFFDF5] text-stone-600'}`}>
                {mode}
              </button>
            ))}
          </div>

          {paymentMode === 'Partial' && (
            <div className="bg-sky-50 border border-sky-300 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center text-xs">
              <div>
                <label className="text-[10px] text-sky-800 font-bold block mb-1">Paid Now (₹)</label>
                <input type="number" min="0" max={grandTotal} value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} placeholder="e.g. 5000" className="w-full bg-white border border-sky-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-900 font-bold" />
              </div>
              <div>
                <label className="text-[10px] text-sky-800 font-bold block mb-1">Paid Via</label>
                <select value={paidMode} onChange={(e) => setPaidMode(e.target.value)} className="w-full bg-white border border-sky-300 rounded-lg px-2 py-1.5 text-xs text-stone-900 font-bold">
                  <option>Cash</option><option>UPI</option><option>Bank</option>
                </select>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-stone-500 block">Balance Udhaar</span>
                <span className="text-base font-black text-amber-800">{formatINR(Math.max(0, grandTotal - Number(paidAmount || 0)))}</span>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <button onClick={handleGenerateBill} className="sm:col-span-8 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm border border-amber-500/50">
              <Sparkles className="w-4 h-4" /> {editingDoc && !editingDoc.isQuotation && !editingDoc._isDuplicate ? 'Update Final Bill' : 'Generate Tax Invoice (PDF + WhatsApp)'}
            </button>
            <button onClick={handleSaveQuote} className="sm:col-span-4 py-3 rounded-xl bg-sky-100 border border-sky-300 hover:bg-sky-200 text-sky-900 font-extrabold text-xs flex items-center justify-center gap-1.5">
              <FileText className="w-4 h-4" /> {editingDoc?.isQuotation ? 'Update Quote' : 'Save Quotation'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => { if (cart.length) { setHeldCart(cart); setCart([]); } else if (heldCart) { setCart(heldCart); setHeldCart(null); } }} className="py-2 rounded-xl bg-[#FFFDF5] border border-amber-200 text-stone-700 text-xs font-bold flex items-center justify-center gap-1"><PauseCircle className="w-3.5 h-3.5" /> {heldCart ? 'Resume Held Bill' : 'Hold Bill'}</button>
            <button onClick={() => setCart([])} className="py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-bold flex items-center justify-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Clear Cart</button>
          </div>
        </div>
      </div>

      {/* Manual Item Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
          <form onSubmit={handleAddManualItem} className="bg-white border-2 border-amber-400 rounded-2xl p-6 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-1.5"><PlusCircle className="w-4 h-4 text-amber-600" /> Add Manual Item to Bill</h3>
              <button type="button" onClick={() => setShowManualModal(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <input autoFocus required placeholder="Item Description / Name" value={manualForm.name} onChange={(e) => setManualForm({ ...manualForm, name: e.target.value })} className="w-full bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="HSN Code (e.g. 3926)" value={manualForm.hsn} onChange={(e) => setManualForm({ ...manualForm, hsn: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono" />
              <input placeholder="Unit (Pcs / Box)" value={manualForm.unit} onChange={(e) => setManualForm({ ...manualForm, unit: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" min="1" placeholder="Quantity" value={manualForm.qty} onChange={(e) => setManualForm({ ...manualForm, qty: e.target.value })} className="bg-[#FFFDF5] border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900" />
              <input required type="number" placeholder="Rate / Price (₹)" value={manualForm.rate} onChange={(e) => setManualForm({ ...manualForm, rate: e.target.value })} className="bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-2 text-xs text-amber-800 font-extrabold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1">
              <Check className="w-4 h-4" /> Add to Cart
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
