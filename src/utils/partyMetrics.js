export function daysBetween(startDateStr, endDateStr) {
  if (!startDateStr || !endDateStr) return null;
  const s = new Date(startDateStr);
  const e = new Date(endDateStr);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return null;
  return Math.max(0, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
}

export function getInvoicePaymentDays(inv) {
  const today = new Date().toISOString().slice(0, 10);
  if (inv.status === 'PAID') {
    if (inv.paymentMode === 'Cash' || inv.paymentMode === 'UPI' || inv.paymentMode === 'Bank') {
      return { days: 0, label: 'Instant (0 days)', paid: true };
    }
    const d = daysBetween(inv.date, inv.paidDate || inv.date);
    return { days: d ?? 0, label: d === 0 ? 'Same day' : `Paid in ${d}d`, paid: true };
  }
  const pendingDays = daysBetween(inv.date, today) ?? 0;
  return { days: pendingDays, label: `Pending ${pendingDays}d`, paid: false };
}

export function computePartyMetrics(customer, invoices = [], items = [], rangeDays = 30) {
  if (!customer) {
    return {
      totalSale: 0, cashFlow: 0, estProfit: 0, pendingDue: 0,
      avgPayDays: null, maxPendingDays: 0, billCount: 0,
      speedLabel: 'No History', speedTone: 'slate',
      trustLabel: 'New Party', trustTone: 'slate',
    };
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const cutoff = rangeDays > 0
    ? new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    : '1970-01-01';

  // Cost lookup map from inventory
  const costById = {};
  const costByName = {};
  (items || []).forEach((it) => {
    if (it.id) costById[it.id] = Number(it.purchase || 0);
    if (it.name) costByName[it.name.trim().toLowerCase()] = Number(it.purchase || 0);
  });

  const partyInvoices = (invoices || []).filter(
    (inv) => inv.customerId === customer.id || (inv.customerName && inv.customerName.trim().toLowerCase() === (customer.name || '').trim().toLowerCase())
  );

  const rangedInvoices = partyInvoices.filter((inv) => (inv.date || '') >= cutoff);

  let totalSale = 0;
  let estProfit = 0;
  let cashFromBills = 0;

  rangedInvoices.forEach((inv) => {
    totalSale += Number(inv.grandTotal || 0);
    if (inv.paymentMode === 'Cash' || inv.paymentMode === 'UPI' || inv.paymentMode === 'Bank') {
      cashFromBills += Number(inv.grandTotal || 0);
    } else if (inv.paymentMode === 'Partial') {
      cashFromBills += Number(inv.paidAmount || 0);
    }

    (inv.items || []).forEach((bi) => {
      const unitCost = (bi.id && costById[bi.id] !== undefined)
        ? costById[bi.id]
        : (bi.name && costByName[bi.name.trim().toLowerCase()] !== undefined ? costByName[bi.name.trim().toLowerCase()] : 0);
      const qty = Number(bi.qty || 0);
      const sellRate = Number(bi.rate || 0);
      if (unitCost > 0) {
        estProfit += (sellRate - unitCost) * qty;
      } else {
        // Fallback 20% margin estimate if manual item has no purchase cost
        estProfit += Math.round(sellRate * qty * 0.2);
      }
    });
    estProfit -= Number(inv.discount || 0);
  });

  // Cash flow from Khata Jama in range
  const ledger = customer.ledger || [];
  const khataCashInRange = ledger
    .filter((l) => (l.date || '') >= cutoff && Number(l.jama || 0) > 0 && !String(l.id || '').startsWith('CN/'))
    .reduce((s, l) => s + Number(l.cashReceived !== undefined ? l.cashReceived : l.jama || 0), 0);

  const cashFlow = cashFromBills + khataCashInRange;

  // All-time pending udhaar
  const totalUdhaar = ledger.reduce((s, l) => s + Number(l.udhaar || 0), 0);
  const totalJama = ledger.reduce((s, l) => s + Number(l.jama || 0), 0);
  const pendingDue = Math.max(0, totalUdhaar - totalJama);

  // Payment speed calculation across all party bills
  const paidDurations = [];
  let maxPendingDays = 0;
  partyInvoices.forEach((inv) => {
    const info = getInvoicePaymentDays(inv);
    if (info.paid) {
      paidDurations.push(info.days);
    } else {
      if (info.days > maxPendingDays) maxPendingDays = info.days;
    }
  });

  // Also check unpaid ledger udhaar rows if no invoice matched
  if (pendingDue > 0 && maxPendingDays === 0) {
    const oldestUdhaar = [...ledger].reverse().find((l) => Number(l.udhaar || 0) > 0);
    if (oldestUdhaar?.date) {
      maxPendingDays = daysBetween(oldestUdhaar.date, todayStr) ?? 0;
    }
  }

  const avgPayDays = paidDurations.length
    ? Math.round((paidDurations.reduce((a, b) => a + b, 0) / paidDurations.length) * 10) / 10
    : null;

  let speedLabel = 'No History';
  let speedTone = 'slate';
  if (avgPayDays !== null) {
    if (avgPayDays <= 7) { speedLabel = `Fast (${avgPayDays}d avg)`; speedTone = 'emerald'; }
    else if (avgPayDays <= 15) { speedLabel = `Normal (${avgPayDays}d avg)`; speedTone = 'amber'; }
    else { speedLabel = `Slow (${avgPayDays}d avg)`; speedTone = 'red'; }
  } else if (maxPendingDays > 0) {
    speedLabel = `Unpaid ${maxPendingDays}d`;
    speedTone = maxPendingDays > 15 ? 'red' : 'amber';
  }

  // Trust Badge logic
  let trustLabel = 'New Party';
  let trustTone = 'slate';
  if (partyInvoices.length > 0 || ledger.length > 0) {
    const payRatio = totalUdhaar > 0 ? totalJama / totalUdhaar : 1;
    if (maxPendingDays >= 20 || (pendingDue > 25000 && payRatio < 0.5) || (avgPayDays !== null && avgPayDays > 20)) {
      trustLabel = 'High Risk / Overdue';
      trustTone = 'red';
    } else if (maxPendingDays >= 10 || (pendingDue > 0 && payRatio < 0.8) || (avgPayDays !== null && avgPayDays > 10)) {
      trustLabel = 'Moderate Trust';
      trustTone = 'amber';
    } else {
      trustLabel = 'Trusted Party';
      trustTone = 'emerald';
    }
  }

  return {
    totalSale,
    cashFlow,
    estProfit: Math.round(estProfit),
    pendingDue,
    avgPayDays,
    maxPendingDays,
    billCount: rangedInvoices.length,
    speedLabel,
    speedTone,
    trustLabel,
    trustTone,
  };
}
