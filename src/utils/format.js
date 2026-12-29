export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

export const exportToCSV = (filename, rows) => {
  if (!rows || !rows.length) {
    alert('Export karne ke liye koi data nahi hai.');
    return;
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
};

export const openWhatsApp = (phone, text) => {
  const clean = String(phone || '').replace(/\D/g, '');
  if (!clean) {
    alert('Valid WhatsApp mobile number dalein.');
    return;
  }
  const full = clean.length === 10 ? `91${clean}` : clean;
  window.open(`https://wa.me/${full}?text=${encodeURIComponent(text)}`, '_blank');
};

export const openEmail = (email, subject, body) => {
  const mailto = `mailto:${encodeURIComponent(email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.open(mailto, '_blank');
};

export const getDynamicUpiQrUrl = (upiId, shopName, amount, note) => {
  if (!upiId) return '';
  const am = Number(amount || 0);
  const amtPart = am > 0 ? `&am=${am.toFixed(2)}` : '';
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(shopName || 'JJ Plast Works')}${amtPart}&cu=INR&tn=${encodeURIComponent(note || 'Bill Payment')}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;
};
