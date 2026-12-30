import React, { useEffect, useState } from 'react';
import {
  X, Printer, MessageCircle, Mail, Phone, MapPin, QrCode, CheckCircle2,
  Sparkles, Pencil, Check, FileDown, Building2, Truck, Clock, LayoutTemplate,
} from 'lucide-react';
import { formatINR, openWhatsApp, openEmail, getDynamicUpiQrUrl, numberToIndianWords } from '../utils/format';
import { getInvoicePaymentDays } from '../utils/partyMetrics';

function formatBillBookDate(dateStr) {
  if (!dateStr) return '  /  /  ';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    return `${parts[2]} / ${parts[1]} / ${parts[0].slice(-2)}`;
  }
  return dateStr;
}

function JJClassicMark({ className = 'w-12 h-12', opacity = 1 }) {
  return (
    <svg viewBox="0 0 110 80" className={className} style={{ opacity }} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="102" height="72" rx="16" stroke="#2B3058" strokeWidth="5" fill="#F4F5FA" />
      <text x="55" y="55" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="46" fill="#2B3058" letterSpacing="-2">JJ</text>
    </svg>
  );
}

export default function DesignerInvoiceModal({ bill, shopProfile, onClose, onUpdateBillContact, onNotify }) {
  const [editingContact, setEditingContact] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [partyGstin, setPartyGstin] = useState('');
  const [partyState, setPartyState] = useState('');
  const [partyAddress, setPartyAddress] = useState('');
  const [pageSize, setPageSize] = useState('A4'); // A4 | A5
  const [templateMode, setTemplateMode] = useState(shopProfile.defaultBillTemplate || 'classic'); // classic | modern
  const [savingPdf, setSavingPdf] = useState(false);

  useEffect(() => {
    if (bill) {
      setPhone(bill.customerPhone || '');
      setWhatsapp(bill.customerWhatsapp || bill.customerPhone || '');
      setEmail(bill.customerEmail || '');
      setPartyGstin(bill.customerGstin || '');
      setPartyState(bill.customerState || 'Madhya Pradesh (23)');
      setPartyAddress(bill.customerAddress || '');
      setTemplateMode(shopProfile.defaultBillTemplate || 'classic');
      setEditingContact(false);
    }
  }, [bill, shopProfile.defaultBillTemplate]);

  if (!bill) return null;

  const isQuote = Boolean(bill.isQuotation);
  const gstRate = Number(bill.gstRate ?? 18);
  const gstType = bill.gstType || 'CGST_SGST';
  const taxableValue = Math.max(0, Number(bill.subtotal || 0) - Number(bill.discount || 0));
  const gstAmount = Number(bill.gstAmount || 0);
  const halfGst = Math.round((gstAmount / 2) * 100) / 100;
  const paidAmount = bill.paidAmount !== undefined ? Number(bill.paidAmount) : (bill.status === 'PAID' ? Number(bill.grandTotal || 0) : 0);
  const balanceDue = Math.max(0, Number(bill.grandTotal || 0) - paidAmount);
  const payDaysInfo = !isQuote ? getInvoicePaymentDays(bill) : null;

  const qrAmount = !isQuote && balanceDue > 0 ? balanceDue : Number(bill.grandTotal || 0);
  const qrSrc = shopProfile.upiQrImage || getDynamicUpiQrUrl(shopProfile.upiId, shopProfile.name, qrAmount, `${isQuote ? 'Quote' : 'Bill'} ${bill.id}`);

  const effectivePhone = phone || bill.customerPhone || '';
  const effectiveWhatsapp = whatsapp || bill.customerWhatsapp || effectivePhone;
  const effectiveEmail = email || bill.customerEmail || '';
  const effectiveGstin = partyGstin || bill.customerGstin || '';
  const effectiveState = partyState || bill.customerState || '';
  const effectiveAddress = partyAddress || bill.customerAddress || '';

  const saveContact = () => {
    if (onUpdateBillContact) {
      onUpdateBillContact(bill.id, {
        customerPhone: phone.trim(),
        customerWhatsapp: whatsapp.trim() || phone.trim(),
        customerEmail: email.trim(),
        customerGstin: partyGstin.trim().toUpperCase(),
        customerState: partyState.trim(),
        customerAddress: partyAddress.trim(),
      }, isQuote);
    }
    setEditingContact(false);
    onNotify?.('Party contact details bill par update ho gayi!', 'success');
  };

  const buildBillText = () => {
    const lines = bill.items
      .map((i, idx) => `${idx + 1}. ${i.name}${i.hsn ? ` [HSN ${i.hsn}]` : ''} — ${i.qty} ${i.unit || 'Pcs'} x ${formatINR(i.rate)} = ${formatINR(i.total)}`)
      .join('\n');
    const taxLines = bill.gstEnabled
      ? (gstType === 'IGST'
          ? `\nIGST (${gstRate}%): ${formatINR(gstAmount)}`
          : `\nCGST (${gstRate / 2}%): ${formatINR(halfGst)}\nSGST (${gstRate / 2}%): ${formatINR(gstAmount - halfGst)}`)
      : '';
    const docTitle = isQuote ? 'QUOTATION / ESTIMATE' : (bill.gstEnabled ? `TAX INVOICE (GST ${gstRate}%)` : 'INVOICE');
    const paySummary = !isQuote && paidAmount > 0 && balanceDue > 0
      ? `\nPaid Now: ${formatINR(paidAmount)} (${bill.paidMode || bill.paymentMode})\n*Balance Due: ${formatINR(balanceDue)}*`
      : '';
    const courierLine = bill.courierName || bill.lrNumber
      ? `\nDispatch: ${bill.courierName || ''} ${bill.lrNumber ? `(LR/Docket: ${bill.lrNumber})` : ''} ${bill.dispatchDate || ''}`.trimEnd()
      : '';

    return `*${shopProfile.name}*\n_${shopProfile.tagline}_\n${shopProfile.address}\nPh: ${shopProfile.phone}\n==============================\n*${docTitle}*\nNo: ${bill.id}\nDate: ${bill.date}\nM/s: *${bill.customerName}*${effectiveAddress ? `\nAddress: ${effectiveAddress}` : ''}${effectivePhone ? `\nMobile: ${effectivePhone}` : ''}${effectiveGstin ? `\nParty GSTIN: ${effectiveGstin}` : ''}${courierLine}\n==============================\n${lines}\n------------------------------\nSubtotal: ${formatINR(bill.subtotal)}${bill.discount > 0 ? `\nDiscount: -${formatINR(bill.discount)}` : ''}${taxLines}\n*TOTAL: ${formatINR(bill.grandTotal)}*\n(${numberToIndianWords(bill.grandTotal)})${paySummary}\nStatus: ${isQuote ? (bill.status || 'OPEN') : `${bill.status} (${bill.paymentMode})`}\n==============================${shopProfile.upiId ? `\nPay via UPI ID: *${shopProfile.upiId}*` : ''}${shopProfile.bankAccountNo ? `\nBank: ${shopProfile.bankName || ''} | A/c: ${shopProfile.bankAccountNo} | IFSC: ${shopProfile.bankIfsc || ''}` : ''}\nThank you for your business!`;
  };

  const handleWhatsApp = () => {
    if (!effectiveWhatsapp) {
      setEditingContact(true);
      onNotify?.('Pehle Party ka WhatsApp Number upar box me dalein aur Save karein.', 'info');
      return;
    }
    const res = openWhatsApp(effectiveWhatsapp, buildBillText());
    onNotify?.(res.message, res.ok ? 'info' : 'error');
  };

  const handleEmail = () => {
    if (!effectiveEmail) {
      setEditingContact(true);
      onNotify?.('Pehle Party ka Email Address upar box me dalein aur Save karein.', 'info');
      return;
    }
    openEmail(effectiveEmail, `${isQuote ? 'Quotation' : 'Invoice'} ${bill.id} from ${shopProfile.name}`, buildBillText().replace(/\*/g, '').replace(/_/g, ''));
  };

  const handleSavePDF = async () => {
    if (window.jjPlastAPI?.saveInvoicePDF) {
      setSavingPdf(true);
      const safeId = String(bill.id || 'Bill').replace(/\//g, '-');
      const res = await window.jjPlastAPI.saveInvoicePDF(`${safeId}_${bill.customerName.replace(/\s+/g, '_')}.pdf`, pageSize);
      setSavingPdf(false);
      if (res?.ok) {
        onNotify?.(`${pageSize} PDF save ho gaya!\n${res.path}`, 'success');
      } else if (!res?.cancelled) {
        onNotify?.(res?.error || 'PDF save nahi ho paya.', 'error');
      }
    } else {
      window.print();
    }
  };

  // Format numeric money cleanly for Classic Bill Book (e.g. 5,625.00)
  const fmtPlain = (v) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Second line under M/s. (Address / City + optional GSTIN / Courier)
  const msLine2Parts = [
    effectiveAddress,
    effectiveGstin ? `GSTIN: ${effectiveGstin}` : '',
    (bill.courierName || bill.lrNumber) ? `${bill.courierName || 'Dispatch'}${bill.lrNumber ? ` (LR: ${bill.lrNumber})` : ''}` : '',
  ].filter(Boolean);
  const msLine2 = msLine2Parts.join(' • ');

  return (
    <div className="print-modal-wrapper fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className={`print-sheet w-full ${pageSize === 'A5' ? 'max-w-xl print-a5' : 'max-w-3xl'} my-auto`}>
        {/* Top Action Bar (Hidden on Print / PDF) */}
        <div className="no-print mb-3 bg-white border border-amber-300 rounded-2xl p-3 space-y-2.5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-amber-800 text-xs font-extrabold">
              <LayoutTemplate className="w-4 h-4" />
              <div className="flex bg-[#FAF3DC] border border-amber-200 rounded-lg p-0.5">
                <button
                  onClick={() => setTemplateMode('classic')}
                  className={`px-2.5 py-1 rounded text-[10px] font-extrabold ${templateMode === 'classic' ? 'bg-[#2B3058] text-white' : 'text-stone-700'}`}
                >
                  JJ Bill Book
                </button>
                <button
                  onClick={() => setTemplateMode('modern')}
                  className={`px-2.5 py-1 rounded text-[10px] font-extrabold ${templateMode === 'modern' ? 'bg-amber-400 text-stone-950' : 'text-stone-700'}`}
                >
                  Modern GST
                </button>
              </div>
              <div className="flex bg-[#FAF3DC] border border-amber-200 rounded-lg p-0.5">
                {['A4', 'A5'].map((sz) => (
                  <button key={sz} onClick={() => setPageSize(sz)} className={`px-2 py-1 rounded text-[10px] font-extrabold ${pageSize === sz ? 'bg-amber-400 text-stone-950' : 'text-stone-600'}`}>{sz}</button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setEditingContact((v) => !v)} className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-stone-800 font-bold text-xs flex items-center gap-1">
                <Pencil className="w-3.5 h-3.5" /> Contact
              </button>
              <button onClick={handleSavePDF} disabled={savingPdf} className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs flex items-center gap-1.5">
                <FileDown className="w-3.5 h-3.5" /> {savingPdf ? 'Saving...' : `Save ${pageSize} PDF`}
              </button>
              <button onClick={handleWhatsApp} className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </button>
              <button onClick={handleEmail} className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Email
              </button>
              <button onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button onClick={onClose} className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700" title="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {editingContact && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-amber-200">
              <div className="sm:col-span-3 relative">
                <Phone className="w-3.5 h-3.5 text-sky-600 absolute left-2.5 top-2.5" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="sm:col-span-3 relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600 absolute left-2.5 top-2.5" />
                <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp Number" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="sm:col-span-3 relative">
                <Mail className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-2.5" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="sm:col-span-3 relative">
                <Building2 className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-2.5" />
                <input value={partyGstin} onChange={(e) => setPartyGstin(e.target.value)} placeholder="Party GSTIN" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2 py-1.5 text-xs text-stone-900 font-mono uppercase outline-none" />
              </div>
              <div className="sm:col-span-5">
                <input value={partyAddress} onChange={(e) => setPartyAddress(e.target.value)} placeholder="Party Address / City (M/s. Line 2)" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="sm:col-span-4">
                <input value={partyState} onChange={(e) => setPartyState(e.target.value)} placeholder="State (e.g. MP 23)" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <button onClick={saveContact} className="sm:col-span-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1">
                <Check className="w-3.5 h-3.5" /> Save Contact
              </button>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* TEMPLATE 1: CLASSIC JJ PLAST WORKS BILL BOOK (EXACT DESIGN)  */}
        {/* ============================================================ */}
        {templateMode === 'classic' ? (
          <div className="print-sheet bg-white text-[#2B3058] rounded-xl overflow-hidden shadow-2xl p-4 sm:p-5">
            <div className="border-2 border-[#2B3058] flex flex-col">
              {/* Top MSME + WhatsApp Row */}
              <div className="flex items-center justify-between px-4 pt-2.5 pb-1 text-[11px] sm:text-xs font-extrabold text-[#2B3058]">
                <span>{shopProfile.msmeRegNo ? `MSME Regn No. ${shopProfile.msmeRegNo}` : (shopProfile.gstin ? `GSTIN: ${shopProfile.gstin}` : '')}</span>
                <span className="inline-flex items-center gap-1.5 font-black text-xs sm:text-sm">
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#2B3058] text-white">
                    <Phone className="w-2.5 h-2.5" />
                  </span>
                  {shopProfile.whatsapp || shopProfile.phone}
                </span>
              </div>

              {/* Center INVOICE Heading */}
              <div className="text-center -mt-1">
                <span className="inline-block text-sm sm:text-base font-black tracking-widest uppercase border-b-2 border-[#2B3058] pb-0.5 text-[#2B3058]">
                  {isQuote ? 'QUOTATION / ESTIMATE' : (bill.gstEnabled ? 'TAX INVOICE' : 'INVOICE')}
                </span>
              </div>

              {/* Logo + Brand Name */}
              <div className="flex items-center justify-center gap-3 px-4 pt-1.5 pb-1">
                {shopProfile.billLogoImage ? (
                  <img src={shopProfile.billLogoImage} alt="JJ Logo" className="h-12 sm:h-14 w-auto object-contain shrink-0" />
                ) : (
                  <JJClassicMark className="w-12 h-10 sm:w-14 sm:h-11 shrink-0" />
                )}
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#2B3058] leading-none">
                  {shopProfile.name}
                </h1>
              </div>

              {/* Navy Pill Address Bar */}
              <div className="px-4 pt-1.5 flex justify-center">
                <div className="bg-[#2B3058] text-white text-[10px] sm:text-xs font-bold px-5 py-1.5 rounded-full text-center tracking-wide">
                  {shopProfile.address}
                </div>
              </div>

              {/* Tagline */}
              <p className="text-center text-xs sm:text-sm font-bold text-[#2B3058] px-4 pt-1 pb-2">
                {shopProfile.tagline}
              </p>

              {/* Bill No. (Red) & Date Box */}
              <div className="flex items-center justify-between px-4 pb-2.5 gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm sm:text-base font-black text-[#2B3058]">No.:</span>
                  <span className="text-base sm:text-lg font-black text-red-600 font-mono tracking-wide">{bill.id}</span>
                </div>
                <div className="inline-flex items-stretch border-2 border-[#2B3058] rounded-lg overflow-hidden text-xs sm:text-sm">
                  <span className="bg-[#2B3058] text-white font-extrabold px-3 py-1 flex items-center">Date</span>
                  <span className="bg-white text-stone-900 font-bold px-3.5 py-1 font-mono tracking-wider">
                    {formatBillBookDate(bill.date)}
                  </span>
                </div>
              </div>

              {/* M/s. Party Lines */}
              <div className="px-4 pb-3 space-y-2 text-xs sm:text-sm">
                <div className="flex items-end gap-2">
                  <span className="font-extrabold text-[#2B3058] shrink-0">M/s.</span>
                  <div className="flex-1 border-b border-[#2B3058] pb-0.5 font-bold text-stone-900 uppercase tracking-wide">
                    {bill.customerName}
                  </div>
                </div>
                <div className="border-b border-[#2B3058] pb-0.5 min-h-[22px] font-semibold text-stone-800 uppercase tracking-wide pl-9">
                  {msLine2 || (effectivePhone ? `Ph: ${effectivePhone}` : '\u00A0')}
                </div>
              </div>

              {/* 4-Column Classic Bill Table with Watermark */}
              <div className="relative border-t-2 border-b-2 border-[#2B3058] flex flex-col">
                {/* Center Faint Watermark */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden pt-8">
                  {shopProfile.billLogoImage ? (
                    <img src={shopProfile.billLogoImage} alt="" className="w-44 h-44 object-contain opacity-[0.09]" />
                  ) : (
                    <JJClassicMark className="w-48 h-36" opacity={0.08} />
                  )}
                </div>

                {/* Navy Table Header */}
                <div className="grid grid-cols-12 bg-[#2B3058] text-white text-[11px] sm:text-xs font-extrabold tracking-wider uppercase text-center relative z-10">
                  <div className="col-span-2 py-2 border-r border-white/30">QTY.</div>
                  <div className="col-span-6 py-2 border-r border-white/30">PARTICULARS</div>
                  <div className="col-span-2 py-2 border-r border-white/30">RATE</div>
                  <div className="col-span-2 py-2">AMOUNT</div>
                </div>

                {/* Tall Column Body */}
                <div className={`grid grid-cols-12 relative z-10 ${pageSize === 'A5' ? 'min-h-[210px]' : 'min-h-[330px]'}`}>
                  {/* QTY Column */}
                  <div className="col-span-2 border-r-2 border-[#2B3058] py-2.5 px-2 space-y-2.5 text-center text-xs sm:text-sm font-bold text-stone-900">
                    {bill.items.map((item, idx) => (
                      <div key={idx} className="leading-snug">{item.qty}</div>
                    ))}
                  </div>

                  {/* PARTICULARS Column */}
                  <div className="col-span-6 border-r-2 border-[#2B3058] py-2.5 px-3 space-y-2.5 text-xs sm:text-sm font-bold text-stone-900">
                    {bill.items.map((item, idx) => (
                      <div key={idx} className="leading-snug">
                        <span>{item.name}</span>
                        {bill.gstEnabled && item.hsn && (
                          <span className="text-[10px] font-mono text-stone-500 ml-1.5">[HSN {item.hsn}]</span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* RATE Column */}
                  <div className="col-span-2 border-r-2 border-[#2B3058] py-2.5 px-2 space-y-2.5 text-right text-xs sm:text-sm font-bold text-stone-900 font-mono">
                    {bill.items.map((item, idx) => (
                      <div key={idx} className="leading-snug">{fmtPlain(item.rate)}</div>
                    ))}
                  </div>

                  {/* AMOUNT Column */}
                  <div className="col-span-2 py-2.5 px-2 space-y-2.5 text-right text-xs sm:text-sm font-bold text-stone-900 font-mono">
                    {bill.items.map((item, idx) => (
                      <div key={idx} className="leading-snug">{fmtPlain(item.total)}</div>
                    ))}
                  </div>
                </div>

                {/* Optional Discount / GST Breakdown Rows (cleanly aligned inside right 4 cols) */}
                {(Number(bill.discount || 0) > 0 || bill.gstEnabled) && (
                  <div className="grid grid-cols-12 border-t border-[#2B3058]/40 text-xs font-bold relative z-10 bg-white/80">
                    <div className="col-span-8 border-r-2 border-[#2B3058] px-3 py-1 text-[10px] text-stone-600 flex items-center">
                      {bill.gstEnabled && shopProfile.gstin ? `Shop GSTIN: ${shopProfile.gstin}` : ''}
                    </div>
                    <div className="col-span-4 divide-y divide-[#2B3058]/25">
                      {Number(bill.discount || 0) > 0 && (
                        <div className="grid grid-cols-2 px-2 py-1 text-red-700">
                          <span className="text-right pr-2">Discount</span>
                          <span className="text-right font-mono">-{fmtPlain(bill.discount)}</span>
                        </div>
                      )}
                      {bill.gstEnabled && gstType === 'IGST' && (
                        <div className="grid grid-cols-2 px-2 py-1 text-[#2B3058]">
                          <span className="text-right pr-2">IGST {gstRate}%</span>
                          <span className="text-right font-mono">{fmtPlain(gstAmount)}</span>
                        </div>
                      )}
                      {bill.gstEnabled && gstType !== 'IGST' && (
                        <>
                          <div className="grid grid-cols-2 px-2 py-1 text-[#2B3058]">
                            <span className="text-right pr-2">CGST {gstRate / 2}%</span>
                            <span className="text-right font-mono">{fmtPlain(halfGst)}</span>
                          </div>
                          <div className="grid grid-cols-2 px-2 py-1 text-[#2B3058]">
                            <span className="text-right pr-2">SGST {gstRate / 2}%</span>
                            <span className="text-right font-mono">{fmtPlain(gstAmount - halfGst)}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* TOTAL Row */}
                <div className="grid grid-cols-12 border-t-2 border-[#2B3058] relative z-10 bg-white">
                  <div className="col-span-8 border-r-2 border-[#2B3058] px-3 py-1.5 flex items-center justify-between text-[11px] text-stone-600">
                    <span>
                      {!isQuote && paidAmount > 0 && balanceDue > 0
                        ? `Paid: ${formatINR(paidAmount)} • Balance Due: ${formatINR(balanceDue)}`
                        : (bill.customNote ? bill.customNote.slice(0, 75) : '')}
                    </span>
                  </div>
                  <div className="col-span-2 border-r-2 border-[#2B3058] py-1.5 px-2 text-center text-xs sm:text-sm font-black tracking-wider text-[#2B3058]">
                    TOTAL
                  </div>
                  <div className="col-span-2 py-1.5 px-2 text-right text-sm sm:text-base font-black text-stone-950 font-mono">
                    {fmtPlain(bill.grandTotal)}
                  </div>
                </div>
              </div>

              {/* Bottom Footer: Left UPI QR Box | Right Words + Bank Details + Signature */}
              <div className="grid grid-cols-12 items-stretch">
                {/* Left QR Box */}
                <div className="col-span-4 sm:col-span-3 border-r-2 border-[#2B3058] p-2.5 flex flex-col items-center justify-center text-center">
                  {qrSrc ? (
                    <img src={qrSrc} alt="Scan QR" className="w-24 h-24 sm:w-28 sm:h-28 object-contain" />
                  ) : (
                    <div className="w-24 h-24 bg-slate-100 flex items-center justify-center text-[#2B3058]">
                      <QrCode className="w-12 h-12" />
                    </div>
                  )}
                  <p className="text-[9px] sm:text-[10px] font-black text-[#2B3058] mt-1 leading-tight">
                    Scan This QR For Payment
                  </p>
                </div>

                {/* Right Words + Bank + Signature */}
                <div className="col-span-8 sm:col-span-9 p-3 flex flex-col justify-between gap-2.5">
                  {/* Rupees in words */}
                  <div className="space-y-1 text-xs">
                    <div className="flex items-end gap-1.5">
                      <span className="font-bold text-[#2B3058] shrink-0">Rupees (in words):</span>
                      <span className="flex-1 border-b border-dotted border-[#2B3058] pb-0.5 font-bold text-stone-900">
                        {numberToIndianWords(bill.grandTotal)}
                      </span>
                    </div>
                    <div className="border-b border-dotted border-[#2B3058] h-3" />
                  </div>

                  {/* Bank Details + Signature */}
                  <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
                    <div className="text-[11px] sm:text-xs text-[#2B3058] leading-snug">
                      <p className="font-black">Bank details -</p>
                      <p className="font-bold">{shopProfile.bankName || 'AU Small Finance Bank, Jabalpur'}</p>
                      <p className="font-bold">A/c No. {shopProfile.bankAccountNo || '2302232752160154'}</p>
                      <p className="font-bold">IFS CODE - {shopProfile.bankIfsc || 'AUBL0002327'}</p>
                    </div>

                    <div className="text-center min-w-[130px] flex flex-col items-center">
                      {shopProfile.stampImage ? (
                        <img src={shopProfile.stampImage} alt="Signature" className="h-12 max-w-[130px] object-contain mb-0.5" />
                      ) : (
                        <div className="h-9" />
                      )}
                      <div className="w-full border-t border-[#2B3058] pt-0.5 text-[11px] font-extrabold text-[#2B3058]">
                        Signature
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ============================================================ */
          /* TEMPLATE 2: MODERN IVORY-YELLOW GST TAX INVOICE              */
          /* ============================================================ */
          <div className="print-sheet bg-white text-stone-900 rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-400">
            {/* Ivory-Gold Header */}
            <div className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 text-stone-950 p-5 flex flex-wrap justify-between items-start gap-4 border-b-4 border-stone-900">
              <div className="space-y-1">
                <h1 className="text-2xl font-black tracking-wide text-stone-950">{shopProfile.name}</h1>
                <p className="text-xs text-stone-800 font-bold">{shopProfile.tagline}</p>
                <p className="text-[11px] text-stone-800 pt-0.5 max-w-sm flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-stone-900 shrink-0 mt-0.5" />
                  <span>{shopProfile.address}</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-900 font-semibold pt-0.5">
                  <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {shopProfile.phone}</span>
                  {shopProfile.whatsapp && <span className="inline-flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {shopProfile.whatsapp}</span>}
                  <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {shopProfile.email}</span>
                </div>
                {shopProfile.gstin && <p className="text-[10px] text-stone-800 font-mono font-semibold">GSTIN: {shopProfile.gstin} • State: {shopProfile.state || 'Madhya Pradesh (23)'}</p>}
              </div>

              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-full bg-stone-900 text-amber-300 text-[11px] font-black tracking-wider">
                  {isQuote ? 'QUOTATION / ESTIMATE' : (bill.gstEnabled ? `TAX INVOICE (${gstRate}% GST)` : 'CASH / CREDIT BILL')}
                </span>
                <p className="text-sm font-mono font-black text-stone-950 mt-2">{bill.id}</p>
                <p className="text-xs text-stone-800 font-semibold mt-0.5">Date: {bill.date}</p>
                {!isQuote && (
                  <div className="mt-1.5 flex flex-col items-end gap-1">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      bill.status === 'PAID'
                        ? 'bg-emerald-700 text-white'
                        : bill.status === 'PARTIAL'
                          ? 'bg-sky-700 text-white'
                          : 'bg-stone-900 text-amber-300'
                    }`}>
                      <CheckCircle2 className="w-3 h-3" /> {bill.status} ({bill.paymentMode})
                    </span>
                    {payDaysInfo && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-stone-800">
                        <Clock className="w-3 h-3" /> {payDaysInfo.label}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Billed To + Courier Info */}
            <div className="p-5 bg-[#FFFDF5] border-b border-amber-200 flex flex-wrap justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[10px] uppercase tracking-wider font-bold text-stone-500">{isQuote ? 'Quotation For (Party)' : 'Billed To (Party)'}</p>
                <p className="text-base font-extrabold text-stone-900">{bill.customerName}</p>
                {effectiveAddress && <p className="text-xs text-stone-700">{effectiveAddress}</p>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-700">
                  {effectivePhone && <span className="inline-flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-sky-600" /> {effectivePhone}</span>}
                  {effectiveWhatsapp && <span className="inline-flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> {effectiveWhatsapp}</span>}
                  {effectiveEmail && <span className="inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-amber-600" /> {effectiveEmail}</span>}
                </div>
                <div className="flex flex-wrap gap-x-4 text-[11px] text-stone-600">
                  {effectiveGstin && <span className="font-mono font-semibold">Party GSTIN: {effectiveGstin}</span>}
                  {effectiveState && <span>State: {effectiveState}</span>}
                </div>
                {(bill.courierName || bill.lrNumber || bill.dispatchDate) && (
                  <p className="text-[11px] text-amber-900 bg-amber-100/80 border border-amber-300 rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5 mt-1 font-semibold">
                    <Truck className="w-3.5 h-3.5 text-amber-700" />
                    {bill.courierName || 'Dispatch'} {bill.lrNumber ? `• LR/Docket: ${bill.lrNumber}` : ''} {bill.dispatchDate ? `• ${bill.dispatchDate}` : ''}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider font-bold text-stone-500">{isQuote ? 'Estimated Total' : 'Total Payable'}</p>
                <p className="text-2xl font-black text-stone-900 mt-0.5">{formatINR(bill.grandTotal)}</p>
                {!isQuote && balanceDue > 0 && paidAmount > 0 && (
                  <p className="text-[11px] font-bold text-amber-800 mt-0.5">Paid: {formatINR(paidAmount)} • Due: {formatINR(balanceDue)}</p>
                )}
              </div>
            </div>

            {/* Items Table */}
            <div className="p-5">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-900 text-amber-300">
                    <th className="py-2.5 px-2.5 rounded-l-lg">#</th>
                    <th className="py-2.5 px-2.5">Item Description</th>
                    <th className="py-2.5 px-2 text-center">HSN</th>
                    <th className="py-2.5 px-2 text-center">Qty</th>
                    <th className="py-2.5 px-2.5 text-right">Rate (₹)</th>
                    <th className="py-2.5 px-2.5 text-right rounded-r-lg">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100">
                  {bill.items.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? 'bg-[#FFFDF5]' : ''}>
                      <td className="py-2.5 px-2.5 text-stone-500 font-semibold">{idx + 1}</td>
                      <td className="py-2.5 px-2.5 font-bold text-stone-900">{item.name}</td>
                      <td className="py-2.5 px-2 text-center font-mono text-[11px] text-stone-600">{item.hsn || '—'}</td>
                      <td className="py-2.5 px-2 text-center font-semibold text-stone-700">{item.qty} {item.unit || ''}</td>
                      <td className="py-2.5 px-2.5 text-right text-stone-700">{formatINR(item.rate)}</td>
                      <td className="py-2.5 px-2.5 text-right font-extrabold text-stone-900">{formatINR(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Summary + UPI QR + Bank Details */}
              <div className="mt-5 pt-4 border-t-2 border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3.5 bg-[#FFFDF5] border-2 border-amber-300 rounded-xl p-3">
                    {qrSrc ? (
                      <img src={qrSrc} alt="UPI QR Code" className="w-20 h-20 rounded-lg border border-amber-300 bg-white p-1 object-contain" />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700"><QrCode className="w-9 h-9" /></div>
                    )}
                    <div>
                      <p className="text-xs font-black text-stone-900 uppercase">Scan &amp; Pay via UPI</p>
                      <p className="text-[11px] text-stone-600 mt-0.5">PhonePe / GPay / Paytm</p>
                      {shopProfile.upiId && <p className="text-xs font-mono font-bold text-stone-950 mt-1 bg-amber-200 px-2 py-0.5 rounded inline-block">{shopProfile.upiId}</p>}
                    </div>
                  </div>
                  <div className="bg-[#FAF3DC] rounded-xl p-2.5 text-[11px] text-stone-800 space-y-1">
                    <div>
                      <span className="font-bold text-stone-500 uppercase text-[9px] block">Amount in Words</span>
                      <span className="font-bold text-stone-900">{numberToIndianWords(bill.grandTotal)}</span>
                    </div>
                    {shopProfile.bankAccountNo && (
                      <p className="text-[10px] text-stone-700 pt-1 border-t border-amber-200">
                        <strong>Bank:</strong> {shopProfile.bankName} • <strong>A/c:</strong> {shopProfile.bankAccountNo} • <strong>IFSC:</strong> {shopProfile.bankIfsc}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-stone-600"><span>Subtotal</span><span className="font-bold text-stone-900">{formatINR(bill.subtotal)}</span></div>
                  {Number(bill.discount || 0) > 0 && (
                    <div className="flex justify-between text-red-600"><span>Discount / Chhoot</span><span className="font-bold">-{formatINR(bill.discount)}</span></div>
                  )}
                  {bill.gstEnabled && (
                    <>
                      <div className="flex justify-between text-stone-600"><span>Taxable Value</span><span className="font-bold text-stone-900">{formatINR(taxableValue)}</span></div>
                      {gstType === 'IGST' ? (
                        <div className="flex justify-between text-stone-600"><span>IGST ({gstRate}%)</span><span className="font-bold text-stone-900">{formatINR(gstAmount)}</span></div>
                      ) : (
                        <>
                          <div className="flex justify-between text-stone-600"><span>CGST ({gstRate / 2}%)</span><span className="font-bold text-stone-900">{formatINR(halfGst)}</span></div>
                          <div className="flex justify-between text-stone-600"><span>SGST ({gstRate / 2}%)</span><span className="font-bold text-stone-900">{formatINR(Math.round((gstAmount - halfGst) * 100) / 100)}</span></div>
                        </>
                      )}
                    </>
                  )}
                  <div className="flex justify-between items-center pt-2.5 mt-2 border-t-2 border-stone-900">
                    <span className="text-sm font-black text-stone-900">GRAND TOTAL</span>
                    <span className="text-xl font-black text-stone-950 bg-amber-300 px-3 py-1 rounded-lg">{formatINR(bill.grandTotal)}</span>
                  </div>
                  {!isQuote && paidAmount > 0 && balanceDue > 0 && (
                    <div className="pt-2 space-y-1 text-[11px] border-t border-amber-200">
                      <div className="flex justify-between text-emerald-700 font-bold"><span>Paid Now ({bill.paidMode || bill.paymentMode})</span><span>{formatINR(paidAmount)}</span></div>
                      <div className="flex justify-between text-red-600 font-extrabold"><span>Balance Due (Khata)</span><span>{formatINR(balanceDue)}</span></div>
                    </div>
                  )}
                </div>
              </div>

              {/* Terms + Digital Stamp / Signature */}
              <div className="mt-5 pt-4 border-t border-amber-200 flex justify-between items-end gap-4 text-[11px] text-stone-600">
                <div className="space-y-0.5 max-w-md">
                  <p className="font-bold text-stone-800">Notes / Terms &amp; Conditions:</p>
                  <p className="whitespace-pre-line">{bill.customNote || shopProfile.defaultBillNote || '1. Goods once sold will be adjusted via Credit Note only. 2. Subject to Jabalpur Jurisdiction.'}</p>
                </div>
                <div className="text-right shrink-0 flex flex-col items-end">
                  {shopProfile.stampImage && (
                    <img src={shopProfile.stampImage} alt="Stamp / Sign" className="h-14 max-w-[140px] object-contain mb-1" />
                  )}
                  <p className="font-bold text-stone-900">{shopProfile.adminName}</p>
                  <p className="text-[10px]">Authorized Signatory • {shopProfile.name}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
