import React, { useEffect, useState } from 'react';
import {
  Phone, MapPin, CheckCircle2, Clock, Printer, QrCode,
  Briefcase, BookOpen, FileText, CreditCard, RefreshCw, AlertTriangle,
} from 'lucide-react';
import { fetchPublicShare } from '../utils/cloudSync';
import { formatINR, getDynamicUpiQrUrl, numberToIndianWords } from '../utils/format';

const JOB_STAGES = ['Design', 'Printing', 'Ready', 'Delivered'];

export default function PublicShareViewer({ shareToken }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadShare = async () => {
    setLoading(true);
    setError('');
    try {
      const docData = await fetchPublicShare(shareToken);
      if (!docData) {
        setError('Yeh link expire ho chuka hai ya record nahi mila.');
      } else {
        setData(docData);
      }
    } catch (err) {
      setError(err?.message || 'Portal load nahi ho paya. Kripya internet check karein.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (shareToken) loadShare();
  }, [shareToken]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDF5] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-400 flex items-center justify-center text-stone-950 font-black text-lg shadow">
          JJ
        </div>
        <p className="text-sm font-black text-stone-900">Live Status Load Ho Raha Hai...</p>
        <p className="text-xs text-stone-500">JJ Plast Works Digital Portal</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#FFFDF5] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-sm w-full bg-white border-2 border-amber-300 rounded-2xl p-6 shadow-lg space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="text-base font-black text-stone-900">Link Open Nahi Ho Paya</h1>
          <p className="text-xs text-stone-600">{error || 'Record available nahi hai.'}</p>
          <button
            type="button"
            onClick={loadShare}
            className="px-4 py-2 rounded-xl bg-amber-400 text-stone-950 font-extrabold text-xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Dobara Try Karein
          </button>
        </div>
      </div>
    );
  }

  const shop = data.shop || {};
  const shopName = shop.name || 'JJ Plast Works';
  const upiId = shop.upiId || '';
  const payAmount =
    data.type === 'bill'
      ? Math.max(0, Number(data.balanceDue > 0 ? data.balanceDue : data.grandTotal || 0))
      : data.type === 'khata'
        ? Math.max(0, Number(data.due || 0))
        : Math.max(0, Number(data.due || 0));

  const upiPayUri = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(shopName)}${payAmount > 0 ? `&am=${payAmount.toFixed(2)}` : ''}&cu=INR&tn=${encodeURIComponent(data.title || 'JJ Plast Payment')}`
    : '';
  const qrUrl = upiId ? getDynamicUpiQrUrl(upiId, shopName, payAmount, data.title || 'Payment') : '';

  const stageIdx = data.type === 'job' ? Math.max(0, JOB_STAGES.indexOf(data.stage || 'Design')) : 0;

  return (
    <div className="min-h-screen bg-[#FFFDF5] text-stone-900 py-4 px-3 sm:py-8">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Royal Obsidian & Gold Shop Brand Header */}
        <div className="bg-[#0B1120] border border-[#D4AF37] rounded-2xl overflow-hidden shadow-xl text-white">
          <div className="h-1.5 bg-gradient-to-r from-[#9E7512] via-[#F6D776] to-[#B8860B]" />
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#D4AF37]/15 border border-[#D4AF37]/60 text-[#F6D776] text-[10px] font-black uppercase tracking-[0.16em]">
                  {data.type === 'bill' && <><FileText className="w-3 h-3" /> Digital Bill</>}
                  {data.type === 'khata' && <><BookOpen className="w-3 h-3" /> Live Khata Statement</>}
                  {data.type === 'job' && <><Briefcase className="w-3 h-3" /> Live Job Tracker</>}
                </span>
                <h1 className="text-xl sm:text-2xl font-black uppercase tracking-[0.06em] text-white">{shopName}</h1>
                {shop.tagline && <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F5D061]">{shop.tagline}</p>}
                {shop.address && (
                  <p className="text-[11px] text-slate-300 flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#E8C252] shrink-0 mt-0.5" /> <span>{shop.address}</span>
                  </p>
                )}
                {shop.phone && (
                  <p className="text-xs font-bold text-slate-100 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#E8C252]" /> {shop.phone}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print px-3 py-1.5 rounded-xl bg-[#D4AF37] text-stone-950 font-black text-xs flex items-center gap-1 shrink-0 shadow"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
            {data.updatedLabel && (
              <p className="text-[10px] font-semibold text-slate-400 mt-3 pt-2 border-t border-white/10 flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#E8C252]" /> Last Updated: {data.updatedLabel}
              </p>
            )}
          </div>
        </div>

        {/* TYPE 1: DIGITAL BILL VIEW */}
        {data.type === 'bill' && (
          <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap justify-between gap-2 border-b border-amber-200 pb-3 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase text-stone-500">Party / Customer</p>
                <p className="text-base font-black text-stone-950">{data.customerName}</p>
                {data.customerPhone && <p className="text-stone-600 font-semibold">{data.customerPhone}</p>}
              </div>
              <div className="text-right">
                <p className="font-mono font-black text-amber-800">{data.docId}</p>
                <p className="text-stone-600 font-semibold">Date: {data.date}</p>
                <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                  data.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-200 text-amber-950'
                }`}>
                  {data.status} ({data.paymentMode})
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b-2 border-amber-300 text-stone-500">
                    <th className="py-2 text-left">Item</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Rate</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100">
                  {(data.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-bold text-stone-900">{it.name}</td>
                      <td className="py-2 text-right">{it.qty} {it.unit || 'Pcs'}</td>
                      <td className="py-2 text-right font-mono">{formatINR(it.rate)}</td>
                      <td className="py-2 text-right font-mono font-extrabold text-stone-950">{formatINR(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 space-y-1 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span className="font-bold">{formatINR(data.subtotal)}</span></div>
              {Number(data.discount || 0) > 0 && (
                <div className="flex justify-between text-red-600"><span>Discount</span><span className="font-bold">-{formatINR(data.discount)}</span></div>
              )}
              <div className="flex justify-between text-base font-black border-t border-amber-300 pt-2 mt-1">
                <span>GRAND TOTAL</span>
                <span className="font-mono text-stone-950">{formatINR(data.grandTotal)}</span>
              </div>
              <p className="text-[10px] text-stone-500 italic">{numberToIndianWords(data.grandTotal)}</p>
              {Number(data.paidAmount || 0) > 0 && Number(data.balanceDue || 0) > 0 && (
                <div className="pt-2 border-t border-amber-200 space-y-0.5">
                  <div className="flex justify-between text-emerald-700 font-bold"><span>Paid</span><span>{formatINR(data.paidAmount)}</span></div>
                  <div className="flex justify-between text-red-600 font-black"><span>Balance Due</span><span>{formatINR(data.balanceDue)}</span></div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TYPE 2: LIVE KHATA STATEMENT VIEW */}
        {data.type === 'khata' && (
          <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="border-b border-amber-200 pb-3">
              <p className="text-[10px] font-bold uppercase text-stone-500">Party Khata</p>
              <h2 className="text-lg font-black text-stone-950">{data.partyName}</h2>
              {data.partyPhone && <p className="text-xs text-stone-600 font-semibold">{data.partyPhone}</p>}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-2.5">
                <p className="text-[10px] font-bold text-stone-500">Total Udhaar</p>
                <p className="text-sm sm:text-base font-black text-stone-900 mt-0.5">{formatINR(data.udhaar)}</p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                <p className="text-[10px] font-bold text-emerald-700">Total Jama</p>
                <p className="text-sm sm:text-base font-black text-emerald-700 mt-0.5">{formatINR(data.jama)}</p>
              </div>
              <div className="bg-amber-100 border-2 border-amber-400 rounded-xl p-2.5">
                <p className="text-[10px] font-black text-amber-950">Net Baki</p>
                <p className="text-sm sm:text-base font-black text-red-700 mt-0.5">{formatINR(data.due)}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-black text-stone-800">Recent Entries ({(data.ledger || []).length})</h3>
              <div className="divide-y divide-amber-100 border border-amber-200 rounded-xl overflow-hidden">
                {(data.ledger || []).length === 0 ? (
                  <p className="text-xs text-stone-500 text-center py-4">Koi entry nahi hai.</p>
                ) : (data.ledger || []).map((row, idx) => (
                  <div key={idx} className="p-2.5 bg-white flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 leading-snug">{row.particular || 'Entry'}</p>
                      <p className="text-[10px] text-stone-500">{row.date} {row.id ? `• ${row.id}` : ''}</p>
                    </div>
                    <div className="text-right shrink-0 font-mono font-black">
                      {Number(row.udhaar || 0) > 0 && <p className="text-amber-800">+{formatINR(row.udhaar)}</p>}
                      {Number(row.jama || 0) > 0 && <p className="text-emerald-700">-{formatINR(row.jama)} Jama</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TYPE 3: LIVE JOB ORDER TRACKER */}
        {data.type === 'job' && (
          <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-amber-200 pb-3">
              <div>
                <p className="text-[10px] font-mono font-bold text-amber-800">{data.jobId}</p>
                <h2 className="text-lg font-black text-stone-950">{data.client}</h2>
                <p className="text-xs font-bold text-stone-600">{data.serviceType}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black ${
                data.stage === 'Delivered' || data.stage === 'Ready'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-200 text-amber-950'
              }`}>
                Stage: {data.stage}
              </span>
            </div>

            {/* 4-Step Visual Progress Bar */}
            <div className="grid grid-cols-4 gap-1.5 py-2">
              {JOB_STAGES.map((st, idx) => {
                const done = idx <= stageIdx;
                return (
                  <div
                    key={st}
                    className={`rounded-xl p-2 text-center border-2 transition ${
                      done
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                        : 'bg-stone-50 border-stone-200 text-stone-400'
                    }`}
                  >
                    <CheckCircle2 className={`w-5 h-5 mx-auto mb-1 ${done ? 'text-emerald-600' : 'text-stone-300'}`} />
                    <p className="text-[10px] font-black leading-tight">{st}</p>
                  </div>
                );
              })}
            </div>

            <div className="bg-[#FFFDF5] border border-amber-200 rounded-xl p-3 space-y-1.5 text-xs">
              <p><strong className="text-stone-600">Work Details:</strong> <span className="font-bold text-stone-900">{data.description}</span></p>
              {data.deliveryDate && (
                <p><strong className="text-stone-600">Expected Delivery:</strong> <span className="font-bold text-amber-900">{data.deliveryDate}</span></p>
              )}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-amber-200 text-center">
                <div><p className="text-[10px] text-stone-500">Total</p><p className="font-black">{formatINR(data.totalAmount)}</p></div>
                <div><p className="text-[10px] text-emerald-700">Advance</p><p className="font-black text-emerald-700">{formatINR(data.advance)}</p></div>
                <div><p className="text-[10px] text-red-700">Balance</p><p className="font-black text-red-700">{formatINR(data.due)}</p></div>
              </div>
            </div>
          </div>
        )}

        {/* Direct UPI Pay Box (Shown when Balance Due > 0 and UPI ID configured) */}
        {upiId && payAmount > 0 && (
          <div className="bg-white border-2 border-emerald-400 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1.5 text-center sm:text-left">
              <p className="text-xs font-black text-emerald-900 flex items-center justify-center sm:justify-start gap-1.5">
                <CreditCard className="w-4 h-4 text-emerald-600" /> Instant UPI Payment
              </p>
              <p className="text-xs text-stone-600">UPI ID: <strong className="font-mono text-stone-900">{upiId}</strong></p>
              <p className="text-sm font-black text-stone-950">Amount: {formatINR(payAmount)}</p>
              <a
                href={upiPayUri}
                className="no-print inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow"
              >
                <QrCode className="w-4 h-4" /> Pay {formatINR(payAmount)} via UPI App
              </a>
            </div>
            {qrUrl && (
              <img src={qrUrl} alt="UPI QR" className="w-28 h-28 rounded-xl border border-amber-300 p-1 bg-white shrink-0" />
            )}
          </div>
        )}

        <p className="text-center text-[10px] text-stone-500 pb-6">
          Powered by <strong>{shopName}</strong> • Digital ERP Portal
        </p>
      </div>
    </div>
  );
}
