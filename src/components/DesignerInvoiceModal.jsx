import React, { useEffect, useState } from 'react';
import {
  X, Printer, MessageCircle, Mail, Phone, MapPin, QrCode, CheckCircle2,
  Pencil, Check, FileDown, Truck, Clock, LayoutTemplate, Copy, Smartphone, ArrowUpRight,
} from 'lucide-react';
import { formatINR, openWhatsApp, openEmail, getDynamicUpiQrUrl, numberToIndianWords, copyTextSafely } from '../utils/format';
import { getInvoicePaymentDays } from '../utils/partyMetrics';

function formatBillBookDate(dateStr) {
  if (!dateStr) return '  /  /  ';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    return `${parts[2]} / ${parts[1]} / ${parts[0].slice(-2)}`;
  }
  return dateStr;
}

function JJClassicMark({ className = 'w-14 h-11', opacity = 1 }) {
  return (
    <svg viewBox="0 0 110 80" className={className} style={{ opacity }} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="102" height="72" rx="16" stroke="#1E2447" strokeWidth="5" fill="#F4F6FC" />
      <text x="55" y="55" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="46" fill="#1E2447" letterSpacing="-2">JJ</text>
    </svg>
  );
}

export default function DesignerInvoiceModal({ bill, shopProfile, onClose, onUpdateBillContact, onShareOnlineBill, onNotify }) {
  const [editingContact, setEditingContact] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [partyAddress, setPartyAddress] = useState('');
  const [pageSize, setPageSize] = useState('A4'); // A4 | A5 | 80mm | 58mm
  const [copiedWa, setCopiedWa] = useState(false);
  const [sharingOnline, setSharingOnline] = useState(false);
  const [templateMode, setTemplateMode] = useState(shopProfile.defaultBillTemplate || 'classic'); // classic | modern
  const [savingPdf, setSavingPdf] = useState(false);

  useEffect(() => {
    if (bill) {
      setPhone(bill.customerPhone || '');
      setWhatsapp(bill.customerWhatsapp || bill.customerPhone || '');
      setEmail(bill.customerEmail || '');
      setPartyAddress(bill.customerAddress || '');
      setTemplateMode(shopProfile.defaultBillTemplate || 'classic');
      setEditingContact(false);
    }
  }, [bill, shopProfile.defaultBillTemplate]);

  if (!bill) return null;

  const isQuote = Boolean(bill.isQuotation);
  const docHeading = isQuote ? 'QUOTATION / ESTIMATE' : (shopProfile.billHeading || 'INVOICE');
  const subtotal = Number(bill.subtotal || (bill.items || []).reduce((s, it) => s + Number(it.total || 0), 0));
  const discount = Number(bill.discount || 0);
  // 100% GST-Free bill total (always Subtotal - Discount)
  const netTotal = Math.max(0, subtotal - discount);

  const paidAmount = bill.paidAmount !== undefined ? Math.min(netTotal, Number(bill.paidAmount)) : (bill.status === 'PAID' ? netTotal : 0);
  const balanceDue = Math.max(0, netTotal - paidAmount);
  const payDaysInfo = !isQuote ? getInvoicePaymentDays(bill) : null;

  const qrAmount = !isQuote && balanceDue > 0 ? balanceDue : netTotal;
  const qrSrc = shopProfile.upiQrImage || getDynamicUpiQrUrl(shopProfile.upiId, shopProfile.name, qrAmount, `${isQuote ? 'Quote' : 'Bill'} ${bill.id}`);

  const effectivePhone = phone || bill.customerPhone || '';
  const effectiveWhatsapp = whatsapp || bill.customerWhatsapp || effectivePhone;
  const effectiveEmail = email || bill.customerEmail || '';
  const effectiveAddress = partyAddress || bill.customerAddress || '';
  const udyamNo = shopProfile.msmeRegNo || '';
  const showWatermark = shopProfile.showBillWatermark !== false;

  const saveContact = () => {
    if (onUpdateBillContact) {
      onUpdateBillContact(bill.id, {
        customerPhone: phone.trim(),
        customerWhatsapp: whatsapp.trim() || phone.trim(),
        customerEmail: email.trim(),
        customerAddress: partyAddress.trim(),
      }, isQuote);
    }
    setEditingContact(false);
    onNotify?.('Party contact details bill par update ho gayi!', 'success');
  };

  const buildBillText = () => {
    const lines = (bill.items || [])
      .map((i, idx) => `${idx + 1}. ${i.name} — ${i.qty} ${i.unit || 'Pcs'} x ${formatINR(i.rate)} = ${formatINR(i.total)}`)
      .join('\n');
    const paySummary = !isQuote && paidAmount > 0 && balanceDue > 0
      ? `\nPaid Now: ${formatINR(paidAmount)} (${bill.paidMode || bill.paymentMode})\n*Balance Due: ${formatINR(balanceDue)}*`
      : '';
    const courierLine = bill.courierName || bill.lrNumber
      ? `\nDispatch: ${bill.courierName || ''} ${bill.lrNumber ? `(LR/Docket: ${bill.lrNumber})` : ''} ${bill.dispatchDate || ''}`.trimEnd()
      : '';
    const udyamLine = udyamNo ? `\nUdyam Regn No.: ${udyamNo}` : '';

    return `*${shopProfile.name}*\n_${shopProfile.tagline}_\n${shopProfile.address}${udyamLine}\nPh: ${shopProfile.phone}\n==============================\n*${docHeading}*\nNo: ${bill.id}\nDate: ${bill.date}\nM/s: *${bill.customerName}*${effectiveAddress ? `\nAddress: ${effectiveAddress}` : ''}${effectivePhone ? `\nMobile: ${effectivePhone}` : ''}${courierLine}\n==============================\n${lines}\n------------------------------\nSubtotal: ${formatINR(subtotal)}${discount > 0 ? `\nDiscount: -${formatINR(discount)}` : ''}\n*TOTAL: ${formatINR(netTotal)}*\n(${numberToIndianWords(netTotal)})${paySummary}\nStatus: ${isQuote ? (bill.status || 'OPEN') : `${bill.status} (${bill.paymentMode})`}\n==============================${shopProfile.upiId ? `\nPay via UPI ID: *${shopProfile.upiId}*` : ''}${shopProfile.bankAccountNo ? `\nBank: ${shopProfile.bankName || ''} | A/c: ${shopProfile.bankAccountNo} | IFSC: ${shopProfile.bankIfsc || ''}` : ''}\nThank you for your business!`;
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
    openEmail(effectiveEmail, `${docHeading} ${bill.id} from ${shopProfile.name}`, buildBillText().replace(/\*/g, '').replace(/_/g, ''));
  };

  const isThermal = pageSize === '80mm' || pageSize === '58mm';

  const getDynamicPageStyle = () => {
    if (pageSize === '58mm') return '@page { size: 58mm auto; margin: 1.5mm; }';
    if (pageSize === '80mm') return '@page { size: 80mm auto; margin: 2mm; }';
    if (pageSize === 'A5') return '@page { size: A5 portrait; margin: 5mm; }';
    return '@page { size: A4 portrait; margin: 6mm; }';
  };

  const buildPrintableHtmlDocument = () => {
    const sheetEl = document.getElementById('jj-active-bill-sheet');
    if (!sheetEl) return '';
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((node) => node.outerHTML)
      .join('\n');
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${shopProfile.name} - ${bill.customerName}</title>${styles}<style>${getDynamicPageStyle()} body{margin:0;background:#fff;padding:4px;} .no-print{display:none!important;}</style></head><body>${sheetEl.outerHTML}</body></html>`;
  };

  const handleSmartPrint = async () => {
    const isNativeAndroid = Boolean(window.Capacitor?.isNativePlatform?.() && window.Capacitor?.getPlatform?.() === 'android');
    if (!isNativeAndroid) {
      window.print();
      return;
    }

    const htmlDoc = buildPrintableHtmlDocument();
    if (window.Capacitor?.Plugins?.Printer?.print && htmlDoc) {
      try {
        await window.Capacitor.Plugins.Printer.print({ content: htmlDoc, name: `JJ-Plast-${bill.id || 'Bill'}` });
        return;
      } catch {}
    }

    // Android WebView fallback: open clean print sheet or share printable file
    try {
      const printWin = window.open('', '_blank');
      if (printWin && htmlDoc) {
        printWin.document.open();
        printWin.document.write(htmlDoc);
        printWin.document.close();
        setTimeout(() => {
          try { printWin.focus(); printWin.print(); } catch {}
        }, 350);
        return;
      }
    } catch {}

    await handleMobileShareBill();
  };

  const handleMobileShareBill = async () => {
    const safeName = `${String(bill.id || 'Bill').replace(/\//g, '-')}_${String(bill.customerName || 'Party').replace(/\s+/g, '_')}`;
    const htmlDoc = buildPrintableHtmlDocument();
    const textSummary = buildCleanCopyText();

    // Try Web Share API with HTML bill file (Android native share sheet -> Chrome/Print/WhatsApp)
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        if (htmlDoc && typeof File !== 'undefined') {
          const billFile = new File([htmlDoc], `${safeName}.html`, { type: 'text/html' });
          if (navigator.canShare && navigator.canShare({ files: [billFile] })) {
            await navigator.share({
              title: `${shopProfile.name} — ${bill.customerName}`,
              text: textSummary,
              files: [billFile],
            });
            onNotify?.('Bill file share ho gayi! Chrome me kholkar Print / Save PDF kar sakte hain.', 'success');
            return;
          }
        }
        await navigator.share({
          title: `${shopProfile.name} — ${bill.customerName}`,
          text: textSummary,
        });
        onNotify?.('Bill summary share ho gaya!', 'success');
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    // Direct download printable HTML fallback
    if (htmlDoc) {
      const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify?.('Printable bill file download ho gayi! Browser me kholkar Print / PDF karein.', 'success');
    } else {
      window.print();
    }
  };

  const buildCleanCopyText = () => {
    const lines = (bill.items || [])
      .map((i, idx) => `${idx + 1}. ${i.name} (${i.qty} ${i.unit || 'pcs'}) — ${formatINR(i.total)}`)
      .join('\n');
    const dateDisp = String(bill.date || '').split('-').reverse().join('-');
    return [
      `*🧾 ORDER SUMMARY — ${(shopProfile.name || 'JJ PLAST WORKS').toUpperCase()}*`,
      `Namaste *${bill.customerName}* ji,`,
      `Date: ${dateDisp}`,
      '',
      '*Items:*',
      lines,
      '',
      `• Aaj ka Total: *${formatINR(netTotal)}*`,
      !isQuote && paidAmount > 0 ? `• Aaj Jama: ${formatINR(paidAmount)}` : '',
      !isQuote && balanceDue > 0 ? `• *Baki Balance: ${formatINR(balanceDue)}*` : '',
      shopProfile.upiId && balanceDue > 0 ? `• UPI ID: *${shopProfile.upiId}*` : '',
      '',
      'Please details check kar lein. Dhanyawad! 🙏',
    ].filter(Boolean).join('\n');
  };

  const handleCopyBillWa = async () => {
    const ok = await copyTextSafely(buildCleanCopyText());
    if (ok) {
      setCopiedWa(true);
      onNotify?.('Clean WhatsApp summary copy ho gaya! WhatsApp me paste karein.', 'success');
      setTimeout(() => setCopiedWa(false), 2400);
    }
  };

  const handleSavePDF = async () => {
    if (window.jjPlastAPI?.saveInvoicePDF) {
      setSavingPdf(true);
      const safeId = String(bill.id || 'Bill').replace(/\//g, '-');
      const pdfSize = isThermal ? 'A5' : pageSize;
      const res = await window.jjPlastAPI.saveInvoicePDF(`${safeId}_${bill.customerName.replace(/\s+/g, '_')}.pdf`, pdfSize);
      setSavingPdf(false);
      if (res?.ok) {
        onNotify?.(`${pageSize} PDF save ho gaya!\n${res.path}`, 'success');
      } else if (!res?.cancelled) {
        onNotify?.(res?.error || 'PDF save nahi ho paya.', 'error');
      }
    } else {
      await handleMobileShareBill();
    }
  };

  const fmtPlain = (v) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const msLine2Parts = [
    effectiveAddress,
    effectivePhone ? `Ph: ${effectivePhone}` : '',
    (bill.courierName || bill.lrNumber) ? `${bill.courierName || 'Dispatch'}${bill.lrNumber ? ` (LR: ${bill.lrNumber})` : ''}` : '',
  ].filter(Boolean);
  const msLine2 = msLine2Parts.join('  •  ');

  // Pad empty lines inside Classic table so short bills look like a crisp printed bill pad
  const itemRows = bill.items || [];
  const minEmptyRows = pageSize === 'A5' ? 6 : 11;
  const fillerCount = Math.max(0, minEmptyRows - itemRows.length);

  return (
    <div className="print-modal-wrapper fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-50 flex items-start justify-center p-2 sm:p-4 overflow-y-auto">
      <style>{getDynamicPageStyle()}</style>
      <div className={`print-sheet w-full ${
        pageSize === '58mm'
          ? 'max-w-[260px] print-thermal-58'
          : pageSize === '80mm'
            ? 'max-w-[340px] print-thermal-80'
            : pageSize === 'A5'
              ? 'max-w-xl print-a5'
              : 'max-w-3xl'
      } my-auto`}>
        {/* Top Action Bar (Hidden on Print / PDF) */}
        <div className="no-print mb-3 bg-white border border-amber-300 rounded-2xl p-3 space-y-2.5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-amber-800 text-xs font-extrabold">
              <LayoutTemplate className="w-4 h-4" />
              <div className="flex bg-[#FAF3DC] border border-amber-200 rounded-lg p-0.5">
                <button
                  onClick={() => setTemplateMode('classic')}
                  className={`px-2.5 py-1 rounded text-[10px] font-extrabold ${templateMode === 'classic' ? 'bg-[#1E2447] text-white' : 'text-stone-700'}`}
                >
                  JJ Bill Book
                </button>
                <button
                  onClick={() => setTemplateMode('modern')}
                  className={`px-2.5 py-1 rounded text-[10px] font-extrabold ${templateMode === 'modern' ? 'bg-amber-400 text-stone-950' : 'text-stone-700'}`}
                >
                  Modern Bill
                </button>
              </div>
              <div className="flex bg-[#FAF3DC] border border-amber-200 rounded-lg p-0.5">
                {['A4', 'A5', '80mm', '58mm'].map((sz) => (
                  <button key={sz} onClick={() => setPageSize(sz)} className={`px-2 py-1 rounded text-[10px] font-extrabold ${pageSize === sz ? 'bg-amber-400 text-stone-950' : 'text-stone-600'}`}>{sz}</button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setEditingContact((v) => !v)} className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-stone-800 font-bold text-xs flex items-center gap-1">
                <Pencil className="w-3.5 h-3.5" /> Contact
              </button>
              <button onClick={handleCopyBillWa} className="px-2.5 py-1.5 rounded-xl bg-amber-100 border border-amber-400 hover:bg-amber-200 text-stone-950 font-extrabold text-xs flex items-center gap-1">
                {copiedWa ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />} {copiedWa ? 'Copied!' : 'Copy WA'}
              </button>
              {onShareOnlineBill && (
                <button
                  disabled={sharingOnline}
                  onClick={async () => {
                    setSharingOnline(true);
                    try { await onShareOnlineBill(bill); } finally { setSharingOnline(false); }
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs flex items-center gap-1"
                  title="Online Digital Bill + UPI Pay Link Copy karein (Free)"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> {sharingOnline ? 'Creating...' : 'Live Link'}
                </button>
              )}
              <button onClick={handleSavePDF} disabled={savingPdf} className="px-2.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs flex items-center gap-1">
                {window.jjPlastAPI?.saveInvoicePDF ? <FileDown className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                {savingPdf ? 'Saving...' : (window.jjPlastAPI?.saveInvoicePDF ? `${pageSize} PDF` : 'Share / Save')}
              </button>
              <button onClick={handleWhatsApp} className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5" /> WA
              </button>
              <button onClick={handleEmail} className="hidden sm:flex px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> Email
              </button>
              <button onClick={handleSmartPrint} className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs flex items-center gap-1">
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button onClick={onClose} className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700" title="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {editingContact && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-amber-200">
              <div className="sm:col-span-4 relative">
                <Phone className="w-3.5 h-3.5 text-sky-600 absolute left-2.5 top-2.5" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="sm:col-span-4 relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600 absolute left-2.5 top-2.5" />
                <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp Number" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="sm:col-span-4 relative">
                <Mail className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-2.5" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl pl-8 pr-2 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <div className="sm:col-span-9">
                <input value={partyAddress} onChange={(e) => setPartyAddress(e.target.value)} placeholder="Party Address / City (M/s. Line 2)" className="w-full bg-[#FFFDF5] border border-amber-300 rounded-xl px-3 py-1.5 text-xs text-stone-900 outline-none" />
              </div>
              <button onClick={saveContact} className="sm:col-span-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs flex items-center justify-center gap-1">
                <Check className="w-3.5 h-3.5" /> Save Contact
              </button>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* TEMPLATE 1: CLASSIC JJ PLAST WORKS BILL BOOK (GST-FREE PRO)  */}
        {/* ============================================================ */}
        {isThermal ? (
          <div
            id="jj-active-bill-sheet"
            className={`print-sheet bg-white text-black rounded-xl shadow-2xl border border-stone-300 font-mono leading-snug mx-auto ${
              pageSize === '58mm' ? 'p-2.5 text-[10px] print-thermal-58' : 'p-3.5 text-[11px] print-thermal-80'
            }`}
          >
            <div className="text-center border-b border-dashed border-black pb-2 space-y-0.5">
              <h1 className="text-sm font-black uppercase tracking-wide">{shopProfile.name}</h1>
              {shopProfile.tagline && <p className="text-[9px] leading-tight">{shopProfile.tagline}</p>}
              <p className="text-[9px] leading-tight">{shopProfile.address}</p>
              <p className="text-[10px] font-bold">Ph: {shopProfile.whatsapp || shopProfile.phone}</p>
              {udyamNo && <p className="text-[9px]">Udyam: {udyamNo}</p>}
              <p className="text-[10px] font-black uppercase tracking-widest pt-1">-- {docHeading} --</p>
            </div>

            <div className="py-1.5 border-b border-dashed border-black space-y-0.5 text-[10px]">
              <div className="flex justify-between">
                <span>No: <strong>{bill.id}</strong></span>
                <span>{formatBillBookDate(bill.date)}</span>
              </div>
              <p className="font-bold truncate">Party: {bill.customerName}</p>
              {effectivePhone && <p>Mob: {effectivePhone}</p>}
            </div>

            <table className="w-full my-1.5 border-collapse text-[10px]">
              <thead>
                <tr className="border-b border-dashed border-black">
                  <th className="text-left py-1">Item</th>
                  <th className="text-right py-1 px-1">Qty</th>
                  <th className="text-right py-1">Amt</th>
                </tr>
              </thead>
              <tbody>
                {itemRows.map((it, idx) => (
                  <tr key={idx} className="border-b border-dotted border-stone-300 align-top">
                    <td className="py-1 pr-1 break-words">
                      <div className="font-bold">{it.name}</div>
                      <div className="text-[9px] text-stone-600">@{formatINR(it.rate)}/{it.unit || 'pcs'}</div>
                    </td>
                    <td className="py-1 px-1 text-right whitespace-nowrap">{it.qty}</td>
                    <td className="py-1 text-right font-bold whitespace-nowrap">{fmtPlain(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-dashed border-black pt-1.5 space-y-0.5 text-[10.5px]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between">
                  <span>Discount:</span>
                  <span>-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-black border-t border-black pt-1 mt-1">
                <span>TOTAL:</span>
                <span>{formatINR(netTotal)}</span>
              </div>
              {!isQuote && paidAmount > 0 && balanceDue > 0 && (
                <>
                  <div className="flex justify-between">
                    <span>Paid ({bill.paidMode || bill.paymentMode}):</span>
                    <span>{formatINR(paidAmount)}</span>
                  </div>
                  <div className="flex justify-between font-black">
                    <span>Balance Due:</span>
                    <span>{formatINR(balanceDue)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-[9.5px] pt-0.5">
                <span>Mode: {bill.paymentMode}</span>
                <span>Status: {bill.status}</span>
              </div>
            </div>

            {shopProfile.upiId && (
              <div className="mt-2 pt-1.5 border-t border-dashed border-black text-center text-[9.5px]">
                <p className="font-bold">UPI: {shopProfile.upiId}</p>
              </div>
            )}
            <div className="mt-2 pt-1.5 border-t border-dashed border-black text-center text-[9px] space-y-0.5">
              <p className="font-bold">Thank You! Visit Again</p>
              <p>{shopProfile.name}</p>
            </div>
          </div>
        ) : (
        <div className="bill-scroll-wrap overflow-x-auto pb-1">
        <div id="jj-active-bill-sheet" className={pageSize === 'A5' ? 'min-w-[520px]' : 'min-w-[660px]'}>
        {templateMode === 'classic' ? (
          <div className="print-sheet bg-white text-[#1E2447] rounded-xl overflow-hidden shadow-2xl p-3 sm:p-4">
            <div className="border-[2px] border-[#1E2447] rounded-[2px] flex flex-col bg-white">
              {/* Top 3-column bar: Udyam Regn No. | INVOICE Heading | Phone */}
              <div className="grid grid-cols-3 items-center px-4 pt-3 pb-1 gap-2">
                <div className="text-[10.5px] sm:text-[11px] font-extrabold text-[#1E2447] leading-tight">
                  {udyamNo ? (
                    <span>Udyam Regn No.: <span className="font-mono">{udyamNo}</span></span>
                  ) : null}
                </div>
                <div className="text-center">
                  <span className="inline-block text-xs sm:text-sm font-black tracking-[0.18em] uppercase border-b-2 border-[#1E2447] pb-0.5 text-[#1E2447]">
                    {docHeading}
                  </span>
                </div>
                <div className="flex justify-end items-center gap-1.5 text-[11px] sm:text-xs font-black text-[#1E2447]">
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#1E2447] text-white shrink-0">
                    <Phone className="w-2.5 h-2.5" />
                  </span>
                  <span className="tracking-wide">{shopProfile.whatsapp || shopProfile.phone}</span>
                </div>
              </div>

              {/* Logo + Brand Name */}
              <div className="flex items-center justify-center gap-3.5 px-5 pt-2 pb-1.5">
                {shopProfile.billLogoImage ? (
                  <img src={shopProfile.billLogoImage} alt="JJ Logo" className="h-14 sm:h-16 w-auto object-contain shrink-0" />
                ) : (
                  <JJClassicMark className="w-14 h-11 shrink-0" />
                )}
                <div className="text-center">
                  <h1 className="text-3xl sm:text-[40px] font-black tracking-wide text-[#1E2447] leading-none uppercase">
                    {shopProfile.name}
                  </h1>
                  <p className="text-[11px] sm:text-xs font-bold text-[#3B4268] tracking-wide mt-1">
                    {shopProfile.tagline}
                  </p>
                </div>
              </div>

              {/* Single-Line Navy Pill Address Bar */}
              <div className="px-4 pt-1 pb-2.5 flex justify-center border-b border-[#1E2447]/25">
                <div className="bg-[#1E2447] text-white text-[10px] sm:text-[11px] font-bold px-5 py-1.5 rounded-full text-center tracking-wide max-w-full">
                  {shopProfile.address}
                </div>
              </div>

              {/* Bill No. (Red) & Date Box */}
              <div className="flex items-center justify-between px-4 pt-3 pb-2.5 gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs sm:text-sm font-black text-[#1E2447] uppercase">Bill No.:</span>
                  <span className="text-base sm:text-lg font-black text-red-600 font-mono tracking-wide">{bill.id}</span>
                </div>
                <div className="inline-flex items-stretch border-[1.5px] border-[#1E2447] rounded-md overflow-hidden text-xs">
                  <span className="bg-[#1E2447] text-white font-extrabold px-3 py-1 flex items-center uppercase tracking-wider">Date</span>
                  <span className="bg-white text-stone-900 font-bold px-3.5 py-1 font-mono tracking-wider">
                    {formatBillBookDate(bill.date)}
                  </span>
                </div>
              </div>

              {/* M/s. Party Lines */}
              <div className="px-4 pb-3 space-y-2 text-xs sm:text-[13px]">
                <div className="flex items-end gap-2">
                  <span className="font-extrabold text-[#1E2447] shrink-0">M/s.</span>
                  <div className="flex-1 border-b border-[#1E2447]/70 pb-0.5 font-extrabold text-stone-950 uppercase tracking-wide">
                    {bill.customerName}
                  </div>
                </div>
                <div className="flex items-end gap-2">
                  <span className="font-bold text-[#1E2447]/80 shrink-0 text-[11px]">{msLine2 ? 'Details:' : '\u00A0'}</span>
                  <div className="flex-1 border-b border-[#1E2447]/50 pb-0.5 min-h-[18px] text-[11.5px] font-semibold text-stone-700 tracking-wide">
                    {msLine2 || '\u00A0'}
                  </div>
                </div>
              </div>

              {/* Crisp HTML Table with Watermark */}
              <div className="relative border-t-[2px] border-b-[2px] border-[#1E2447]">
                {showWatermark && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden pt-8">
                    {shopProfile.billLogoImage ? (
                      <img src={shopProfile.billLogoImage} alt="" className="w-48 h-48 object-contain opacity-[0.06]" />
                    ) : (
                      <JJClassicMark className="w-52 h-40" opacity={0.055} />
                    )}
                  </div>
                )}

                <table className="w-full border-collapse table-fixed relative z-10">
                  <colgroup>
                    <col style={{ width: '9%' }} />
                    <col style={{ width: '11%' }} />
                    <col style={{ width: '48%' }} />
                    <col style={{ width: '15%' }} />
                    <col style={{ width: '17%' }} />
                  </colgroup>
                  <thead>
                    <tr className="bg-[#1E2447] text-white text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wider">
                      <th className="py-2 px-1 text-center border-r border-white/25">S.No</th>
                      <th className="py-2 px-1.5 text-center border-r border-white/25">Qty</th>
                      <th className="py-2 px-3 text-left border-r border-white/25">Particulars</th>
                      <th className="py-2 px-2 text-right border-r border-white/25">Rate (₹)</th>
                      <th className="py-2 px-2.5 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itemRows.map((item, idx) => (
                      <tr key={idx} className="text-xs sm:text-[12.5px] text-stone-900 font-semibold border-b border-[#1E2447]/15">
                        <td className="py-2 px-1 text-center text-stone-500 border-r-[1.5px] border-[#1E2447]">{idx + 1}</td>
                        <td className="py-2 px-1.5 text-center font-bold border-r-[1.5px] border-[#1E2447]">
                          {item.qty}
                        </td>
                        <td className="py-2 px-3 text-left font-bold text-stone-950 border-r-[1.5px] border-[#1E2447] break-words">
                          {item.name}
                          {item.unit && item.unit !== 'Pcs' && (
                            <span className="text-[10px] font-normal text-stone-500 ml-1">({item.unit})</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right font-mono border-r-[1.5px] border-[#1E2447]">{fmtPlain(item.rate)}</td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-stone-950">{fmtPlain(item.total)}</td>
                      </tr>
                    ))}

                    {/* Crisp blank ledger rows for clean bill pad height */}
                    {Array.from({ length: fillerCount }).map((_, idx) => (
                      <tr key={`empty-${idx}`} className="h-[26px]">
                        <td className="border-r-[1.5px] border-[#1E2447]">&nbsp;</td>
                        <td className="border-r-[1.5px] border-[#1E2447]">&nbsp;</td>
                        <td className="border-r-[1.5px] border-[#1E2447]">&nbsp;</td>
                        <td className="border-r-[1.5px] border-[#1E2447]">&nbsp;</td>
                        <td>&nbsp;</td>
                      </tr>
                    ))}

                    {/* Subtotal / Discount rows (only shown when discount > 0) */}
                    {discount > 0 && (
                      <>
                        <tr className="border-t border-[#1E2447]/40 text-xs font-bold bg-[#F8F9FD]">
                          <td colSpan={3} className="py-1.5 px-3 border-r-[1.5px] border-[#1E2447]" />
                          <td className="py-1.5 px-2 text-right text-[#1E2447] border-r-[1.5px] border-[#1E2447]">Subtotal</td>
                          <td className="py-1.5 px-2.5 text-right font-mono">{fmtPlain(subtotal)}</td>
                        </tr>
                        <tr className="border-t border-[#1E2447]/25 text-xs font-bold bg-[#F8F9FD] text-red-700">
                          <td colSpan={3} className="py-1.5 px-3 border-r-[1.5px] border-[#1E2447]" />
                          <td className="py-1.5 px-2 text-right border-r-[1.5px] border-[#1E2447]">Discount</td>
                          <td className="py-1.5 px-2.5 text-right font-mono">-{fmtPlain(discount)}</td>
                        </tr>
                      </>
                    )}

                    {/* Final TOTAL Row */}
                    <tr className="border-t-[2px] border-[#1E2447] bg-[#F4F6FC]">
                      <td colSpan={3} className="py-2 px-3 border-r-[1.5px] border-[#1E2447] text-[11px] font-bold text-[#1E2447]">
                        {!isQuote && (
                          paidAmount > 0 && balanceDue > 0
                            ? <span>Paid: <strong className="text-emerald-700">{formatINR(paidAmount)}</strong> &nbsp;•&nbsp; Balance Due: <strong className="text-red-600">{formatINR(balanceDue)}</strong></span>
                            : <span>Mode: <strong>{bill.paymentMode}</strong> &nbsp;•&nbsp; Status: <strong className={bill.status === 'PAID' ? 'text-emerald-700' : 'text-amber-800'}>{bill.status}</strong></span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center text-xs sm:text-sm font-black uppercase tracking-wider text-[#1E2447] border-r-[1.5px] border-[#1E2447]">
                        Total ₹
                      </td>
                      <td className="py-2 px-2.5 text-right text-sm sm:text-base font-black text-stone-950 font-mono">
                        {fmtPlain(netTotal)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Footer: Left QR | Right Amount in Words + Bank Details + Signature */}
              <div className="grid grid-cols-12 items-stretch">
                {/* Left QR Column */}
                <div className="col-span-4 sm:col-span-3 border-r-[1.5px] border-[#1E2447] p-3 flex flex-col items-center justify-center text-center bg-white">
                  {qrSrc ? (
                    <img src={qrSrc} alt="Scan QR" className="w-24 h-24 sm:w-28 sm:h-28 object-contain border border-[#1E2447]/20 rounded-md p-0.5 bg-white" />
                  ) : (
                    <div className="w-24 h-24 bg-slate-100 flex items-center justify-center text-[#1E2447] rounded-md">
                      <QrCode className="w-12 h-12" />
                    </div>
                  )}
                  <p className="text-[9.5px] font-black text-[#1E2447] mt-1.5 leading-tight uppercase tracking-wide">
                    Scan To Pay (UPI)
                  </p>
                  {shopProfile.upiId && (
                    <p className="text-[8.5px] font-mono font-bold text-stone-600 mt-0.5 break-all">{shopProfile.upiId}</p>
                  )}
                </div>

                {/* Right Words + Bank + Signature */}
                <div className="col-span-8 sm:col-span-9 p-3.5 flex flex-col justify-between gap-3">
                  {/* Amount in words */}
                  <div className="border-b border-dotted border-[#1E2447] pb-1.5">
                    <span className="text-[10.5px] font-extrabold text-[#1E2447] uppercase tracking-wide mr-1.5">Rupees (in words):</span>
                    <span className="text-xs sm:text-[13px] font-extrabold text-stone-950">{numberToIndianWords(netTotal)}</span>
                  </div>

                  {/* Bank + Signature */}
                  <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
                    <div className="text-[11px] sm:text-[11.5px] text-[#1E2447] leading-relaxed">
                      <p className="font-black uppercase text-[10px] tracking-wider border-b border-[#1E2447]/30 inline-block mb-0.5">Bank Details</p>
                      <p className="font-bold text-stone-900">{shopProfile.bankName || 'AU Small Finance Bank, Jabalpur'}</p>
                      <p className="font-semibold">A/c No.: <span className="font-mono font-bold text-stone-950">{shopProfile.bankAccountNo || '2302232752160154'}</span></p>
                      <p className="font-semibold">IFSC Code: <span className="font-mono font-bold text-stone-950">{shopProfile.bankIfsc || 'AUBL0002327'}</span></p>
                    </div>

                    <div className="text-center min-w-[145px] flex flex-col items-center">
                      <p className="text-[10px] font-extrabold text-[#1E2447] mb-1">For {shopProfile.name}</p>
                      {shopProfile.stampImage ? (
                        <img src={shopProfile.stampImage} alt="Signature" className="h-12 max-w-[140px] object-contain mb-0.5" />
                      ) : (
                        <div className="h-10" />
                      )}
                      <div className="w-full border-t-[1.5px] border-[#1E2447] pt-0.5 text-[10.5px] font-extrabold text-[#1E2447]">
                        Authorised Signatory
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Full Terms & Conditions Bar (No Truncation!) */}
              <div className="border-t border-[#1E2447]/40 bg-[#F8F9FD] px-4 py-2 flex items-center justify-between gap-4 text-[9.5px] sm:text-[10px] text-stone-700">
                <p className="leading-snug flex-1">
                  <strong className="text-[#1E2447]">Terms:</strong>{' '}
                  {bill.customNote || shopProfile.defaultBillNote || '1. Goods once sold will be adjusted via Credit Note only. 2. Subject to Jabalpur Jurisdiction.'}
                </p>
                <span className="font-black text-[#1E2447] shrink-0">E. &amp; O.E.</span>
              </div>
            </div>
          </div>
        ) : (
          /* ============================================================ */
          /* TEMPLATE 2: MODERN IVORY-YELLOW BILL (100% GST-FREE)         */
          /* ============================================================ */
          <div className="print-sheet bg-white text-stone-900 rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-400">
            {/* Ivory-Gold Header */}
            <div className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 text-stone-950 p-5 flex flex-wrap justify-between items-start gap-4 border-b-4 border-stone-900">
              <div className="space-y-1">
                <h1 className="text-2xl font-black tracking-wide text-stone-950 uppercase">{shopProfile.name}</h1>
                <p className="text-xs text-stone-800 font-bold">{shopProfile.tagline}</p>
                <p className="text-[11px] text-stone-800 pt-0.5 max-w-md flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-stone-900 shrink-0 mt-0.5" />
                  <span>{shopProfile.address}</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-900 font-semibold pt-0.5">
                  <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {shopProfile.phone}</span>
                  {shopProfile.whatsapp && shopProfile.whatsapp !== shopProfile.phone && <span className="inline-flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {shopProfile.whatsapp}</span>}
                  <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {shopProfile.email}</span>
                </div>
                {udyamNo && <p className="text-[10.5px] text-stone-900 font-mono font-bold">Udyam Regn No.: {udyamNo}</p>}
              </div>

              <div className="text-right">
                <span className="inline-block px-3 py-1 rounded-full bg-stone-900 text-amber-300 text-[11px] font-black tracking-wider uppercase">
                  {docHeading}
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
                  {effectiveWhatsapp && effectiveWhatsapp !== effectivePhone && <span className="inline-flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> {effectiveWhatsapp}</span>}
                  {effectiveEmail && <span className="inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-amber-600" /> {effectiveEmail}</span>}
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
                <p className="text-2xl font-black text-stone-900 mt-0.5">{formatINR(netTotal)}</p>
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
                    <th className="py-2.5 px-3 rounded-l-lg w-10">#</th>
                    <th className="py-2.5 px-3">Item Description</th>
                    <th className="py-2.5 px-2.5 text-center w-24">Qty</th>
                    <th className="py-2.5 px-3 text-right w-28">Rate (₹)</th>
                    <th className="py-2.5 px-3 text-right rounded-r-lg w-32">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100">
                  {itemRows.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? 'bg-[#FFFDF5]' : ''}>
                      <td className="py-2.5 px-3 text-stone-500 font-semibold">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-stone-900">{item.name}</td>
                      <td className="py-2.5 px-2.5 text-center font-semibold text-stone-700">{item.qty} {item.unit || ''}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-stone-700">{formatINR(item.rate)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-extrabold text-stone-900">{formatINR(item.total)}</td>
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
                      <span className="font-bold text-stone-900">{numberToIndianWords(netTotal)}</span>
                    </div>
                    {shopProfile.bankAccountNo && (
                      <p className="text-[10px] text-stone-700 pt-1 border-t border-amber-200">
                        <strong>Bank:</strong> {shopProfile.bankName} • <strong>A/c:</strong> {shopProfile.bankAccountNo} • <strong>IFSC:</strong> {shopProfile.bankIfsc}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-stone-600"><span>Subtotal</span><span className="font-bold font-mono text-stone-900">{formatINR(subtotal)}</span></div>
                  {discount > 0 && (
                    <div className="flex justify-between text-red-600"><span>Discount / Chhoot</span><span className="font-bold font-mono">-{formatINR(discount)}</span></div>
                  )}
                  <div className="flex justify-between items-center pt-2.5 mt-2 border-t-2 border-stone-900">
                    <span className="text-sm font-black text-stone-900">GRAND TOTAL</span>
                    <span className="text-xl font-black font-mono text-stone-950 bg-amber-300 px-3 py-1 rounded-lg">{formatINR(netTotal)}</span>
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
                  <p className="text-[10px]">Authorised Signatory • {shopProfile.name}</p>
                </div>
              </div>
            </div>
          </div>
        )}
        </div>
        </div>
        )}
      </div>
    </div>
  );
}
