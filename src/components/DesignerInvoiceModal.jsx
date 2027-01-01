import React, { useEffect, useState } from 'react';
import {
  X, Printer, MessageCircle, Mail, Phone, MapPin, QrCode, CheckCircle2,
  Pencil, Check, FileDown, Truck, Clock, LayoutTemplate, Copy, Smartphone, ArrowUpRight, Landmark, Sparkles,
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

const BILL_TEMPLATE_PREF_KEY = 'jj_bill_template_pref_v2';

function JJRoyalCrest({ className = 'w-12 h-12', variant = 'dark', opacity = 1 }) {
  const isDark = variant === 'dark';
  const strokeMain = isDark ? '#E8C252' : '#121B3A';
  const strokeInner = isDark ? '#F5D87E' : '#C8962E';
  const bgFill = isDark ? '#141B2D' : '#FBF8F0';
  const textFill = isDark ? '#F6D776' : '#121B3A';
  return (
    <svg viewBox="0 0 88 88" className={className} style={{ opacity }} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="80" height="80" rx="18" fill={bgFill} stroke={strokeMain} strokeWidth="3.5" />
      <rect x="10" y="10" width="68" height="68" rx="13" stroke={strokeInner} strokeWidth="1.2" strokeDasharray="3 2" opacity="0.75" />
      <text x="44" y="56" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="900" fontSize="36" fill={textFill} letterSpacing="1">JJ</text>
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
  const resolveInitialTemplate = () => {
    try {
      const saved = localStorage.getItem(BILL_TEMPLATE_PREF_KEY);
      if (saved === 'executive' || saved === 'modern' || saved === 'classic') return saved;
    } catch {}
    if (shopProfile.defaultBillTemplate === 'executive' || shopProfile.defaultBillTemplate === 'modern') {
      return shopProfile.defaultBillTemplate;
    }
    return 'executive';
  };

  const [templateMode, setTemplateMode] = useState(resolveInitialTemplate); // executive | modern | classic
  const [savingPdf, setSavingPdf] = useState(false);

  const selectTemplate = (mode) => {
    setTemplateMode(mode);
    try { localStorage.setItem(BILL_TEMPLATE_PREF_KEY, mode); } catch {}
  };

  useEffect(() => {
    if (bill) {
      setPhone(bill.customerPhone || '');
      setWhatsapp(bill.customerWhatsapp || bill.customerPhone || '');
      setEmail(bill.customerEmail || '');
      setPartyAddress(bill.customerAddress || '');
      setTemplateMode(resolveInitialTemplate());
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
  const minEmptyRows = pageSize === 'A5' ? 4 : 6;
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
              <div className="flex bg-[#FAF3DC] border border-amber-300 rounded-lg p-0.5 gap-0.5">
                <button
                  onClick={() => selectTemplate('executive')}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold flex items-center gap-1 transition ${
                    templateMode === 'executive' ? 'bg-[#0B1120] text-[#F5D061] shadow-sm' : 'text-stone-700 hover:bg-amber-100'
                  }`}
                >
                  <Sparkles className="w-3 h-3" /> Royal Gold
                </button>
                <button
                  onClick={() => selectTemplate('modern')}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold transition ${
                    templateMode === 'modern' ? 'bg-stone-900 text-white shadow-sm' : 'text-stone-700 hover:bg-amber-100'
                  }`}
                >
                  Swiss Studio
                </button>
                <button
                  onClick={() => selectTemplate('classic')}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold transition ${
                    templateMode === 'classic' ? 'bg-[#121B3A] text-[#F5D061] shadow-sm' : 'text-stone-700 hover:bg-amber-100'
                  }`}
                >
                  Royal Classic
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
        <div id="jj-active-bill-sheet" className={pageSize === 'A5' ? 'min-w-[520px]' : 'min-w-[680px]'}>
        {templateMode === 'executive' ? (
          /* ================================================================== */
          /* TEMPLATE 1: ROYAL OBSIDIAN & METALLIC GOLD (EXECUTIVE LUXURY)      */
          /* ================================================================== */
          <div className="print-sheet bg-white text-stone-900 rounded-2xl overflow-hidden shadow-2xl border border-[#D4AF37]/60">
            {/* Top Metallic Gold Ribbon */}
            <div className="h-1.5 bg-gradient-to-r from-[#9E7512] via-[#F6D776] to-[#B8860B]" />

            {/* Deep Obsidian Luxury Header */}
            <div className="relative bg-[#0B1120] text-white px-6 py-5 sm:px-7 sm:py-6 overflow-hidden">
              <svg className="pointer-events-none absolute right-0 top-0 h-full w-64 opacity-[0.07]" viewBox="0 0 260 160" fill="none">
                <path d="M40 0L200 160M95 0L255 160M150 0L260 110M205 0L260 55" stroke="#F6D776" strokeWidth="1.5" />
                <circle cx="220" cy="30" r="70" stroke="#F6D776" strokeWidth="1" />
              </svg>

              <div className="relative z-10 flex items-start justify-between gap-5">
                <div className="flex items-start gap-4 min-w-0">
                  {shopProfile.billLogoImage ? (
                    <div className="w-16 h-16 rounded-2xl bg-white p-1.5 border-2 border-[#D4AF37] shadow-lg flex items-center justify-center shrink-0">
                      <img src={shopProfile.billLogoImage} alt="Logo" className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <JJRoyalCrest className="w-16 h-16 shrink-0" variant="dark" />
                  )}

                  <div className="space-y-1 min-w-0">
                    <h1 className="text-2xl sm:text-[28px] font-black tracking-[0.06em] uppercase text-white leading-tight">
                      {shopProfile.name}
                    </h1>
                    {shopProfile.tagline && (
                      <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#F5D061]">
                        {shopProfile.tagline}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-300 leading-snug pt-0.5 max-w-md flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#E8C252] shrink-0 mt-0.5" />
                      <span>{shopProfile.address}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-200 font-semibold pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#E8C252]" /> {shopProfile.whatsapp || shopProfile.phone}
                      </span>
                      {shopProfile.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-[#E8C252]" /> {shopProfile.email}
                        </span>
                      )}
                      {udyamNo && (
                        <span className="text-[10px] font-mono text-[#F5D061]/90 border border-[#D4AF37]/40 px-2 py-0.5 rounded-md bg-white/5">
                          UDYAM: {udyamNo}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-1.5">
                  <div className="inline-block border border-[#D4AF37] bg-[#D4AF37]/15 px-3.5 py-1 rounded-lg">
                    <span className="text-[11px] font-black tracking-[0.22em] uppercase text-[#F6D776]">
                      {docHeading}
                    </span>
                  </div>
                  <div className="pt-1">
                    <p className="text-[9.5px] uppercase tracking-[0.18em] text-slate-400 font-bold">Bill Number</p>
                    <p className="text-base sm:text-lg font-mono font-black text-white tracking-wide">{bill.id}</p>
                  </div>
                  <p className="text-[11px] text-slate-300 font-semibold">
                    Date: <span className="text-white font-mono font-bold">{formatBillBookDate(bill.date)}</span>
                  </p>
                  {!isQuote && (
                    <div className="pt-0.5 flex flex-col items-end gap-1">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide ${
                        bill.status === 'PAID'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                          : bill.status === 'PARTIAL'
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50'
                            : 'bg-amber-500/20 text-[#F6D776] border border-[#D4AF37]/60'
                      }`}>
                        <CheckCircle2 className="w-3 h-3" /> {bill.status} • {bill.paymentMode}
                      </span>
                      {payDaysInfo && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                          <Clock className="w-3 h-3 text-[#E8C252]" /> {payDaysInfo.label}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Client & Payable Summary Deck */}
            <div className="px-6 py-4 bg-[#FAF8F3] border-b border-[#E7DEC8] grid grid-cols-12 gap-4 items-center">
              <div className="col-span-7 border-l-[3px] border-[#C8962E] pl-3.5 space-y-1">
                <p className="text-[9.5px] font-black uppercase tracking-[0.2em] text-[#9A7209]">
                  {isQuote ? 'Quotation Prepared For' : 'Billed To'}
                </p>
                <p className="text-base sm:text-lg font-black text-stone-950 uppercase tracking-tight leading-snug">
                  {bill.customerName}
                </p>
                {effectiveAddress && (
                  <p className="text-[11.5px] text-stone-600 font-medium leading-snug">{effectiveAddress}</p>
                )}
                <div className="flex flex-wrap gap-x-3.5 gap-y-0.5 text-[11px] text-stone-700 font-semibold pt-0.5">
                  {effectivePhone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3 text-[#B8860B]" /> {effectivePhone}</span>}
                  {effectiveWhatsapp && effectiveWhatsapp !== effectivePhone && (
                    <span className="inline-flex items-center gap-1"><MessageCircle className="w-3 h-3 text-emerald-700" /> {effectiveWhatsapp}</span>
                  )}
                  {effectiveEmail && <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3 text-stone-500" /> {effectiveEmail}</span>}
                </div>
                {(bill.courierName || bill.lrNumber || bill.dispatchDate) && (
                  <div className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-1 rounded-md bg-white border border-[#D4AF37]/50 text-[10.5px] font-bold text-stone-800">
                    <Truck className="w-3.5 h-3.5 text-[#B8860B]" />
                    <span>{bill.courierName || 'Dispatch'}</span>
                    {bill.lrNumber && <span className="text-[#9A7209] font-mono">• LR: {bill.lrNumber}</span>}
                    {bill.dispatchDate && <span className="text-stone-500">• {bill.dispatchDate}</span>}
                  </div>
                )}
              </div>

              <div className="col-span-5 flex justify-end">
                <div className="bg-[#0B1120] text-white rounded-xl px-4 py-3 border border-[#D4AF37]/70 min-w-[200px] text-right shadow-sm">
                  <p className="text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-[#E8C252]">
                    {isQuote ? 'Estimated Amount' : (balanceDue > 0 && paidAmount > 0 ? 'Balance Payable' : 'Grand Total')}
                  </p>
                  <p className="text-2xl font-mono font-black text-white mt-0.5 tracking-tight">
                    {formatINR(!isQuote && balanceDue > 0 && paidAmount > 0 ? balanceDue : netTotal)}
                  </p>
                  {!isQuote && paidAmount > 0 && balanceDue > 0 ? (
                    <p className="text-[10px] text-slate-300 mt-1 pt-1 border-t border-white/15">
                      Total: {formatINR(netTotal)} • Paid: <span className="text-emerald-300 font-bold">{formatINR(paidAmount)}</span>
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {itemRows.length} Item{itemRows.length === 1 ? '' : 's'} • Verified Invoice
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Luxury Items Table with Subtle Watermark */}
            <div className="relative px-6 pt-5 pb-4 bg-white">
              {showWatermark && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  {shopProfile.billLogoImage ? (
                    <img src={shopProfile.billLogoImage} alt="" className="w-48 h-48 object-contain opacity-[0.045]" />
                  ) : (
                    <JJRoyalCrest className="w-48 h-48" variant="light" opacity={0.045} />
                  )}
                </div>
              )}

              <table className="w-full border-collapse relative z-10 text-xs">
                <thead>
                  <tr className="bg-[#0B1120] text-[#F5D061] text-[10px] font-black uppercase tracking-[0.14em]">
                    <th className="py-2.5 px-3 text-center rounded-l-lg w-11">#</th>
                    <th className="py-2.5 px-3 text-left">Particulars / Description</th>
                    <th className="py-2.5 px-2.5 text-center w-24">Qty</th>
                    <th className="py-2.5 px-3 text-right w-28">Rate (₹)</th>
                    <th className="py-2.5 px-3 text-right rounded-r-lg w-32">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80">
                  {itemRows.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? 'bg-[#FCFBF7]' : 'bg-white'}>
                      <td className="py-2.5 px-3 text-center font-mono text-[11px] font-bold text-stone-400">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-stone-900">
                        <span>{item.name}</span>
                        {item.unit && item.unit !== 'Pcs' && (
                          <span className="ml-1.5 text-[10px] font-semibold text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded">
                            {item.unit}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-bold text-stone-800">
                        {item.qty} <span className="text-[10px] font-normal text-stone-500">{item.unit || 'Pcs'}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-stone-700">{fmtPlain(item.rate)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-extrabold text-stone-950">{fmtPlain(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Editorial Summary + Payment + Signature Grid */}
              <div className="mt-6 pt-5 border-t border-[#E7DEC8] grid grid-cols-12 gap-5 items-start relative z-10">
                <div className="col-span-7 space-y-3">
                  <div className="bg-[#FAF8F3] border border-[#E2D5B5] rounded-xl p-3 flex items-center gap-3.5">
                    {qrSrc ? (
                      <div className="p-1 bg-white rounded-lg border-2 border-[#C8962E]/60 shrink-0 shadow-sm">
                        <img src={qrSrc} alt="UPI QR" className="w-20 h-20 object-contain" />
                      </div>
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-white border border-[#E2D5B5] flex items-center justify-center text-[#9A7209] shrink-0">
                        <QrCode className="w-9 h-9" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#9A7209]">Instant UPI Payment</p>
                      <p className="text-xs font-extrabold text-stone-900">Scan via PhonePe / GPay / Paytm</p>
                      {shopProfile.upiId && (
                        <p className="text-[11px] font-mono font-bold text-[#0B1120] bg-white border border-[#D4AF37]/60 px-2 py-0.5 rounded inline-block break-all">
                          {shopProfile.upiId}
                        </p>
                      )}
                      {shopProfile.bankAccountNo && (
                        <div className="pt-1 text-[10px] text-stone-600 leading-snug flex items-start gap-1">
                          <Landmark className="w-3 h-3 text-[#9A7209] shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-stone-800">{shopProfile.bankName || 'AU Small Finance Bank'}</strong><br />
                            A/c: <span className="font-mono font-bold text-stone-900">{shopProfile.bankAccountNo}</span> • IFSC: <span className="font-mono font-bold text-stone-900">{shopProfile.bankIfsc}</span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200 rounded-xl px-3.5 py-2.5">
                    <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#9A7209]">Amount in Words</p>
                    <p className="text-xs font-extrabold text-stone-900 mt-0.5">{numberToIndianWords(netTotal)}</p>
                  </div>
                </div>

                <div className="col-span-5 space-y-4">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-stone-600 px-1">
                      <span className="font-semibold">Subtotal</span>
                      <span className="font-mono font-bold text-stone-900">{formatINR(subtotal)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-red-600 px-1">
                        <span className="font-semibold">Discount</span>
                        <span className="font-mono font-bold">-{formatINR(discount)}</span>
                      </div>
                    )}
                    <div className="mt-2 bg-[#0B1120] text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between border border-[#D4AF37]">
                      <span className="text-[10.5px] font-black uppercase tracking-[0.14em] text-[#F5D061]">Grand Total</span>
                      <span className="text-lg font-mono font-black text-white">{formatINR(netTotal)}</span>
                    </div>
                    {!isQuote && paidAmount > 0 && balanceDue > 0 && (
                      <div className="pt-1.5 px-1 space-y-1 text-[11px]">
                        <div className="flex justify-between text-emerald-700 font-bold">
                          <span>Paid ({bill.paidMode || bill.paymentMode})</span>
                          <span className="font-mono">{formatINR(paidAmount)}</span>
                        </div>
                        <div className="flex justify-between text-red-600 font-black">
                          <span>Balance Due</span>
                          <span className="font-mono">{formatINR(balanceDue)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 text-right flex flex-col items-end">
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-stone-500">
                      For {shopProfile.name}
                    </p>
                    {shopProfile.stampImage ? (
                      <img src={shopProfile.stampImage} alt="Stamp / Sign" className="h-14 max-w-[140px] object-contain my-1" />
                    ) : (
                      <div className="h-10" />
                    )}
                    <div className="w-40 border-t-2 border-[#0B1120] pt-1">
                      <p className="text-[11px] font-black text-stone-900">{shopProfile.adminName || 'Authorised Signatory'}</p>
                      <p className="text-[9.5px] font-semibold text-[#9A7209]">Authorised Signatory</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#FAF8F3] border-t border-[#E7DEC8] px-6 py-2.5 flex items-center justify-between gap-4 text-[10px] text-stone-600">
              <p className="leading-snug flex-1">
                <strong className="text-stone-900 uppercase tracking-wider text-[9.5px]">Terms:</strong>{' '}
                {bill.customNote || shopProfile.defaultBillNote || '1. Goods once sold will be adjusted via Credit Note only. 2. Subject to Jabalpur Jurisdiction.'}
              </p>
              <span className="font-black text-[#0B1120] tracking-widest shrink-0">E. &amp; O.E.</span>
            </div>
            <div className="h-1 bg-gradient-to-r from-[#0B1120] via-[#D4AF37] to-[#0B1120]" />
          </div>
        ) : templateMode === 'modern' ? (
          /* ================================================================== */
          /* TEMPLATE 2: SWISS STUDIO MINIMALIST (ULTRA-CLEAN PRINT & PDF)      */
          /* ================================================================== */
          <div className="print-sheet bg-white text-stone-900 rounded-2xl overflow-hidden shadow-2xl border border-stone-200">
            <div className="flex h-1.5">
              <div className="w-2/3 bg-stone-950" />
              <div className="w-1/3 bg-[#D97706]" />
            </div>

            <div className="p-6 sm:p-7 space-y-5 relative">
              {showWatermark && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  {shopProfile.billLogoImage ? (
                    <img src={shopProfile.billLogoImage} alt="" className="w-48 h-48 object-contain opacity-[0.04]" />
                  ) : (
                    <JJRoyalCrest className="w-48 h-48" variant="light" opacity={0.04} />
                  )}
                </div>
              )}

              <div className="relative z-10 flex items-start justify-between gap-6 pb-5 border-b-2 border-stone-950">
                <div className="flex items-start gap-3.5 min-w-0">
                  {shopProfile.billLogoImage ? (
                    <img src={shopProfile.billLogoImage} alt="Logo" className="h-14 w-auto max-w-[80px] object-contain shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-stone-950 text-[#F5D061] flex items-center justify-center font-black text-xl tracking-tight shrink-0">
                      JJ
                    </div>
                  )}
                  <div className="space-y-0.5 min-w-0">
                    <h1 className="text-2xl font-black tracking-tight text-stone-950 uppercase leading-none">
                      {shopProfile.name}
                    </h1>
                    {shopProfile.tagline && (
                      <p className="text-[11px] font-bold text-[#B45309] tracking-wide pt-0.5">{shopProfile.tagline}</p>
                    )}
                    <p className="text-[11px] text-stone-600 leading-snug max-w-sm pt-0.5">{shopProfile.address}</p>
                    <p className="text-[11px] text-stone-700 font-semibold">
                      Ph: {shopProfile.whatsapp || shopProfile.phone}
                      {shopProfile.email ? `  •  ${shopProfile.email}` : ''}
                    </p>
                    {udyamNo && <p className="text-[10px] font-mono font-bold text-stone-500">Udyam Regn: {udyamNo}</p>}
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="w-2.5 h-2.5 bg-[#D97706] inline-block" />
                    <span className="text-xl sm:text-2xl font-black tracking-[0.14em] uppercase text-stone-950 leading-none">
                      {docHeading}
                    </span>
                  </div>
                  <div className="text-[11px] space-y-0.5 text-stone-600">
                    <p>No.: <strong className="font-mono text-stone-950 text-xs">{bill.id}</strong></p>
                    <p>Date: <strong className="font-mono text-stone-950">{formatBillBookDate(bill.date)}</strong></p>
                    {!isQuote && (
                      <p>
                        Status:{' '}
                        <strong className={
                          bill.status === 'PAID'
                            ? 'text-emerald-700'
                            : bill.status === 'PARTIAL'
                              ? 'text-sky-700'
                              : 'text-[#B45309]'
                        }>
                          {bill.status} ({bill.paymentMode})
                        </strong>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="relative z-10 grid grid-cols-12 gap-4 items-end pb-4 border-b border-stone-200">
                <div className="col-span-7 space-y-0.5">
                  <p className="text-[9.5px] font-black uppercase tracking-[0.2em] text-stone-400">
                    {isQuote ? 'Prepared For' : 'Billed To'}
                  </p>
                  <p className="text-base font-black text-stone-950 uppercase">{bill.customerName}</p>
                  {effectiveAddress && <p className="text-xs text-stone-600">{effectiveAddress}</p>}
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-stone-700 font-semibold">
                    {effectivePhone && <span>Ph: {effectivePhone}</span>}
                    {effectiveEmail && <span>• {effectiveEmail}</span>}
                  </div>
                  {(bill.courierName || bill.lrNumber) && (
                    <p className="text-[10.5px] font-bold text-[#B45309] pt-1">
                      Dispatch: {bill.courierName || 'Transport'} {bill.lrNumber ? `• LR: ${bill.lrNumber}` : ''} {bill.dispatchDate ? `• ${bill.dispatchDate}` : ''}
                    </p>
                  )}
                </div>

                <div className="col-span-5 text-right">
                  <p className="text-[9.5px] font-black uppercase tracking-[0.2em] text-stone-400">
                    {isQuote ? 'Estimated Total' : 'Total Payable'}
                  </p>
                  <p className="text-3xl font-mono font-black text-stone-950 tracking-tight leading-none mt-1">
                    {formatINR(netTotal)}
                  </p>
                  {!isQuote && paidAmount > 0 && balanceDue > 0 && (
                    <p className="text-[10.5px] font-bold text-stone-600 mt-1">
                      Paid <span className="text-emerald-700">{formatINR(paidAmount)}</span> • Due <span className="text-red-600">{formatINR(balanceDue)}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="relative z-10">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-y-2 border-stone-950 text-[10px] font-black uppercase tracking-[0.14em] text-stone-950">
                      <th className="py-2.5 px-2 text-left w-10">#</th>
                      <th className="py-2.5 px-2 text-left">Item Description</th>
                      <th className="py-2.5 px-2 text-center w-24">Qty</th>
                      <th className="py-2.5 px-2 text-right w-28">Rate (₹)</th>
                      <th className="py-2.5 px-2 text-right w-32">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {itemRows.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-3 px-2 font-mono text-[11px] text-stone-400 font-bold">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-2 font-bold text-stone-950">{item.name}</td>
                        <td className="py-3 px-2 text-center font-semibold text-stone-700">
                          {item.qty} {item.unit || 'Pcs'}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-stone-700">{fmtPlain(item.rate)}</td>
                        <td className="py-3 px-2 text-right font-mono font-extrabold text-stone-950">{fmtPlain(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="relative z-10 pt-4 border-t-2 border-stone-950 grid grid-cols-12 gap-6 items-start">
                <div className="col-span-7 space-y-3">
                  <div className="flex items-center gap-3.5">
                    {qrSrc ? (
                      <img src={qrSrc} alt="UPI QR" className="w-20 h-20 rounded-lg border border-stone-300 p-1 bg-white object-contain shrink-0" />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-stone-100 flex items-center justify-center text-stone-600 shrink-0">
                        <QrCode className="w-8 h-8" />
                      </div>
                    )}
                    <div className="text-[11px] space-y-0.5 min-w-0">
                      <p className="text-[9.5px] font-black uppercase tracking-[0.18em] text-[#B45309]">Scan &amp; Pay (UPI / Bank)</p>
                      {shopProfile.upiId && <p className="font-mono font-black text-stone-950 text-xs">{shopProfile.upiId}</p>}
                      {shopProfile.bankAccountNo && (
                        <p className="text-[10.5px] text-stone-600 leading-snug pt-0.5">
                          <strong>{shopProfile.bankName || 'AU Small Finance Bank'}</strong><br />
                          A/c: <span className="font-mono text-stone-900 font-bold">{shopProfile.bankAccountNo}</span> • IFSC: <span className="font-mono text-stone-900 font-bold">{shopProfile.bankIfsc}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-stone-200 text-[11px]">
                    <span className="text-[9px] font-black uppercase tracking-[0.18em] text-stone-400 block">Amount in Words</span>
                    <span className="font-bold text-stone-900">{numberToIndianWords(netTotal)}</span>
                  </div>
                </div>

                <div className="col-span-5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span className="font-mono font-bold text-stone-900">{formatINR(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount</span>
                      <span className="font-mono font-bold">-{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline pt-2.5 mt-1 border-t-2 border-stone-950">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-stone-950">Total</span>
                    <span className="text-xl font-mono font-black text-stone-950">{formatINR(netTotal)}</span>
                  </div>
                  {!isQuote && paidAmount > 0 && balanceDue > 0 && (
                    <div className="pt-1.5 space-y-0.5 text-[11px] border-t border-stone-200">
                      <div className="flex justify-between text-emerald-700 font-bold"><span>Paid Now</span><span className="font-mono">{formatINR(paidAmount)}</span></div>
                      <div className="flex justify-between text-red-600 font-extrabold"><span>Balance Due</span><span className="font-mono">{formatINR(balanceDue)}</span></div>
                    </div>
                  )}

                  <div className="pt-5 text-right flex flex-col items-end">
                    {shopProfile.stampImage ? (
                      <img src={shopProfile.stampImage} alt="Stamp / Sign" className="h-14 max-w-[135px] object-contain mb-1" />
                    ) : (
                      <div className="h-8" />
                    )}
                    <div className="w-36 border-t border-stone-900 pt-1">
                      <p className="text-[11px] font-black text-stone-950">{shopProfile.adminName || shopProfile.name}</p>
                      <p className="text-[9.5px] text-stone-500">Authorised Signatory</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 pt-3 border-t border-stone-200 flex items-center justify-between gap-4 text-[10px] text-stone-500">
                <p className="leading-snug flex-1">
                  <strong className="text-stone-800">Terms:</strong>{' '}
                  {bill.customNote || shopProfile.defaultBillNote || '1. Goods once sold will be adjusted via Credit Note only. 2. Subject to Jabalpur Jurisdiction.'}
                </p>
                <span className="font-black text-stone-800 shrink-0">E. &amp; O.E.</span>
              </div>
            </div>
          </div>
        ) : (
          /* ================================================================== */
          /* TEMPLATE 3: ROYAL HERITAGE LETTERHEAD (UPGRADED DOUBLE-FRAME BILL) */
          /* ================================================================== */
          <div className="print-sheet bg-white text-[#121B3A] rounded-xl overflow-hidden shadow-2xl p-3 sm:p-4">
            <div className="border-[2px] border-[#121B3A] p-[3px] bg-white">
              <div className="border border-[#C8962E] flex flex-col bg-white">
                <div className="grid grid-cols-3 items-center px-4 py-2 bg-[#FBF8F0] border-b border-[#C8962E]/50 gap-2">
                  <div className="text-[10px] font-extrabold text-[#121B3A] leading-tight">
                    {udyamNo ? <span>Udyam: <span className="font-mono">{udyamNo}</span></span> : <span>Original Copy</span>}
                  </div>
                  <div className="text-center">
                    <span className="inline-block px-3 py-0.5 rounded-full border border-[#C8962E] bg-[#121B3A] text-[#F6D776] text-[10px] font-black tracking-[0.2em] uppercase">
                      {docHeading}
                    </span>
                  </div>
                  <div className="flex justify-end items-center gap-1.5 text-[11px] font-black text-[#121B3A]">
                    <Phone className="w-3 h-3 text-[#B8860B]" />
                    <span>{shopProfile.whatsapp || shopProfile.phone}</span>
                  </div>
                </div>

                <div className="px-5 pt-4 pb-3 text-center bg-gradient-to-b from-[#FBF8F0]/60 to-white">
                  <div className="flex items-center justify-center gap-3.5">
                    {shopProfile.billLogoImage ? (
                      <img src={shopProfile.billLogoImage} alt="JJ Logo" className="h-14 w-auto object-contain shrink-0" />
                    ) : (
                      <JJRoyalCrest className="w-12 h-12 shrink-0" variant="light" />
                    )}
                    <div className="text-left sm:text-center">
                      <h1 className="text-2xl sm:text-[34px] font-black tracking-[0.06em] text-[#121B3A] leading-none uppercase">
                        {shopProfile.name}
                      </h1>
                      <p className="text-[10.5px] sm:text-xs font-extrabold text-[#9A7209] tracking-[0.12em] uppercase mt-1">
                        {shopProfile.tagline}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex justify-center">
                    <div className="bg-[#121B3A] text-white border border-[#C8962E] text-[10px] sm:text-[10.5px] font-semibold px-4 py-1 rounded-full tracking-wide">
                      {shopProfile.address}
                    </div>
                  </div>
                </div>

                <div className="mx-4 mb-3 rounded-lg border border-[#121B3A]/25 bg-[#FAFBFD] grid grid-cols-12 divide-x divide-[#121B3A]/20 text-xs">
                  <div className="col-span-8 p-2.5 space-y-0.5">
                    <p className="text-[9px] font-black uppercase tracking-[0.16em] text-[#9A7209]">M/s. Party Details</p>
                    <p className="text-sm font-black text-stone-950 uppercase tracking-wide">{bill.customerName}</p>
                    {msLine2 && <p className="text-[11px] font-semibold text-stone-600">{msLine2}</p>}
                  </div>
                  <div className="col-span-4 p-2.5 space-y-1 bg-[#FBF8F0]/70">
                    <div className="flex justify-between items-center gap-1">
                      <span className="text-[10px] font-bold text-stone-500 uppercase">Bill No.</span>
                      <span className="text-xs font-mono font-black text-[#B91C1C]">{bill.id}</span>
                    </div>
                    <div className="flex justify-between items-center gap-1">
                      <span className="text-[10px] font-bold text-stone-500 uppercase">Date</span>
                      <span className="text-[11px] font-mono font-bold text-stone-900">{formatBillBookDate(bill.date)}</span>
                    </div>
                    {!isQuote && (
                      <div className="flex justify-between items-center gap-1">
                        <span className="text-[10px] font-bold text-stone-500 uppercase">Status</span>
                        <span className={`text-[10px] font-black ${bill.status === 'PAID' ? 'text-emerald-700' : 'text-[#9A7209]'}`}>
                          {bill.status} ({bill.paymentMode})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative border-t-[1.5px] border-b-[1.5px] border-[#121B3A]">
                  {showWatermark && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden pt-6">
                      {shopProfile.billLogoImage ? (
                        <img src={shopProfile.billLogoImage} alt="" className="w-44 h-44 object-contain opacity-[0.05]" />
                      ) : (
                        <JJRoyalCrest className="w-44 h-44" variant="light" opacity={0.05} />
                      )}
                    </div>
                  )}

                  <table className="w-full border-collapse table-fixed relative z-10">
                    <colgroup>
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '12%' }} />
                      <col style={{ width: '48%' }} />
                      <col style={{ width: '15%' }} />
                      <col style={{ width: '17%' }} />
                    </colgroup>
                    <thead>
                      <tr className="bg-[#121B3A] text-[#F6D776] text-[10px] font-black uppercase tracking-[0.14em]">
                        <th className="py-2.5 px-1 text-center border-r border-white/15">S.No</th>
                        <th className="py-2.5 px-1.5 text-center border-r border-white/15">Qty</th>
                        <th className="py-2.5 px-3 text-left border-r border-white/15">Particulars</th>
                        <th className="py-2.5 px-2 text-right border-r border-white/15">Rate (₹)</th>
                        <th className="py-2.5 px-2.5 text-right">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {itemRows.map((item, idx) => (
                        <tr key={idx} className={`text-xs text-stone-900 font-semibold border-b border-[#121B3A]/15 ${idx % 2 === 1 ? 'bg-[#FBF8F0]/45' : ''}`}>
                          <td className="py-2 px-1 text-center font-mono text-[11px] text-stone-500 border-r border-[#121B3A]/20">{idx + 1}</td>
                          <td className="py-2 px-1.5 text-center font-bold border-r border-[#121B3A]/20">{item.qty}</td>
                          <td className="py-2 px-3 text-left font-bold text-stone-950 border-r border-[#121B3A]/20 break-words">
                            {item.name}
                            {item.unit && item.unit !== 'Pcs' && (
                              <span className="text-[10px] font-normal text-stone-500 ml-1">({item.unit})</span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-right font-mono border-r border-[#121B3A]/20">{fmtPlain(item.rate)}</td>
                          <td className="py-2 px-2.5 text-right font-mono font-extrabold text-stone-950">{fmtPlain(item.total)}</td>
                        </tr>
                      ))}

                      {Array.from({ length: fillerCount }).map((_, idx) => (
                        <tr key={`empty-${idx}`} className="h-[22px]">
                          <td className="border-r border-[#121B3A]/15">&nbsp;</td>
                          <td className="border-r border-[#121B3A]/15">&nbsp;</td>
                          <td className="border-r border-[#121B3A]/15">&nbsp;</td>
                          <td className="border-r border-[#121B3A]/15">&nbsp;</td>
                          <td>&nbsp;</td>
                        </tr>
                      ))}

                      {discount > 0 && (
                        <>
                          <tr className="border-t border-[#121B3A]/30 text-xs font-bold bg-[#FBF8F0]/60">
                            <td colSpan={3} className="py-1.5 px-3 border-r border-[#121B3A]/20" />
                            <td className="py-1.5 px-2 text-right text-[#121B3A] border-r border-[#121B3A]/20">Subtotal</td>
                            <td className="py-1.5 px-2.5 text-right font-mono">{fmtPlain(subtotal)}</td>
                          </tr>
                          <tr className="border-t border-[#121B3A]/15 text-xs font-bold bg-[#FBF8F0]/60 text-red-700">
                            <td colSpan={3} className="py-1.5 px-3 border-r border-[#121B3A]/20" />
                            <td className="py-1.5 px-2 text-right border-r border-[#121B3A]/20">Discount</td>
                            <td className="py-1.5 px-2.5 text-right font-mono">-{fmtPlain(discount)}</td>
                          </tr>
                        </>
                      )}

                      <tr className="border-t-[1.5px] border-[#121B3A] bg-[#121B3A] text-white">
                        <td colSpan={3} className="py-2.5 px-3 border-r border-white/15 text-[11px] font-semibold text-slate-200">
                          {!isQuote && (
                            paidAmount > 0 && balanceDue > 0
                              ? <span>Paid: <strong className="text-emerald-300">{formatINR(paidAmount)}</strong> &nbsp;•&nbsp; Balance Due: <strong className="text-[#F6D776]">{formatINR(balanceDue)}</strong></span>
                              : <span>Mode: <strong className="text-white">{bill.paymentMode}</strong> &nbsp;•&nbsp; Status: <strong className="text-[#F6D776]">{bill.status}</strong></span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center text-xs font-black uppercase tracking-wider text-[#F6D776] border-r border-white/15">
                          Total ₹
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-base font-black text-white font-mono">
                          {fmtPlain(netTotal)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-12 items-stretch">
                  <div className="col-span-4 sm:col-span-3 border-r border-[#C8962E]/60 p-3 flex flex-col items-center justify-center text-center bg-[#FBF8F0]/50">
                    {qrSrc ? (
                      <img src={qrSrc} alt="Scan QR" className="w-24 h-24 object-contain border border-[#C8962E]/60 rounded-md p-0.5 bg-white" />
                    ) : (
                      <div className="w-24 h-24 bg-slate-100 flex items-center justify-center text-[#121B3A] rounded-md">
                        <QrCode className="w-11 h-11" />
                      </div>
                    )}
                    <p className="text-[9.5px] font-black text-[#121B3A] mt-1.5 uppercase tracking-wider">Scan To Pay (UPI)</p>
                    {shopProfile.upiId && <p className="text-[8.5px] font-mono font-bold text-stone-600 mt-0.5 break-all">{shopProfile.upiId}</p>}
                  </div>

                  <div className="col-span-8 sm:col-span-9 p-3.5 flex flex-col justify-between gap-3">
                    <div className="border-b border-[#C8962E]/50 pb-1.5">
                      <span className="text-[10px] font-black text-[#9A7209] uppercase tracking-wider mr-1.5">Rupees (in words):</span>
                      <span className="text-xs font-extrabold text-stone-950">{numberToIndianWords(netTotal)}</span>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
                      <div className="text-[11px] text-[#121B3A] leading-relaxed">
                        <p className="font-black uppercase text-[9.5px] tracking-widest text-[#9A7209] mb-0.5">Bank Details</p>
                        <p className="font-bold text-stone-900">{shopProfile.bankName || 'AU Small Finance Bank, Jabalpur'}</p>
                        <p className="font-semibold">A/c No.: <span className="font-mono font-bold text-stone-950">{shopProfile.bankAccountNo || '2302232752160154'}</span></p>
                        <p className="font-semibold">IFSC: <span className="font-mono font-bold text-stone-950">{shopProfile.bankIfsc || 'AUBL0002327'}</span></p>
                      </div>

                      <div className="text-center min-w-[145px] flex flex-col items-center">
                        <p className="text-[10px] font-extrabold text-[#121B3A] mb-1">For {shopProfile.name}</p>
                        {shopProfile.stampImage ? (
                          <img src={shopProfile.stampImage} alt="Signature" className="h-12 max-w-[140px] object-contain mb-0.5" />
                        ) : (
                          <div className="h-10" />
                        )}
                        <div className="w-full border-t-[1.5px] border-[#121B3A] pt-0.5 text-[10px] font-black text-[#121B3A]">
                          Authorised Signatory
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#C8962E]/60 bg-[#FBF8F0] px-4 py-2 flex items-center justify-between gap-4 text-[9.5px] text-stone-700">
                  <p className="leading-snug flex-1">
                    <strong className="text-[#121B3A]">Terms:</strong>{' '}
                    {bill.customNote || shopProfile.defaultBillNote || '1. Goods once sold will be adjusted via Credit Note only. 2. Subject to Jabalpur Jurisdiction.'}
                  </p>
                  <span className="font-black text-[#121B3A] shrink-0">E. &amp; O.E.</span>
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
