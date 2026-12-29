export const DEFAULT_SHOP_PROFILE = {
  name: 'JJ PLAST WORKS',
  tagline: 'House of PVC Covers & Id Cards',
  address: 'Shop No. 29, 1st Floor, Shobhit Complex, Nagar Nigam Road, Jabalpur (M.P.)',
  phone: '94249-56677',
  whatsapp: '94249-56677',
  email: 'kishorkriplani@gmail.com',
  adminName: 'Usha Kriplani',
  gstin: '23XXXXX0000X1Z5',
  upiId: '9424956677@ybl',
  upiQrImage: '',
  defaultGstRate: 18,
  timings: 'Mon – Sat: 10:30 AM – 8:30 PM (Sunday Closed)',
  aboutBio: 'JJ Plast Works Jabalpur ka trusted wholesale & retail hub hai — jahan Blank PVC CR80 & RFID ID Cards, Custom Printed Satin Lanyards, Card Holders, Magnetic PVC Badges, School PVC Diary Covers, Dragon Fusing Raw Materials aur Raincoat Heat-Sealing Repairing sab ek hi chhat ke niche best wholesale rate par milta hai.',
  specialties: [
    'Blank PVC CR80 & RFID 125kHz Smart ID Cards',
    'Custom Printed Satin & Sublimation Lanyards',
    'Hard Acrylic & Soft PVC ID Card Holders',
    'Magnetic & Pin PVC Badges (School & Corporate)',
    'School PVC Diary Covers (A5 & Custom Sizes)',
    'Dragon Fusing Sheets, Yo-Yo Badge Reels & Raw Material',
    'Raincoat Repairing & Heat-Sealing Services',
  ],
};

export const INITIAL_ITEMS = [
  { id: 'PVC-CR80-WHT', name: 'Blank PVC Cards CR80 (White)', category: 'Blank PVC Cards', unit: 'Box (500)', purchase: 1200, wholesale: 1450, retail: 1650, stock: 4, minStock: 8, hsn: '3920' },
  { id: 'PVC-RFID-125', name: 'RFID 125kHz Smart Cards', category: 'Blank PVC Cards', unit: 'Box (500)', purchase: 2800, wholesale: 3400, retail: 3800, stock: 18, minStock: 5, hsn: '8523' },
  { id: 'LNY-SAT-16NV', name: 'Satin Printed Lanyards (16mm)', category: 'Lanyards', unit: 'Pkt (100)', purchase: 450, wholesale: 580, retail: 650, stock: 8, minStock: 10, hsn: '5806' },
  { id: 'HLD-ACR-VRT', name: 'Hard Acrylic Card Holders (Vert)', category: 'Card Holders', unit: 'Pcs', purchase: 12, wholesale: 16, retail: 22, stock: 12, minStock: 50, hsn: '3926' },
  { id: 'BDG-MAG-MET', name: 'Magnetic PVC Badges (Gold/Silver)', category: 'PVC Badges', unit: 'Pcs', purchase: 35, wholesale: 45, retail: 60, stock: 5, minStock: 20, hsn: '3926' },
  { id: 'COV-PVC-A5D', name: 'School PVC Diary Covers (A5 Size)', category: 'Diary Covers', unit: 'Bundle (50)', purchase: 650, wholesale: 820, retail: 950, stock: 3, minStock: 8, hsn: '3920' },
  { id: 'MAT-DRG-A4F', name: 'Dragon Fusing Sheets (A4 - 50 Sets)', category: 'Raw Material', unit: 'Pkt (50)', purchase: 1150, wholesale: 1380, retail: 1550, stock: 15, minStock: 6, hsn: '3920' },
  { id: 'ACC-YOY-BLK', name: 'Yo-Yo Retractable Badge Reels', category: 'Raw Material', unit: 'Pcs', purchase: 8, wholesale: 11, retail: 15, stock: 0, minStock: 30, hsn: '3926' },
  { id: 'SRV-RNC-REP', name: 'Raincoat Repairing / Heat Sealing', category: 'Services', unit: 'Job', purchase: 20, wholesale: 60, retail: 100, stock: 999, minStock: 0, hsn: '9987' },
];

export const INITIAL_CUSTOMERS = [
  {
    id: 'CUST-1',
    name: 'Sharma Print Hub',
    type: 'Wholesale',
    phone: '9826012345',
    whatsapp: '9826012345',
    email: 'sharmaprint@gmail.com',
    city: 'Jabalpur Chowk',
    creditLimit: 75000,
    runningSheet: [
      { id: 'ROW-1', itemId: 'PVC-CR80-WHT', date: '2026-12-20', item: 'Blank PVC Cards CR80 (White)', unit: 'Box (500)', qty: 2, rate: 1450 },
      { id: 'ROW-2', itemId: 'LNY-SAT-16NV', date: '2026-12-24', item: 'Satin Printed Lanyards (16mm)', unit: 'Pkt (100)', qty: 5, rate: 580 },
      { id: 'ROW-3', itemId: 'PVC-CR80-WHT', date: '2026-12-28', item: 'Blank PVC Cards CR80 (White)', unit: 'Box (500)', qty: 3, rate: 1450 },
    ],
    ledger: [
      { id: 'INV-2026-1481', date: '2026-12-24', particular: 'Blank CR80 Cards x4 Box, Lanyards x5 Pkt', udhaar: 14200, jama: 0, status: 'Overdue' },
      { id: 'PMT-2026-0814', date: '2026-12-18', particular: 'Cash Payment Received (Jama)', udhaar: 0, jama: 10000, status: 'Received' },
    ],
  },
  {
    id: 'CUST-2',
    name: "St. Xavier's School",
    type: 'School',
    phone: '9425178654',
    whatsapp: '9425178654',
    email: 'office@stxaviersjbp.in',
    city: 'Civil Lines, Jabalpur',
    creditLimit: 100000,
    runningSheet: [],
    ledger: [
      { id: 'INV-2026-1482', date: '2026-12-28', particular: 'Printed RFID ID Cards x250 + Lanyards', udhaar: 18750, jama: 18750, status: 'Paid' },
    ],
  },
];

export const INITIAL_INVOICES = [
  {
    id: 'INV-2026-1482',
    date: '2026-12-28',
    customerName: "St. Xavier's School",
    customerPhone: '9425178654',
    customerWhatsapp: '9425178654',
    customerEmail: 'office@stxaviersjbp.in',
    rateMode: 'Wholesale',
    gstEnabled: true,
    gstRate: 18,
    paymentMode: 'UPI',
    status: 'PAID',
    items: [
      { id: 'PVC-RFID-125', name: 'RFID 125kHz Smart Cards', qty: 3, unit: 'Box (500)', rate: 3400, total: 10200 },
      { id: 'LNY-SAT-16NV', name: 'Satin Printed Lanyards (16mm)', qty: 10, unit: 'Pkt (100)', rate: 580, total: 5800 },
    ],
    subtotal: 16000,
    discount: 110,
    gstAmount: 2860,
    grandTotal: 18750,
  },
];

export const INITIAL_JOB_ORDERS = [
  {
    id: 'JOB-2026-0412',
    client: "St. Xavier's School",
    phone: '9425178654',
    whatsapp: '9425178654',
    email: 'office@stxaviersjbp.in',
    serviceType: 'School ID Cards',
    description: '250 Printed RFID ID Cards + Satin Lanyards (Blue)',
    stage: 'Printing',
    totalAmount: 18750,
    advance: 8000,
    deliveryDate: '2026-12-30',
  },
  {
    id: 'JOB-2026-0409',
    client: 'Ramesh Verma (Walk-in)',
    phone: '9826100912',
    whatsapp: '9826100912',
    email: '',
    serviceType: 'Raincoat Repair',
    description: '2 Raincoats — Seam Heat-Sealing & Zip Replacement',
    stage: 'Ready',
    totalAmount: 240,
    advance: 100,
    deliveryDate: '2026-12-29',
  },
];

export const INITIAL_EXPENSES = [
  { id: 'EXP-1', date: '2026-12-28', title: 'Blank PVC Sheet Wholesale Purchase', category: 'Supplier Purchase', amount: 24500, mode: 'UPI' },
];

export const MONTHLY_ANALYTICS = [
  { month: 'Jul', revenue: 210000, profit: 42000 },
  { month: 'Aug', revenue: 340000, profit: 68000 },
  { month: 'Sep', revenue: 265000, profit: 54000 },
  { month: 'Oct', revenue: 510000, profit: 98000 },
  { month: 'Nov', revenue: 395000, profit: 79000 },
  { month: 'Dec', revenue: 640000, profit: 112000 },
];
