import React, { useEffect, useState } from 'react';
import {
  Search, Plus, Trash2, Sparkles, PauseCircle, RotateCcw, PlusCircle,
  User, Phone, MessageCircle, Mail, Calendar,
} from 'lucide-react';
import { formatINR } from '../utils/format';

const CATEGORIES = ['All', 'Blank PVC Cards', 'Lanyards', 'Card Holders', 'PVC Badges', 'Diary Covers', 'Raw Material', 'Services'];

export default function POSBilling({ shopProfile, items, customers, onSaveInvoice }) {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [rateMode, setRateMode] = useState('Wholesale');
  const [gstEnabled, setGstEnabled] = useState(true);
  const [gstRate, setGstRate] = useState(shopProfile.defaultGstRate ?? 18);
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || 'WALKIN');
  const [partyName, setPartyName] = useState(customers[0]?.name || 'Walk-in Customer');
  const [partyPhone, setPartyPhone] = useState(customers[0]?.phone || '');
  const [partyWhatsapp, setPartyWhatsapp] = useState(customers[0]?.whatsapp || customers[0]?.phone || '');
  const [partyEmail, setPartyEmail] = useState(customers[0]?.email || '');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [discount, setDiscount] = useState(0);
  const [cart, setCart] = useState([]);
  const [heldCart, setHeldCart] = useState(null);

  useEffect(() => {
    if (selectedCustomerId === 'WALKIN') {
      setPartyName('Walk-in Customer');
      setPartyPhone('');
      setPartyWhatsapp('');
      setPartyEmail('');
    } else {
      const c = customers.find((x) => x.id === selectedCustomerId);
      if (c) {
        setPartyName(c.name || '');
        setPartyPhone(c.phone || '');
        setPartyWhatsapp(c.whatsapp || c.phone || '');
        setPartyEmail(c.email || '');
      } else {
        setSelectedCustomerId('WALKIN');
      }
    }
  }, [selectedCustomerId, customers]);

  const filteredItems = items.filter((item) => {
    const matchCat = category === 'All' || item.category === category;
    const q = search.toLowerCase();
    return matchCat && (!q || item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q));
  });

  const getDefaultRate = (item) => (rateMode === 'Wholesale' ? item.wholesale : item.retail);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) return prev.map((c) => (c.id === item.id ? { ...c, qty: Number(c.qty) + 1 } : c));
      return [...prev, { id: item.id, name: item.name, unit: item.unit, qty: 1, rate: getDefaultRate(item) }];
    });
  };

  const addManualCustomItem = () => {
    const name = prompt('Manual Item ka naam dalein:');
    if (!name) return;
    const qty = Number(prompt('Quantity dalein:', '1') || 1);
    const rate = Number(prompt('Price / Rate (₹) dalein:', '100') || 0);
    setCart((prev) => [...prev, { id: `MANUAL-${Date.now()}`, name, unit: 'Pcs', qty, rate }]);
  };

  const updateCartField = (id, field, value) => setCart((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  const removeFromCart = (id) => setCart((prev) => prev.filter((c) => c.id !== id));

  const subtotal = cart.reduce((s, c) => s + Number(c.rate || 0) * Number(c.qty || 0), 0);
  const taxable = Math.max(0, subtotal - Number(discount || 0));
  const gstAmount = gstEnabled ? Math.round((taxable * Number(gstRate || 0)) / 100) : 0;
  const grandTotal = taxable + gstAmount;

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId);

  const handleGenerateDesignerBill = () => {
    if (cart.length === 0) return alert('Pehle kam se kam 1 item cart me add karein!');
    const bill = {
      id: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: billDate,
      customerId: activeCustomer ? activeCustomer.id : null,
      customerName: partyName.trim() || 'Walk-in Customer',
      customerPhone: partyPhone.trim(),
      customerWhatsapp: partyWhatsapp.trim() || partyPhone.trim(),
      customerEmail: partyEmail.trim(),
      rateMode,
      gstEnabled,
      gstRate: Number(gstRate || 0),
      paymentMode,
      status: paymentMode === 'Udhaar' ? 'PENDING' : 'PAID',
      items: cart.map((c) => ({
        id: c.id,
        name: c.name,
        qty: Number(c.qty || 0),
        unit: c.unit,
        rate: Number(c.rate || 0),
        total: Number(c.rate || 0) * Number(c.qty || 0),
      })),
      subtotal,
      discount: Number(discount || 0),
      gstAmount,
      grandTotal,
    };
    onSaveInvoice(bill);
    setCart([]);
    setDiscount(0);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="no-print xl:col-span-6 space-y-4">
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
          <button onClick={addManualCustomItem} className="px-3.5 py-2.5 rounded-xl bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 hover:bg-yellow-400 hover:text-black text-xs font-bold flex items-center gap-1.5 shrink-0">
            <PlusCircle className="w-4 h-4" /> Manual Item
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto pr-1">
          {filteredItems.length === 0 ? (
            <div className="sm:col-span-2 bg-[#141923] border border-dashed border-slate-700 rounded-2xl p-8 text-center space-y-2.5">
              <p className="text-xs text-slate-400">
                {items.length === 0
                  ? 'Abhi Inventory me koi item nahi hai. Upar "+ Manual Item" se direct bill banayein ya Inventory tab me apne items add karein.'
                  : 'Is search / category me koi item nahi mila.'}
              </p>
              <button onClick={addManualCustomItem} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs inline-flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4" /> + Add Manual Item to Bill
              </button>
            </div>
          ) : filteredItems.map((item) => (
            <button key={item.id} onClick={() => addToCart(item)} className="text-left bg-[#141923] border border-slate-800 hover:border-yellow-400 rounded-2xl p-4 transition group flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-mono text-slate-400">{item.id}</span>
                  <span className="w-6 h-6 rounded-lg bg-yellow-400/15 text-yellow-400 group-hover:bg-yellow-400 group-hover:text-black flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></span>
                </div>
                <h3 className="text-sm font-bold text-slate-100">{item.name}</h3>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-end justify-between">
                <div>
                  <p className="text-base font-extrabold text-yellow-400">{formatINR(getDefaultRate(item))}</p>
                  <p className="text-[10px] text-slate-400">per {item.unit}</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${item.stock <= item.minStock ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-300'}`}>Stock: {item.stock}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="no-print xl:col-span-6 bg-[#141923] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
        <div className="space-y-3.5">
          {/* Party Selector + Bill Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1"><User className="w-3 h-3 text-yellow-400" /> Party / School</label>
              <select value={selectedCustomerId} onChange={(e) => setSelectedCustomerId(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white mt-1">
                <option value="WALKIN">Walk-in / Cash Customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3 text-yellow-400" /> Bill Date</label>
              <input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} className="w-full bg-[#0D1017] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white mt-1" />
            </div>
          </div>

          {/* Party Contact Box (Always Editable for Bill — Name, Mobile, WhatsApp, Email with Icons!) */}
          <div className="bg-[#0D1017] border border-slate-800/90 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-400/90">Bill Party Contact Details</span>
              {partyPhone && partyWhatsapp !== partyPhone && (
                <button type="button" onClick={() => setPartyWhatsapp(partyPhone)} className="text-[10px] text-emerald-400 hover:underline font-semibold">
                  WhatsApp = Mobile
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <User className="w-3.5 h-3.5 text-yellow-400 absolute left-2.5 top-2.5" />
                <input value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="Party / Customer Name" className="w-full bg-[#141923] border border-slate-800 focus:border-yellow-400 rounded-lg pl-8 pr-2.5 py-2 text-xs text-white outline-none" />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-sky-400 absolute left-2.5 top-2.5" />
                <input value={partyPhone} onChange={(e) => { const v = e.target.value; setPartyPhone(v); if (!partyWhatsapp || partyWhatsapp === partyPhone) setPartyWhatsapp(v); }} placeholder="Mobile Number" className="w-full bg-[#141923] border border-slate-800 focus:border-sky-400 rounded-lg pl-8 pr-2.5 py-2 text-xs text-white outline-none" />
              </div>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-2.5" />
                <input value={partyWhatsapp} onChange={(e) => setPartyWhatsapp(e.target.value)} placeholder="WhatsApp Number" className="w-full bg-[#141923] border border-slate-800 focus:border-emerald-400 rounded-lg pl-8 pr-2.5 py-2 text-xs text-white outline-none" />
              </div>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 top-2.5" />
                <input type="email" value={partyEmail} onChange={(e) => setPartyEmail(e.target.value)} placeholder="Email Address" className="w-full bg-[#141923] border border-slate-800 focus:border-amber-400 rounded-lg pl-8 pr-2.5 py-2 text-xs text-white outline-none" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-1 flex">
              {['Wholesale', 'Retail'].map((m) => (
                <button key={m} onClick={() => setRateMode(m)} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${rateMode === m ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>{m}</button>
              ))}
            </div>
            <div className="bg-[#0D1017] border border-slate-800 rounded-xl p-1 flex items-center gap-1">
              <button onClick={() => setGstEnabled(true)} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${gstEnabled ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>GST</button>
              <button onClick={() => setGstEnabled(false)} className={`flex-1 py-1.5 text-xs font-bold rounded-lg ${!gstEnabled ? 'bg-yellow-400 text-black' : 'text-slate-400'}`}>Non-GST</button>
              {gstEnabled && (
                <div className="flex items-center gap-1 pl-1">
                  <select value={[5, 12, 18, 28].includes(Number(gstRate)) ? gstRate : 'custom'} onChange={(e) => { if (e.target.value !== 'custom') setGstRate(Number(e.target.value)); }} className="bg-[#141923] border border-slate-700 rounded-lg px-1.5 py-1 text-[11px] text-yellow-400 font-bold">
                    <option value={5}>5%</option><option value={12}>12%</option><option value={18}>18%</option><option value={28}>28%</option><option value="custom">Custom</option>
                  </select>
                  <input type="number" min="0" max="100" value={gstRate} onChange={(e) => setGstRate(e.target.value)} className="w-12 bg-[#141923] border border-yellow-400/50 rounded-lg px-1 py-1 text-[11px] text-center text-white font-bold" title="Type custom GST %" />
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-b border-slate-800 py-3 max-h-52 overflow-y-auto space-y-2">
            {cart.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">Items select karein ya "+ Manual Item" dabayein. Naam, Qty aur Rate yahin edit kar sakte hain.</p>
            ) : (
              cart.map((c) => (
                <div key={c.id} className="grid grid-cols-12 items-center gap-2 bg-[#0D1017] p-2.5 rounded-xl border border-slate-800">
                  <input value={c.name} onChange={(e) => updateCartField(c.id, 'name', e.target.value)} className="col-span-5 bg-transparent border-b border-slate-700 text-xs font-semibold text-white outline-none pb-0.5" />
                  <div className="col-span-2"><span className="text-[9px] text-slate-500 block">Qty</span><input type="number" min="1" value={c.qty} onChange={(e) => updateCartField(c.id, 'qty', e.target.value)} className="w-full bg-[#141923] border border-slate-700 rounded px-1.5 py-1 text-xs text-center text-white" /></div>
                  <div className="col-span-2"><span className="text-[9px] text-slate-500 block">Rate ₹</span><input type="number" value={c.rate} onChange={(e) => updateCartField(c.id, 'rate', e.target.value)} className="w-full bg-[#141923] border border-slate-700 rounded px-1.5 py-1 text-xs text-right text-yellow-400 font-bold" /></div>
                  <p className="col-span-2 text-right text-xs font-extrabold text-white">{formatINR(Number(c.rate || 0) * Number(c.qty || 0))}</p>
                  <button onClick={() => removeFromCart(c.id)} className="col-span-1 flex justify-end text-slate-500 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-400"><span>Subtotal</span><span className="text-slate-200 font-semibold">{formatINR(subtotal)}</span></div>
            <div className="flex justify-between items-center text-slate-400">
              <span>Discount (₹)</span>
              <input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-24 text-right bg-[#0D1017] border border-slate-800 rounded-lg px-2 py-1 text-red-400 font-semibold" />
            </div>
            {gstEnabled && <div className="flex justify-between text-slate-400"><span>GST ({gstRate}%)</span><span className="text-slate-200 font-semibold">{formatINR(gstAmount)}</span></div>}
            <div className="flex justify-between items-center pt-2 border-t border-slate-800">
              <span className="text-sm font-bold text-white">Grand Total</span>
              <span className="text-2xl font-extrabold text-yellow-400">{formatINR(grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['Cash', 'UPI', 'Udhaar'].map((mode) => (
              <button key={mode} onClick={() => setPaymentMode(mode)} className={`py-2 rounded-xl text-xs font-bold border ${paymentMode === mode ? 'border-yellow-400 bg-yellow-400/15 text-yellow-300' : 'border-slate-800 bg-[#0D1017] text-slate-400'}`}>
                {mode === 'Udhaar' ? 'Udhaar / Khata' : mode}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <button onClick={handleGenerateDesignerBill} className="w-full py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-yellow-400/20">
            <Sparkles className="w-4 h-4" /> Generate Designer Bill (UPI QR + WhatsApp/Email)
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => { if (cart.length) { setHeldCart(cart); setCart([]); } else if (heldCart) { setCart(heldCart); setHeldCart(null); } }} className="py-2 rounded-xl bg-[#0D1017] border border-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center gap-1"><PauseCircle className="w-3.5 h-3.5" /> {heldCart ? 'Resume Held Bill' : 'Hold Bill'}</button>
            <button onClick={() => setCart([])} className="py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold flex items-center justify-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Clear Cart</button>
          </div>
        </div>
      </div>
    </div>
  );
}
