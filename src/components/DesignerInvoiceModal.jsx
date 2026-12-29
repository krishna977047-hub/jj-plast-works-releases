import React from 'react';
import { X, Printer, MessageCircle, Mail, QrCode, CheckCircle2, Sparkles } from 'lucide-react';
import { formatINR, openWhatsApp, openEmail, getDynamicUpiQrUrl } from '../utils/format';

export default function DesignerInvoiceModal({ bill, shopProfile, onClose }) {
  if (!bill) return null;

  const gstRate = bill.gstRate ?? 18;
  const qrSrc = shopProfile.upiQrImage || getDynamicUpiQrUrl(shopProfile.upiId, shopProfile.name, bill.grandTotal, `Bill ${bill.id}`);

  const buildBillText = () => {
    const lines = bill.items
      .map((i, idx) => `${idx + 1}. ${i.name} — ${i.qty} ${i.unit || 'Pcs'} x ${formatINR(i.rate)} = ${formatINR(i.total)}`)
      .join('\n');
    return `*${shopProfile.name}*\n_${shopProfile.tagline}_\n${shopProfile.address}\nPh: ${shopProfile.phone}\n==============================\n*${bill.gstEnabled ? `TAX INVOICE (GST ${gstRate}%)` : 'FINAL BILL / ESTIMATE'}*\nBill No: ${bill.id}\nDate: ${bill.date}\nParty: *${bill.customerName}*\n==============================\n${lines}\n------------------------------\nSubtotal: ${formatINR(bill.subtotal)}${bill.discount > 0 ? `\nDiscount: -${formatINR(bill.discount)}` : ''}${bill.gstEnabled ? `\nGST (${gstRate}%): ${formatINR(bill.gstAmount)}` : ''}\n*GRAND TOTAL: ${formatINR(bill.grandTotal)}*\nStatus: ${bill.status} (${bill.paymentMode})\n==============================${shopProfile.upiId ? `\nPay via UPI ID: *${shopProfile.upiId}*` : ''}\nThank you for your business!`;
  };

  const handleWhatsApp = () => {
    const phone = bill.customerPhone || prompt('Party ka WhatsApp number dalein:');
    if (!phone) return;
    openWhatsApp(phone, buildBillText());
  };

  const handleEmail = () => {
    const email = bill.customerEmail || prompt('Party ka Email address dalein:') || '';
    openEmail(email, `Invoice ${bill.id} from ${shopProfile.name}`, buildBillText().replace(/\*/g, '').replace(/_/g, ''));
  };

  return (
    <div className="print-modal-wrapper fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="print-sheet w-full max-w-3xl my-auto">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 mb-3 bg-[#141923] border border-yellow-400/40 rounded-2xl p-3">
          <div className="flex items-center gap-2 text-yellow-400 text-xs font-bold">
            <Sparkles className="w-4 h-4" /> Designer Bill Ready
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleWhatsApp} className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4" /> Send to WhatsApp
            </button>
            <button onClick={handleEmail} className="px-3.5 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs flex items-center gap-1.5">
              <Mail className="w-4 h-4" /> Send to Email
            </button>
            <button onClick={() => window.print()} className="px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button onClick={onClose} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="print-sheet bg-white text-slate-900 rounded-2xl overflow-hidden shadow-2xl border-2 border-yellow-400">
          <div className="bg-[#0D1017] text-white p-6 flex flex-wrap justify-between items-start gap-4 border-b-4 border-yellow-400">
            <div className="flex items-start gap-3.5">
              <img src="./logo.png" alt="Logo" className="w-14 h-14 rounded-xl bg-white p-1 border-2 border-yellow-400 object-contain shrink-0" />
              <div>
                <h1 className="text-2xl font-black tracking-wide text-yellow-400">{shopProfile.name}</h1>
              <p className="text-xs text-slate-300 font-medium mt-0.5">{shopProfile.tagline}</p>
              <p className="text-[11px] text-slate-400 mt-2 max-w-sm">{shopProfile.address}</p>
              <p className="text-[11px] text-slate-300 mt-1">Mob: <span className="text-yellow-300 font-semibold">{shopProfile.phone}</span> • Email: {shopProfile.email}</p>
                {bill.gstEnabled && shopProfile.gstin && <p className="text-[10px] text-slate-400 mt-0.5">GSTIN: {shopProfile.gstin}</p>}
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded-full bg-yellow-400 text-black text-[11px] font-black tracking-wider">
                {bill.gstEnabled ? `TAX INVOICE (${gstRate}% GST)` : 'FINAL BILL'}
              </span>
              <p className="text-sm font-mono font-bold text-yellow-300 mt-2">{bill.id}</p>
              <p className="text-xs text-slate-300 mt-0.5">Date: {bill.date}</p>
              <span className={`inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${bill.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-yellow-500/20 text-yellow-300'}`}>
                <CheckCircle2 className="w-3 h-3" /> {bill.status} ({bill.paymentMode})
              </span>
            </div>
          </div>

          <div className="p-6 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Billed To (Party)</p>
              <p className="text-base font-extrabold text-slate-900 mt-0.5">{bill.customerName}</p>
              {bill.customerPhone && <p className="text-xs text-slate-600">WhatsApp: {bill.customerPhone}</p>}
              {bill.customerEmail && <p className="text-xs text-slate-600">Email: {bill.customerEmail}</p>}
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Total Payable</p>
              <p className="text-2xl font-black text-slate-900 mt-0.5">{formatINR(bill.grandTotal)}</p>
            </div>
          </div>

          <div className="p-6">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-yellow-400">
                  <th className="py-2.5 px-3 rounded-l-lg">#</th>
                  <th className="py-2.5 px-3">Item Description</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Rate (₹)</th>
                  <th className="py-2.5 px-3 text-right rounded-r-lg">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {bill.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-3 text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="py-3 px-3 font-bold text-slate-800">{item.name}</td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-700">{item.qty} {item.unit || ''}</td>
                    <td className="py-3 px-3 text-right text-slate-700">{formatINR(item.rate)}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900">{formatINR(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-6 pt-5 border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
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

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="font-bold text-slate-900">{formatINR(bill.subtotal)}</span></div>
                {bill.discount > 0 && <div className="flex justify-between text-red-600"><span>Discount / Chhoot</span><span className="font-bold">-{formatINR(bill.discount)}</span></div>}
                {bill.gstEnabled && <div className="flex justify-between text-slate-600"><span>GST ({gstRate}%)</span><span className="font-bold text-slate-900">{formatINR(bill.gstAmount)}</span></div>}
                <div className="flex justify-between items-center pt-2.5 mt-2 border-t-2 border-slate-900">
                  <span className="text-sm font-black text-slate-900">GRAND TOTAL</span>
                  <span className="text-xl font-black text-slate-900 bg-yellow-300 px-3 py-1 rounded-lg">{formatINR(bill.grandTotal)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex justify-between items-end text-[11px] text-slate-500">
              <p>Thank you for choosing <strong>{shopProfile.name}</strong>!</p>
              <div className="text-right"><p className="font-bold text-slate-800">{shopProfile.adminName}</p><p>Authorized Signatory</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
