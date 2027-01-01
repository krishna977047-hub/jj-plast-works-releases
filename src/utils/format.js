export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export const getFinancialYear = (dateStr) => {
  const d = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(d.getTime())) return '2026-27';
  const y = d.getFullYear();
  const m = d.getMonth() + 1; // 1-12
  if (m >= 4) return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
  return `${y - 1}-${String(y % 100).padStart(2, '0')}`;
};

export const formatSerialId = (prefix, num, dateStr) => {
  const fy = getFinancialYear(dateStr);
  return `${prefix || 'JJ'}/${fy}/${String(num || 1).padStart(3, '0')}`;
};

export const numberToIndianWords = (amount) => {
  const num = Math.round(Math.abs(Number(amount || 0)));
  if (num === 0) return 'Rupees Zero Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n) => {
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ' ' + ones[n % 10] : ''}`.trim();
  };
  const threeDigits = (n) => {
    const h = Math.floor(n / 100);
    const r = n % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`.trim();
  };

  let n = num;
  const parts = [];
  const crore = Math.floor(n / 10000000);
  if (crore) { parts.push(`${twoDigits(crore)} Crore`); n %= 10000000; }
  const lakh = Math.floor(n / 100000);
  if (lakh) { parts.push(`${twoDigits(lakh)} Lakh`); n %= 100000; }
  const thousand = Math.floor(n / 1000);
  if (thousand) { parts.push(`${twoDigits(thousand)} Thousand`); n %= 1000; }
  if (n) { parts.push(threeDigits(n)); }

  return `Rupees ${parts.join(' ').trim()} Only`;
};

export const exportToCSV = (filename, rows) => {
  if (!rows || !rows.length) {
    return { ok: false, message: 'Export karne ke liye koi data nahi hai.' };
  }
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return { ok: true, message: `${filename} download ho gaya!` };
};

export const openWhatsApp = (phone, text) => {
  const clean = String(phone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (!clean || clean.length < 10) {
    return { ok: false, message: 'Valid 10-digit WhatsApp mobile number dalein.' };
  }
  const full = clean.length === 10 ? `91${clean}` : clean;
  if (navigator.clipboard?.writeText && text) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  window.open(`https://api.whatsapp.com/send?phone=${full}&text=${encodeURIComponent(text || '')}`, '_blank');
  return { ok: true, message: 'WhatsApp open ho gaya! Send dabane par bill chala jayega (agar box khali ho toh Ctrl+V karein).' };
};

export const openEmail = (email, subject, body) => {
  const mailto = `mailto:${encodeURIComponent(email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.open(mailto, '_blank');
  return { ok: true };
};

export const getDynamicUpiQrUrl = (upiId, shopName, amount, note) => {
  if (!upiId) return '';
  const am = Number(amount || 0);
  const amtPart = am > 0 ? `&am=${am.toFixed(2)}` : '';
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(shopName || 'JJ Plast Works')}${amtPart}&cu=INR&tn=${encodeURIComponent(note || 'Bill Payment')}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;
};

export const copyTextSafely = async (text) => {
  const str = String(text ?? '');
  if (!str) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {
    // Fallback below for Android WebView / non-secure contexts
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = str;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, str.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};
