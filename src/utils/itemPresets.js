// Standard JJ Plast Works quick-fill catalog (merged with live Inventory & Party Rates)
export const JJ_DEFAULT_ITEM_PRESETS = [
  { name: 'Blank PVC CR80 ID Card', unit: 'Pcs', rate: 8, category: 'Blank PVC Cards' },
  { name: 'RFID 125kHz Smart PVC Card', unit: 'Pcs', rate: 18, category: 'Blank PVC Cards' },
  { name: 'Custom Printed Satin Lanyard (16mm)', unit: 'Pcs', rate: 15, category: 'Lanyards' },
  { name: 'Sublimation Multicolor Lanyard (20mm)', unit: 'Pcs', rate: 22, category: 'Lanyards' },
  { name: 'Hard Acrylic ID Card Holder', unit: 'Pcs', rate: 12, category: 'Card Holders' },
  { name: 'Soft PVC ID Card Holder (Vertical)', unit: 'Pcs', rate: 6, category: 'Card Holders' },
  { name: 'Soft PVC ID Card Holder (Horizontal)', unit: 'Pcs', rate: 6, category: 'Card Holders' },
  { name: 'Double-Sided Hard Card Holder', unit: 'Pcs', rate: 16, category: 'Card Holders' },
  { name: 'Magnetic PVC Badge', unit: 'Pcs', rate: 35, category: 'PVC Badges' },
  { name: 'Pin PVC School Badge', unit: 'Pcs', rate: 14, category: 'PVC Badges' },
  { name: 'School PVC Diary Cover (A5)', unit: 'Pcs', rate: 18, category: 'Diary Covers' },
  { name: 'Yo-Yo Retractable Badge Reel', unit: 'Pcs', rate: 18, category: 'Raw Material' },
  { name: 'Dragon Fusing Sheet (A4 Pack)', unit: 'Pkt', rate: 450, category: 'Raw Material' },
  { name: 'Metal Dog Hook / Lanyard Clip', unit: 'Pcs', rate: 4, category: 'Raw Material' },
  { name: 'Raincoat Heat-Sealing Repair', unit: 'Pcs', rate: 80, category: 'Services' },
];

export function buildAutocompleteCatalog(items = [], partyRates = {}, customerId = '', rateMode = 'Wholesale') {
  const seen = new Set();
  const catalog = [];
  const partyMap = customerId && customerId !== 'WALKIN' ? (partyRates[customerId] || {}) : {};

  const getPartyRate = (id, name) => {
    if (id && partyMap[id] !== undefined) return Number(partyMap[id]);
    const key = String(name || '').trim().toLowerCase();
    if (key && partyMap[key] !== undefined) return Number(partyMap[key]);
    return null;
  };

  // 1. Live Inventory Items first
  (items || []).forEach((it) => {
    const cleanName = String(it.name || '').trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    seen.add(key);
    const fixed = getPartyRate(it.id, cleanName);
    const baseRate = rateMode === 'Retail' ? Number(it.retail || it.wholesale || 0) : Number(it.wholesale || it.retail || 0);
    catalog.push({
      id: it.id,
      name: cleanName,
      unit: it.unit || 'Pcs',
      rate: fixed !== null ? fixed : baseRate,
      isPartyRate: fixed !== null,
      source: 'inventory',
      stock: it.stock,
    });
  });

  // 2. Party-specific remembered items not in inventory
  Object.entries(partyMap).forEach(([k, v]) => {
    const cleanKey = String(k || '').trim().toLowerCase();
    if (!cleanKey || seen.has(cleanKey) || /^itm[-_]/i.test(cleanKey) || /^manual-/i.test(cleanKey)) return;
    seen.add(cleanKey);
    const label = k.replace(/\b\w/g, (ch) => ch.toUpperCase());
    catalog.push({
      id: `PR-${cleanKey}`,
      name: label,
      unit: 'Pcs',
      rate: Number(v || 0),
      isPartyRate: true,
      source: 'party',
    });
  });

  // 3. JJ Plast standard presets fallback
  JJ_DEFAULT_ITEM_PRESETS.forEach((p, idx) => {
    const key = p.name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const fixed = getPartyRate(null, p.name);
    catalog.push({
      id: `PRESET-${idx}`,
      name: p.name,
      unit: p.unit,
      rate: fixed !== null ? fixed : p.rate,
      isPartyRate: fixed !== null,
      source: 'preset',
    });
  });

  return catalog;
}

export function searchAutocompleteCatalog(catalog = [], query = '', limit = 7) {
  const q = String(query || '').trim().toLowerCase();
  if (q.length < 1) return catalog.slice(0, limit);
  const tokens = q.split(/\s+/).filter(Boolean);
  return catalog
    .filter((item) => {
      const hay = `${item.name} ${item.unit}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    })
    .slice(0, limit);
}
