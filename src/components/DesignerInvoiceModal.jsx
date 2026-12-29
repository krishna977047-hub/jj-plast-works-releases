import React, { useEffect, useState } from 'react';
import {
  X, Printer, MessageCircle, Mail, Phone, MapPin, QrCode, CheckCircle2,
  Sparkles, Pencil, Check, FileDown, Building2,
} from 'lucide-react';
import { formatINR, openWhatsApp, openEmail, getDynamicUpiQrUrl, numberToIndianWords } from '../utils/format';

export default function DesignerInvoiceModal({ bill, shopProfile, onClose, onUpdateBillContact, onNotify }) {
  const [editingContact, setEditingContact] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [partyGstin, setPartyGstin] = useState('');
  const [partyState, setPartyState] = useState('');
  const [savingPdf, setSavingPdf] = useState(false);

  useEffect(() => {
    if (bill) {
      setPhone(bill.customerPhone || '');
      setWhatsapp(bill.customerWhatsapp || bill.customerPhone || '');
      setEmail(bill.customerEmail || '');
      setPartyGstin(bill.customerGstin || '');
      setPartyState(bill.customerState || 'Madhya Pradesh (23)');
      setEditingContact(false);
    }
  }, [bill]);

  if (!bill) return null;

  const isQuote = Boolean(bill.isQuotation);
  const gstRate = Number(bill.gstRate ?? 18);
  const gstType = bill.gstType || 'CGST_SGST';
  const taxableValue = Math.max(0, Number(bill.subtotal || 0) - Number(bill.discount || 0));
  const gstAmount = Number(bill.gstAmount || 0);
  const halfGst = Math.round((gstAmount / 2) * 100) / 100;
  const paidAmount = bill.paidAmount !== undefined ? Number(bill.paidAmount) : (bill.status === 'PAID' ? Number(bill.grandTotal || 0) : 0);
  const balanceDue = Math.max(0, Number(bill.grandTotal || 0) - paidAmount);

  const qrAmount = !isQuote && balanceDue > 0 ? balanceDue : Number(bill.grandTotal || 0);
  const qrSrc = shopProfile.upiQrImage || getDynamicUpiQrUrl(shopProfile.upiId, shopProfile.name, qrAmount, `${isQuote ? 'Quote' : 'Bill'} ${bill.id}`);

  const effectivePhone = phone || bill.customerPhone || '';
  const effectiveWhatsapp = whatsapp || bill.customerWhatsapp || effectivePhone;
  const effectiveEmail = email || bill.customerEmail || '';
  const effectiveGstin = partyGstin || bill.customerGstin || '';
  const effectiveState = partyState || bill.customerState || '';

  const saveContact = () => {
    if (onUpdateBillContact) {
      onUpdateBillContact(bill.id, {
        customerPhone: phone.trim(),
        customerWhatsapp: whatsapp.trim() || phone.trim(),
        customerEmail: email.trim(),
        customerGstin: partyGstin.trim().toUpperCase(),
        customerState: partyState.trim(),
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
    const docTitle = isQuote ? 'QUOTATION / ESTIMATE' : (bill.gstEnabled ? `TAX INVOICE (GST ${gstRate}%)` : 'CASH / CREDIT BILL');
    const paySummary = !isQuote && paidAmount > 0 && balanceDue > 0
      ? `\nPaid Now: ${formatINR(paidAmount)} (${bill.paidMode || bill.paymentMode})\n*Balance Due: ${formatINR(balanceDue)}*`
      : '';

    return `*${shopProfile.name}*\n_${shopProfile.tagline}_\n${shopProfile.address}\nPh: ${shopProfile.phone}\n==============================\n*${docTitle}*\nNo: ${bill.id}\nDate: ${bill.date}\nParty: *${bill.customerName}*${effectivePhone ? `\nMobile: ${effectivePhone}` : ''}${effectiveGstin ? `\nParty GSTIN: ${effectiveGstin}` : ''}\n==============================\n${lines}\n------------------------------\nSubtotal: ${formatINR(bill.subtotal)}${bill.discount > 0 ? `\nDiscount: -${formatINR(bill.discount)}` : ''}${taxLines}\n*GRAND TOTAL: ${formatINR(bill.grandTotal)}*\n(${numberToIndianWords(bill.grandTotal)})${paySummary}\nStatus: ${isQuote ? (bill.status || 'OPEN') : `${bill.status} (${bill.paymentMode})`}\n==============================${shopProfile.upiId ? `\nPay via UPI ID: *${shopProfile.upiId}*` : ''}\nThank you for your business!`;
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
      const res = await window.jjPlastAPI.saveInvoicePDF(`${safeId}_${bill.customerName.replace(/\s+/g, '_')}.pdf`);
      setSavingPdf(false);
      if (res?.ok) {
        onNotify?.(`PDF save ho gaya!\n${res.path}`, 'success');
      } else if (!res?.cancelled) {
        onNotify?.(res?.error || 'PDF save nahi ho paya.', 'error');
      }
    } else {
      window.print();
    }
  };

  return (
    <div className="print-modal-wrapper fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="print-sheet w-full max-w-3xl my-auto">
        <div className="no-print mb-3 bg-[#141923] border border-yellow-400/40 rounded-2xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-yellow-400 text-xs font-bold">
              <Sparkles className="w-4 h-4" /> {isQuote ? 'Quotation / Estimate Ready' : 'Designer Tax Invoice Ready'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setEditingContact((v) => !v)} className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-yellow-300 font-bold text-xs flex items-center gap-1.5">
                <Pencil className="w-3.5 h-3.5" /> {editingContact ? 'Hide Edit' : 'Edit Party Contact'}
              </button>
              <button onClick={handleSavePDF} disabled={savingPdf} className="px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-extrabold text-xs flex items-center gap-1.5">
                <FileDown className="w-4 h-4" /> {savingPdf ? 'Saving...' : 'Save A4 PDF'}
              </button>
              <button onClick={handleWhatsApp} className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </button>
              <button onClick={handleEmail} className="px-3 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs flex items-center gap-1.5">
                <Mail className="w-4 h-4" /> Email
              </button>
              <button onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
                <Printer className="w-4 h-4" /> Print
              </button>
              <button onClick={onClose} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {editingContact && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-800">
              <div className="sm:col-span-3 relative">
                <Phone className="w-3.5 h-3.5 text-sky-400 absolute left-2.5 top-2.5" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number" className="w-full bg-[#0D1017] border border-slate-700 focus:border-yellow-400 rounded-xl pl-8 pr-2 py-2 text-xs text-white outline-none" />
              </div>
              <div className="sm:col-span-3 relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-2.5 top-2.5" />
                <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp Number" className="w-full bg-[#0D1017] border border-slate-700 focus:border-emerald-400 rounded-xl pl-8 pr-2 py-2 text-xs text-white outline-none" />
              </div>
              <div className="sm:col-span-3 relative">
                <Mail className="w-3.5 h-3.5 text-yellow-400 absolute left-2.5 top-2.5" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full bg-[#0D1017] border border-slate-700 focus:border-yellow-400 rounded-xl pl-8 pr-2 py-2 text-xs text-white outline-none" />
              </div>
              <div className="sm:col-span-3 relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input value={partyGstin} onChange={(e) => setPartyGstin(e.target.value)} placeholder="Party GSTIN" className="w-full bg-[#0D1017] border border-slate-700 focus:border-yellow-400 rounded-xl pl-8 pr-2 py-2 text-xs text-white font-mono uppercase outline-none" />
              </div>
              <div className="sm:col-span-9">
                <input value={partyState} onChange={(e) => setPartyState(e.target.value)} placeholder="Party State (e.g. Madhya Pradesh (23))" className="w-full bg-[#0D1017] border border-slate-700 focus:border-yellow-400 rounded-xl px-3 py-2 text-xs text-white outline-none" />
              </div>
              <button onClick={saveContact} className="sm:col-span-3 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center justify-center gap-1">
                <Check className="w-3.5 h-3.5" /> Save Contact
              </button>
            </div>
          )}
        </div>

        <div className="print-sheet bg-white text-slate-900 rounded-2xl overflow-hidden shadow-2xl border-2 border-yellow-400">
          {/* Header */}
          <div className="bg-[#0D1017] text-white p-6 flex flex-wrap justify-between items-start gap-4 border-b-4 border-yellow-400">
            <div className="space-y-1">
              <h1 className="text-2xl font-black tracking-wide text-yellow-400">{shopProfile.name}</h1>
              <p className="text-xs text-slate-300 font-medium">{shopProfile.tagline}</p>
              <p className="text-[11px] text-slate-400 pt-1 max-w-sm flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
                <span>{shopProfile.address}</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300 pt-0.5">
                <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3 text-sky-400" /> <span className="text-yellow-300 font-semibold">{shopProfile.phone}</span></span>
                {shopProfile.whatsapp && <span className="inline-flex items-center gap-1"><MessageCircle className="w-3 h-3 text-emerald-400" /> {shopProfile.whatsapp}</span>}
                <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3 text-yellow-400" /> {shopProfile.email}</span>
              </div>
              {shopProfile.gstin && <p className="text-[10px] text-slate-400 font-mono">GSTIN: {shopProfile.gstin} • State: {shopProfile.state || 'Madhya Pradesh (23)'}</p>}
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded-full bg-yellow-400 text-black text-[11px] font-black tracking-wider">
                {isQuote ? 'QUOTATION / ESTIMATE' : (bill.gstEnabled ? `TAX INVOICE (${gstRate}% GST)` : 'CASH / CREDIT BILL')}
              </span>
              <p className="text-sm font-mono font-bold text-yellow-300 mt-2">{bill.id}</p>
              <p className="text-xs text-slate-300 mt-0.5">Date: {bill.date}</p>
              {!isQuote && (
                <span className={`inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  bill.status === 'PAID'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : bill.status === 'PARTIAL'
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'bg-yellow-500/20 text-yellow-300'
                }`}>
                  <CheckCircle2 className="w-3 h-3" /> {bill.status} ({bill.paymentMode})
                </span>
              )}
            </div>
          </div>

          {/* Billed To */}
          <div className="p-5 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">{isQuote ? 'Quotation For (Party)' : 'Billed To (Party)'}</p>
              <p className="text-base font-extrabold text-slate-900">{bill.customerName}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
                {effectivePhone && <span className="inline-flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-sky-600" /> {effectivePhone}</span>}
                {effectiveWhatsapp && <span className="inline-flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> {effectiveWhatsapp}</span>}
                {effectiveEmail && <span className="inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-amber-600" /> {effectiveEmail}</span>}
              </div>
              <div className="flex flex-wrap gap-x-4 text-[11px] text-slate-600">
                {effectiveGstin && <span className="font-mono font-semibold">Party GSTIN: {effectiveGstin}</span>}
                {effectiveState && <span>State: {effectiveState}</span>}
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">{isQuote ? 'Estimated Total' : 'Total Payable'}</p>
              <p className="text-2xl font-black text-slate-900 mt-0.5">{formatINR(bill.grandTotal)}</p>
              {!isQuote && balanceDue > 0 && paidAmount > 0 && (
                <p className="text-[11px] font-bold text-amber-700 mt-0.5">Paid: {formatINR(paidAmount)} • Due: {formatINR(balanceDue)}</p>
              )}
            </div>
          </div>

          {/* Items Table with HSN */}
          <div className="p-6">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-yellow-400">
                  <th className="py-2.5 px-2.5 rounded-l-lg">#</th>
                  <th className="py-2.5 px-2.5">Item Description</th>
                  <th className="py-2.5 px-2 text-center">HSN</th>
                  <th className="py-2.5 px-2 text-center">Qty</th>
                  <th className="py-2.5 px-2.5 text-right">Rate (₹)</th>
                  <th className="py-2.5 px-2.5 text-right rounded-r-lg">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {bill.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-2.5 text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="py-2.5 px-2.5 font-bold text-slate-800">{item.name}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-[11px] text-slate-600">{item.hsn || '—'}</td>
                    <td className="py-2.5 px-2 text-center font-semibold text-slate-700">{item.qty} {item.unit || ''}</td>
                    <td className="py-2.5 px-2.5 text-right text-slate-700">{formatINR(item.rate)}</td>
                    <td className="py-2.5 px-2.5 text-right font-extrabold text-slate-900">{formatINR(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Bottom Summary + UPI QR */}
            <div className="mt-6 pt-5 border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
              <div className="space-y-3">
                <div className="flex items-center gap-4 bg-yellow-50 border-2 border-yellow-400/70 rounded-xl p-3.5">
                  {qrSrc ? (
                    <img src={qrSrc} alt="UPI QR Code" className="w-24 h-24 rounded-lg border border-slate-300 bg-white p-1 object-contain" />
                  ) : (
                    <div className="w-24 h-24 rounded-lg bg-slate-200 flex items-center justify-center text-slate-500"><QrCode className="w-10 h-10" /></div>
                  )}
                  <div>
                    <p className="text-xs font-black text-slate-900 uppercase">Scan &amp; Pay via UPI</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">PhonePe / GPay / Paytm</p>
                    {shopProfile.upiId && <p className="text-xs font-mono font-bold text-slate-900 mt-1.5 bg-yellow-200/70 px-2 py-0.5 rounded inline-block">{shopProfile.upiId}</p>}
                  </div>
                </div>
                <div className="bg-slate-100 rounded-xl p-2.5 text-[11px] text-slate-700">
                  <span className="font-bold text-slate-500 uppercase text-[9px] block">Amount in Words</span>
                  <span className="font-bold text-slate-900">{numberToIndianWords(bill.grandTotal)}</span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="font-bold text-slate-900">{formatINR(bill.subtotal)}</span></div>
                {Number(bill.discount || 0) > 0 && (
                  <div className="flex justify-between text-red-600"><span>Discount / Chhoot</span><span className="font-bold">-{formatINR(bill.discount)}</span></div>
                )}
                {bill.gstEnabled && (
                  <>
                    <div className="flex justify-between text-slate-600"><span>Taxable Value</span><span className="font-bold text-slate-900">{formatINR(taxableValue)}</span></div>
                    {gstType === 'IGST' ? (
                      <div className="flex justify-between text-slate-600"><span>IGST ({gstRate}%)</span><span className="font-bold text-slate-900">{formatINR(gstAmount)}</span></div>
                    ) : (
                      <>
                        <div className="flex justify-between text-slate-600"><span>CGST ({gstRate / 2}%)</span><span className="font-bold text-slate-900">{formatINR(halfGst)}</span></div>
                        <div className="flex justify-between text-slate-600"><span>SGST ({gstRate / 2}%)</span><span className="font-bold text-slate-900">{formatINR(Math.round((gstAmount - halfGst) * 100) / 100)}</span></div>
                      </>
                    )}
                  </>
                )}
                <div className="flex justify-between items-center pt-2.5 mt-2 border-t-2 border-slate-900">
                  <span className="text-sm font-black text-slate-900">GRAND TOTAL</span>
                  <span className="text-xl font-black text-slate-900 bg-yellow-300 px-3 py-1 rounded-lg">{formatINR(bill.grandTotal)}</span>
                </div>
                {!isQuote && paidAmount > 0 && balanceDue > 0 && (
                  <div className="pt-2 space-y-1 text-[11px] border-t border-slate-200">
                    <div className="flex justify-between text-emerald-700 font-bold"><span>Paid Now ({bill.paidMode || bill.paymentMode})</span><span>{formatINR(paidAmount)}</span></div>
                    <div className="flex justify-between text-red-600 font-extrabold"><span>Balance Due (Khata)</span><span>{formatINR(balanceDue)}</span></div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex justify-between items-end text-[11px] text-slate-500">
              <div className="space-y-0.5">
                <p className="font-bold text-slate-700">Terms &amp; Conditions:</p>
                <p>1. Goods once sold will be adjusted via Credit Note only. 2. Subject to Jabalpur Jurisdiction.</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-slate-800">{shopProfile.adminName}</p>
                <p>For {shopProfile.name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
