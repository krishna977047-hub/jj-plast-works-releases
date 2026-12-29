import React, { useEffect, useRef, useState } from 'react';
import { Search, Plus, X, FileSpreadsheet, Lock, Unlock } from 'lucide-react';
import Sidebar from './components/Sidebar';
import DesignerInvoiceModal from './components/DesignerInvoiceModal';
import JobSlipModal from './components/JobSlipModal';
import SalesReturnModal from './components/SalesReturnModal';
import { ToastBanner, ConfirmModal, PinModal } from './components/AppDialogs';
import Dashboard from './pages/Dashboard';
import POSBilling from './pages/POSBilling';
import Quotations from './pages/Quotations';
import PartyExcelSheet from './pages/PartyExcelSheet';
import DayBook from './pages/DayBook';
import JobOrders from './pages/JobOrders';
import Inventory from './pages/Inventory';
import KhataBook from './pages/KhataBook';
import AboutJJPlast from './pages/AboutJJPlast';
import { SuppliersExpenses, GSTReports, SettingsBackup } from './pages/SuppliersReportsSettings';
import {
  DEFAULT_SHOP_PROFILE, INITIAL_ITEMS, INITIAL_CUSTOMERS, INITIAL_INVOICES,
  INITIAL_QUOTATIONS, INITIAL_SALES_RETURNS, INITIAL_SUPPLIERS, INITIAL_JOB_ORDERS, INITIAL_EXPENSES,
} from './data/initialData';
import { formatSerialId } from './utils/format';

const STORAGE_KEY = 'jj_plast_works_erp_v32';
const LEGACY_KEYS = ['jj_plast_works_erp_v31', 'jj_plast_works_erp_v30', 'jj_plast_works_erp_v26', 'jj_plast_works_erp_v25'];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [shopProfile, setShopProfile] = useState(DEFAULT_SHOP_PROFILE);
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [quotations, setQuotations] = useState(INITIAL_QUOTATIONS);
  const [salesReturns, setSalesReturns] = useState(INITIAL_SALES_RETURNS);
  const [suppliers, setSuppliers] = useState(INITIAL_SUPPLIERS);
  const [jobOrders, setJobOrders] = useState(INITIAL_JOB_ORDERS);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [partyRates, setPartyRates] = useState({});

  const [editingDoc, setEditingDoc] = useState(null);
  const [activeDesignerBill, setActiveDesignerBill] = useState(null);
  const [activeJobSlip, setActiveJobSlip] = useState(null);
  const [returnInvoice, setReturnInvoice] = useState(null);

  // Admin PIN lock state
  const [adminLocked, setAdminLocked] = useState(false);
  const [pinModalState, setPinModalState] = useState({ open: false, title: '', subtitle: '', onSuccess: null });

  // Custom Toast & Confirm (ZERO window.alert / confirm / prompt!)
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const [confirmConfig, setConfirmConfig] = useState(null);

  const [appInfo, setAppInfo] = useState({ version: '3.6.1', isPackaged: false, updaterConfigured: false, dataPath: '', autoBackupDir: '' });
  const [updateStatus, setUpdateStatus] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');

  const notify = (message, type = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  const askConfirm = (config) => setConfirmConfig(config);

  const runProtected = (title, action) => {
    if (shopProfile.adminPin && adminLocked) {
      setPinModalState({
        open: true,
        title,
        subtitle: 'Ye sensitive action hai — continue karne ke liye 4-digit Admin PIN dalein.',
        onSuccess: action,
      });
    } else {
      action();
    }
  };

  const handleToggleAdminLock = () => {
    if (!shopProfile.adminPin) {
      setActiveTab('settings');
      notify('Pehle Settings me apna 4-digit Admin PIN set karein.', 'info');
      return;
    }
    if (adminLocked) {
      setPinModalState({
        open: true,
        title: 'Unlock Admin Mode',
        subtitle: 'Cost, Profit aur Delete/Reset unlock karne ke liye PIN dalein.',
        onSuccess: () => {
          setAdminLocked(false);
          notify('Admin Mode unlock ho gaya!', 'success');
        },
      });
    } else {
      setAdminLocked(true);
      notify('Counter Lock ON — Purchase Cost, Profit aur Delete locked hain.', 'info');
    }
  };

  useEffect(() => {
    async function init() {
      let saved = null;
      if (window.jjPlastAPI?.getAppInfo) {
        try {
          const info = await window.jjPlastAPI.getAppInfo();
          if (info) setAppInfo(info);
        } catch {}
      }
      if (window.jjPlastAPI?.loadDB) {
        saved = await window.jjPlastAPI.loadDB();
      } else {
        const raw = localStorage.getItem(STORAGE_KEY) || LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean);
        if (raw) {
          try { saved = JSON.parse(raw); } catch {}
        }
      }
      if (saved) {
        if (saved.shopProfile) {
          const merged = { ...DEFAULT_SHOP_PROFILE, ...saved.shopProfile };
          setShopProfile(merged);
          if (merged.adminPin) setAdminLocked(true);
        }
        if (saved.cleanResetV35Done) {
          if (saved.items) setItems(saved.items);
          if (saved.customers) setCustomers(saved.customers.map((c) => ({ runningSheet: [], ledger: [], whatsapp: c.phone || '', ...c })));
          if (saved.invoices) setInvoices(saved.invoices);
          if (saved.quotations) setQuotations(saved.quotations);
          if (saved.salesReturns) setSalesReturns(saved.salesReturns);
          if (saved.suppliers) setSuppliers(saved.suppliers);
          if (saved.jobOrders) setJobOrders(saved.jobOrders);
          if (saved.expenses) setExpenses(saved.expenses);
          if (saved.partyRates) setPartyRates(saved.partyRates);
        } else {
          setItems([]);
          setCustomers([]);
          setInvoices([]);
          setQuotations([]);
          setSalesReturns([]);
          setSuppliers([]);
          setJobOrders([]);
          setExpenses([]);
          setPartyRates({});
        }
      }
      setLoaded(true);
    }
    init();

    let unsubscribe = null;
    if (window.jjPlastAPI?.onUpdateStatus) {
      unsubscribe = window.jjPlastAPI.onUpdateStatus((payload) => setUpdateStatus(payload));
    }
    return () => { if (unsubscribe) unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const payload = {
      shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, partyRates,
      cleanResetV35Done: true,
    };
    if (window.jjPlastAPI?.saveDB) window.jjPlastAPI.saveDB(payload);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, partyRates, loaded]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F1') { e.preventDefault(); setActiveTab('pos'); }
      else if (e.key === 'F2') { e.preventDefault(); setActiveTab('jobs'); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSpotlightOpen((o) => !o); }
      else if (e.key === 'Escape') { setSpotlightOpen(false); setActiveDesignerBill(null); setActiveJobSlip(null); setReturnInvoice(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Remember Party-wise Fixed Rates whenever an invoice is saved for a Party
  const rememberPartyRates = (bill) => {
    if (!bill.customerId || !bill.items?.length) return;
    setPartyRates((prev) => {
      const existing = { ...(prev[bill.customerId] || {}) };
      bill.items.forEach((it) => {
        if (it.id && !String(it.id).startsWith('MANUAL-')) existing[it.id] = Number(it.rate || 0);
        if (it.name) existing[it.name.trim().toLowerCase()] = Number(it.rate || 0);
      });
      return { ...prev, [bill.customerId]: existing };
    });
  };

  // Save or Update Final Invoice (Continuous Serial Number, Stock Delta, Partial Payment -> Khata, Party Rate Memory)
  const handleSaveInvoice = (draftBill, isEdit = false) => {
    let finalId = draftBill.id;
    if (!isEdit || !finalId) {
      const nextNum = Number(shopProfile.nextInvoiceNumber || 1);
      finalId = formatSerialId(shopProfile.invoicePrefix || 'JJ', nextNum, draftBill.date);
      setShopProfile((p) => ({ ...p, nextInvoiceNumber: nextNum + 1 }));
    }

    const bill = { ...draftBill, id: finalId, isQuotation: false };

    if (isEdit) {
      const oldBill = invoices.find((inv) => inv.id === finalId);
      setInvoices((prev) => prev.map((inv) => inv.id === finalId ? bill : inv));

      // Adjust stock by delta (oldQty - newQty)
      if (oldBill) {
        setItems((prev) => prev.map((item) => {
          const oldQty = (oldBill.items || [])
            .filter((bi) => (bi.id && bi.id === item.id) || bi.name.trim().toLowerCase() === item.name.trim().toLowerCase())
            .reduce((s, bi) => s + Number(bi.qty || 0), 0);
          const newQty = (bill.items || [])
            .filter((bi) => (bi.id && bi.id === item.id) || bi.name.trim().toLowerCase() === item.name.trim().toLowerCase())
            .reduce((s, bi) => s + Number(bi.qty || 0), 0);
          const diff = oldQty - newQty;
          return diff !== 0 ? { ...item, stock: Math.max(0, Number(item.stock || 0) + diff) } : item;
        }));
      }

      // Sync customer ledger entry if bill existed there
      if (bill.customerId) {
        const dueAmt = bill.paymentMode === 'Udhaar'
          ? bill.grandTotal
          : (bill.paymentMode === 'Partial' ? Math.max(0, bill.grandTotal - Number(bill.paidAmount || 0)) : 0);
        setCustomers((prev) => prev.map((c) => {
          if (c.id !== bill.customerId) return c;
          const filtered = (c.ledger || []).filter((l) => l.id !== finalId);
          const newLedger = dueAmt > 0
            ? [{ id: finalId, date: bill.date, particular: bill.items.map((i) => `${i.name} x${i.qty}`).join(', '), udhaar: dueAmt, jama: 0, status: 'Pending' }, ...filtered]
            : filtered;
          return {
            ...c,
            phone: bill.customerPhone || c.phone,
            whatsapp: bill.customerWhatsapp || c.whatsapp || c.phone,
            email: bill.customerEmail || c.email,
            gstin: bill.customerGstin || c.gstin,
            state: bill.customerState || c.state,
            ledger: newLedger,
          };
        }));
      }
      notify(`Bill ${finalId} update ho gaya!`, 'success');
    } else {
      setInvoices((prev) => [bill, ...prev]);
      setItems((prev) => prev.map((item) => {
        const soldQty = (bill.items || [])
          .filter((bi) => (bi.id && bi.id === item.id) || bi.name.trim().toLowerCase() === item.name.trim().toLowerCase())
          .reduce((sum, bi) => sum + Number(bi.qty || 0), 0);
        return soldQty > 0 ? { ...item, stock: Math.max(0, Number(item.stock || 0) - soldQty) } : item;
      }));

      if (bill.customerId) {
        const dueAmt = bill.paymentMode === 'Udhaar'
          ? bill.grandTotal
          : (bill.paymentMode === 'Partial' ? Math.max(0, bill.grandTotal - Number(bill.paidAmount || 0)) : 0);
        setCustomers((prev) => prev.map((c) => {
          if (c.id !== bill.customerId) return c;
          const updatedLedger = dueAmt > 0
            ? [{ id: finalId, date: bill.date, particular: `${bill.items.map((i) => `${i.name} x${i.qty}`).join(', ')}${bill.paymentMode === 'Partial' ? ` (Balance after ₹${bill.paidAmount} paid)` : ''}`, udhaar: dueAmt, jama: 0, status: 'Pending' }, ...(c.ledger || [])]
            : (c.ledger || []);
          return {
            ...c,
            phone: bill.customerPhone || c.phone,
            whatsapp: bill.customerWhatsapp || c.whatsapp || c.phone,
            email: bill.customerEmail || c.email,
            gstin: bill.customerGstin || c.gstin,
            state: bill.customerState || c.state,
            ledger: updatedLedger,
          };
        }));
      }
      notify(`Bill ${finalId} generate ho gaya!`, 'success');
    }

    rememberPartyRates(bill);
    setEditingDoc(null);
    setActiveDesignerBill(bill);
  };

  // Save / Update Quotation (No stock or Khata impact)
  const handleSaveQuotation = (draftQuote, isEdit = false) => {
    let qId = draftQuote.id;
    if (!isEdit || !qId) {
      const nextQ = Number(shopProfile.nextQuotationNumber || 1);
      qId = formatSerialId('QTN', nextQ, draftQuote.date);
      setShopProfile((p) => ({ ...p, nextQuotationNumber: nextQ + 1 }));
    }
    const quote = { ...draftQuote, id: qId, isQuotation: true, status: draftQuote.status || 'OPEN' };
    if (isEdit) {
      setQuotations((prev) => prev.map((q) => q.id === qId ? quote : q));
      notify(`Quotation ${qId} update ho gaya!`, 'success');
    } else {
      setQuotations((prev) => [quote, ...prev]);
      notify(`Quotation ${qId} save ho gaya!`, 'success');
    }
    setEditingDoc(null);
    setActiveDesignerBill(quote);
  };

  const handleConvertQuoteToBill = (quote) => {
    askConfirm({
      title: 'Convert Quotation to Final Bill?',
      message: `Quotation ${quote.id} (${quote.customerName}) ko naye serial Tax Invoice me badal kar stock & khata update karein?`,
      confirmText: 'Convert to Final Bill',
      onConfirm: () => {
        setQuotations((prev) => prev.map((q) => q.id === quote.id ? { ...q, status: 'CONVERTED' } : q));
        const draftBill = {
          ...quote,
          id: null,
          isQuotation: false,
          date: new Date().toISOString().slice(0, 10),
          paymentMode: quote.customerId ? 'Udhaar' : 'Cash',
          paidAmount: quote.customerId ? 0 : quote.grandTotal,
          status: quote.customerId ? 'PENDING' : 'PAID',
        };
        handleSaveInvoice(draftBill, false);
      },
    });
  };

  // Sales Return / Credit Note -> Restores Stock + Adjusts Party Khata
  const handleSubmitSalesReturn = (ret) => {
    const nextCn = Number(shopProfile.nextCreditNoteNumber || 1);
    const cnId = formatSerialId('CN', nextCn, ret.date);
    setShopProfile((p) => ({ ...p, nextCreditNoteNumber: nextCn + 1 }));

    const record = { ...ret, id: cnId };
    setSalesReturns((prev) => [record, ...prev]);

    // Add returned quantities back to Inventory stock
    setItems((prev) => prev.map((item) => {
      const retQty = (ret.items || [])
        .filter((ri) => (ri.id && ri.id === item.id) || ri.name.trim().toLowerCase() === item.name.trim().toLowerCase())
        .reduce((s, ri) => s + Number(ri.returnQty || 0), 0);
      return retQty > 0 ? { ...item, stock: Number(item.stock || 0) + retQty } : item;
    }));

    // Credit Party Khata if Adjust in Khata
    if (ret.refundMode === 'Adjust in Khata' && ret.customerId) {
      setCustomers((prev) => prev.map((c) => c.id === ret.customerId ? {
        ...c,
        ledger: [{
          id: cnId,
          date: ret.date,
          particular: `Credit Note ${cnId} (Return against ${ret.invoiceId}: ${ret.items.map((x) => `${x.name} x${x.returnQty}`).join(', ')})`,
          udhaar: 0,
          jama: ret.totalCredit,
          cashReceived: 0,
          status: 'Credit Note',
        }, ...(c.ledger || [])],
      } : c));
    }
    notify(`Credit Note ${cnId} saved! Stock wapas add ho gaya.`, 'success');
  };

  const handleUpdateBillContact = (docId, contact, isQuote = false) => {
    if (isQuote) {
      setQuotations((prev) => prev.map((q) => q.id === docId ? { ...q, ...contact } : q));
    } else {
      setInvoices((prev) => prev.map((inv) => inv.id === docId ? { ...inv, ...contact } : inv));
    }
    setActiveDesignerBill((prev) => prev && prev.id === docId ? { ...prev, ...contact } : prev);
  };

  // Supplier Purchase (Stock In) -> Auto Stock Increase + Supplier Khata + Expense log
  const handleRecordSupplierPurchase = ({ date, supplierId, itemId, qty, unitCost, total, paid, mode }) => {
    const item = items.find((i) => i.id === itemId);
    const sup = suppliers.find((s) => s.id === supplierId);
    const itemLabel = item ? item.name : 'Stock Item';
    const supLabel = sup ? sup.name : 'Direct Market';

    // Increase Inventory stock + update purchase price
    setItems((prev) => prev.map((i) => i.id === itemId ? { ...i, stock: Number(i.stock || 0) + qty, purchase: unitCost } : i));

    // If supplier selected, record in Supplier Khata
    if (sup) {
      const ledgerItems = [
        { id: `PUR-${Date.now().toString().slice(-4)}`, date, particular: `${itemLabel} x${qty} @ ₹${unitCost}`, billed: total, paid: paid, mode },
      ];
      setSuppliers((prev) => prev.map((s) => s.id === sup.id ? { ...s, ledger: [...ledgerItems, ...(s.ledger || [])] } : s));
    }

    // Record in Purchase & Expenses list (for direct / non-supplier paid amount so Day Book never double-counts supplier paid!)
    if (!sup) {
      setExpenses((prev) => [{
        id: `PUR-${Date.now().toString().slice(-4)}`,
        date,
        title: `Stock-In: ${itemLabel} x${qty} (${supLabel})`,
        category: 'Supplier Purchase',
        amount: total,
        mode,
      }, ...prev]);
    } else {
      setExpenses((prev) => [{
        id: `PUR-${Date.now().toString().slice(-4)}`,
        date,
        title: `Stock-In (${supLabel}): ${itemLabel} x${qty}`,
        category: 'Supplier Purchase',
        amount: total,
        mode: 'Udhaar', // actual cash out tracked via supplier ledger paid so DayBook counts once!
      }, ...prev]);
    }
    notify(`Stock +${qty} (${itemLabel}) badh gaya!`, 'success');
  };

  const handlePaySupplier = (supId, amt, mode, date, note) => {
    setSuppliers((prev) => prev.map((s) => s.id === supId ? {
      ...s,
      ledger: [{
        id: `SPAY-${Date.now().toString().slice(-4)}`,
        date,
        particular: `${mode} Payment${note ? ` — ${note}` : ''}`,
        billed: 0,
        paid: amt,
        mode,
      }, ...(s.ledger || [])],
    } : s));
    notify(`Supplier payment ₹${amt} save ho gaya!`, 'success');
  };

  // Protected Destructive Actions
  const handleDeleteInvoice = (id) => {
    runProtected('Delete Bill', () => {
      askConfirm({
        title: 'Delete Invoice?',
        message: `Kya aap sach me Bill ${id} delete karna chahte hain?`,
        confirmText: 'Delete Bill',
        danger: true,
        onConfirm: () => {
          setInvoices((p) => p.filter((i) => i.id !== id));
          notify(`Bill ${id} delete ho gaya.`, 'info');
        },
      });
    });
  };

  const handleDeleteQuote = (id) => {
    askConfirm({
      title: 'Delete Quotation?',
      message: `Quotation ${id} delete karna hai?`,
      confirmText: 'Delete',
      danger: true,
      onConfirm: () => {
        setQuotations((p) => p.filter((q) => q.id !== id));
        notify(`Quotation ${id} delete ho gaya.`, 'info');
      },
    });
  };

  const handleDeleteItem = (id, name) => {
    runProtected('Delete Item', () => {
      askConfirm({
        title: 'Delete Inventory Item?',
        message: `"${name}" ko inventory se delete karna hai?`,
        confirmText: 'Delete',
        danger: true,
        onConfirm: () => {
          setItems((p) => p.filter((i) => i.id !== id));
          notify(`${name} delete ho gaya.`, 'info');
        },
      });
    });
  };

  const handleDeleteCustomer = (id, name) => {
    runProtected('Delete Party', () => {
      askConfirm({
        title: 'Delete Party?',
        message: `"${name}" aur unka poora khata delete karna hai?`,
        confirmText: 'Delete Party',
        danger: true,
        onConfirm: () => {
          setCustomers((p) => p.filter((c) => c.id !== id));
          notify(`${name} delete ho gaya.`, 'info');
        },
      });
    });
  };

  const handleDeleteSupplier = (id, name) => {
    runProtected('Delete Supplier', () => {
      askConfirm({
        title: 'Delete Supplier?',
        message: `Supplier "${name}" ko delete karna hai?`,
        confirmText: 'Delete',
        danger: true,
        onConfirm: () => {
          setSuppliers((p) => p.filter((s) => s.id !== id));
          notify(`Supplier ${name} delete ho gaya.`, 'info');
        },
      });
    });
  };

  const handleDeleteJob = (id) => {
    runProtected('Delete Job Order', () => {
      askConfirm({
        title: 'Delete Job Order?',
        message: `Job Order ${id} delete karna hai?`,
        confirmText: 'Delete',
        danger: true,
        onConfirm: () => {
          setJobOrders((p) => p.filter((j) => j.id !== id));
          notify(`Job ${id} delete ho gaya.`, 'info');
        },
      });
    });
  };

  const handleDeleteExpense = (id) => {
    runProtected('Delete Expense', () => {
      askConfirm({
        title: 'Delete Entry?',
        message: 'Is expense / purchase entry ko delete karna hai?',
        confirmText: 'Delete',
        danger: true,
        onConfirm: () => {
          setExpenses((p) => p.filter((e) => e.id !== id));
          notify('Entry delete ho gayi.', 'info');
        },
      });
    });
  };

  const handleDeleteLedgerRow = (cid, idx) => {
    runProtected('Delete Ledger Entry', () => {
      askConfirm({
        title: 'Delete Ledger Entry?',
        message: 'Is Khata entry ko delete karna hai?',
        confirmText: 'Delete',
        danger: true,
        onConfirm: () => {
          setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: c.ledger.filter((_, i) => i !== idx) } : c));
          notify('Ledger entry delete ho gayi.', 'info');
        },
      });
    });
  };

  const handleResetAllData = () => {
    runProtected('Reset All Data', () => {
      askConfirm({
        title: 'Reset All Data to Zero (₹0)?',
        message: 'Saare Items, Parties, Bills, Quotations, Suppliers, Job Orders aur Expenses clear ho jayenge. Shop Profile & UPI QR safe rahega.',
        confirmText: 'Yes, Reset to ₹0',
        danger: true,
        onConfirm: () => {
          setItems([]);
          setCustomers([]);
          setInvoices([]);
          setQuotations([]);
          setSalesReturns([]);
          setSuppliers([]);
          setJobOrders([]);
          setExpenses([]);
          setPartyRates({});
          setShopProfile((p) => ({ ...p, nextInvoiceNumber: 1, nextQuotationNumber: 1, nextCreditNoteNumber: 1 }));
          setActiveDesignerBill(null);
          setActiveJobSlip(null);
          notify('App poora clean (₹0) ho gaya hai!', 'success');
        },
      });
    });
  };

  const titles = {
    dashboard: 'Dashboard Overview',
    pos: 'POS Billing & GST Invoice',
    quotations: 'Quotations / Rate Estimates',
    excel: 'Party Excel / List & Auto Quantity Tally',
    daybook: 'Aaj Ka Hisaab (Day Book & Galla Closing)',
    jobs: 'Job Orders & Raincoat Repair',
    inventory: 'Inventory & Stock',
    khata: 'Khata Book (Udhaar & Hisaab Clear)',
    suppliers: 'Stock-In Purchase & Supplier Khata',
    reports: 'GST (CGST/SGST/IGST) & Tax Reports',
    settings: 'Settings, Serial No, Backup & PIN Lock',
    about: 'About JJ Plast Works',
  };

  const lowStockCount = items.filter((i) => i.stock <= i.minStock && i.minStock > 0).length;
  const activeJobsCount = jobOrders.filter((j) => j.stage !== 'Delivered').length;
  const openQuotesCount = quotations.filter((q) => q.status !== 'CONVERTED').length;

  return (
    <div className="flex min-h-screen bg-[#090B10] text-slate-100">
      <Sidebar
        shopProfile={shopProfile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockCount}
        activeJobsCount={activeJobsCount}
        openQuotesCount={openQuotesCount}
        appVersion={appInfo.version}
      />

      <main className={`flex-1 flex flex-col min-w-0 ${activeDesignerBill || activeJobSlip ? 'no-print' : ''}`}>
        <header className="no-print h-16 px-6 border-b border-slate-800/80 bg-[#0D1017]/90 backdrop-blur flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-white truncate">{titles[activeTab]}</h2>
            <p className="text-[11px] text-slate-400">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' })} • <span className="text-emerald-400 font-semibold">Shop Open</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setSpotlightOpen(true)} className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-xl bg-[#141923] border border-slate-800 text-xs text-slate-400 w-44 justify-between">
              <span className="flex items-center gap-1.5"><Search className="w-3.5 h-3.5" /> Search...</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 font-mono">Ctrl+K</kbd>
            </button>
            {shopProfile.adminPin && (
              <button
                onClick={handleToggleAdminLock}
                title={adminLocked ? 'Admin Locked — Click to Unlock' : 'Admin Unlocked — Click to Lock Counter'}
                className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 ${
                  adminLocked
                    ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                    : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                }`}
              >
                {adminLocked ? <><Lock className="w-3.5 h-3.5" /> Locked</> : <><Unlock className="w-3.5 h-3.5" /> Admin</>}
              </button>
            )}
            <button onClick={() => setActiveTab('excel')} className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500 hover:text-black font-extrabold text-xs flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" /> Party List
            </button>
            <button onClick={() => { setEditingDoc(null); setActiveTab('pos'); }} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> NEW BILL [F1]
            </button>
          </div>
        </header>

        <div className="p-6 flex-1">
          {activeTab === 'dashboard' && (
            <Dashboard
              invoices={invoices}
              items={items}
              customers={customers}
              jobOrders={jobOrders}
              expenses={expenses}
              setActiveTab={setActiveTab}
              onToggleInvoiceStatus={(id) => setInvoices((p) => p.map((i) => i.id === id ? { ...i, status: i.status === 'PAID' ? 'PENDING' : 'PAID' } : i))}
              onDeleteInvoice={handleDeleteInvoice}
              onViewBill={setActiveDesignerBill}
              onEditBill={(inv) => { setEditingDoc(inv); setActiveTab('pos'); }}
              onSalesReturn={(inv) => setReturnInvoice(inv)}
              adminLocked={adminLocked}
            />
          )}
          {activeTab === 'pos' && (
            <POSBilling
              shopProfile={shopProfile}
              items={items}
              customers={customers}
              partyRates={partyRates}
              editingDoc={editingDoc}
              onCancelEdit={() => setEditingDoc(null)}
              onSaveInvoice={handleSaveInvoice}
              onSaveQuotation={handleSaveQuotation}
              onNotify={notify}
            />
          )}
          {activeTab === 'quotations' && (
            <Quotations
              quotations={quotations}
              onNewQuote={() => { setEditingDoc(null); setActiveTab('pos'); }}
              onViewQuote={setActiveDesignerBill}
              onEditQuote={(q) => { setEditingDoc(q); setActiveTab('pos'); }}
              onConvertToBill={handleConvertQuoteToBill}
              onDeleteQuote={handleDeleteQuote}
            />
          )}
          {activeTab === 'excel' && (
            <PartyExcelSheet
              shopProfile={shopProfile}
              customers={customers}
              items={items}
              partyRates={partyRates}
              onAddCustomer={(c) => { setCustomers((p) => [c, ...p]); notify(`Party "${c.name}" add ho gayi!`, 'success'); }}
              onAddSheetRow={(cid, row) => setCustomers((p) => p.map((c) => c.id === cid ? { ...c, runningSheet: [...(c.runningSheet || []), row] } : c))}
              onEditSheetRow={(cid, rid, upd) => setCustomers((p) => p.map((c) => c.id === cid ? { ...c, runningSheet: (c.runningSheet || []).map((r) => r.id === rid ? upd : r) } : c))}
              onDeleteSheetRow={(cid, rid) => setCustomers((p) => p.map((c) => c.id === cid ? { ...c, runningSheet: (c.runningSheet || []).filter((r) => r.id !== rid) } : c))}
              onClearSheetAndBill={(cid, bill, clear) => { handleSaveInvoice(bill, false); if (clear) setCustomers((p) => p.map((c) => c.id === cid ? { ...c, runningSheet: [] } : c)); }}
              onNotify={notify}
            />
          )}
          {activeTab === 'daybook' && (
            <DayBook
              shopProfile={shopProfile}
              invoices={invoices}
              customers={customers}
              expenses={expenses}
              suppliers={suppliers}
              salesReturns={salesReturns}
            />
          )}
          {activeTab === 'jobs' && (
            <JobOrders
              jobOrders={jobOrders}
              onSaveJob={(job, isEdit) => { setJobOrders((p) => isEdit ? p.map((j) => j.id === job.id ? job : j) : [job, ...p]); notify(isEdit ? 'Job Order updated!' : 'New Job Order saved!', 'success'); }}
              onDeleteJob={handleDeleteJob}
              onAdvanceStage={(id, st) => { setJobOrders((p) => p.map((j) => j.id === id ? { ...j, stage: st } : j)); notify(`Stage updated to ${st}!`, 'success'); }}
              onViewSlip={setActiveJobSlip}
            />
          )}
          {activeTab === 'inventory' && (
            <Inventory
              items={items}
              onSaveItem={(item, isEdit) => { setItems((p) => isEdit ? p.map((i) => i.id === item.id ? item : i) : [item, ...p]); notify(isEdit ? 'Item updated!' : 'New item added!', 'success'); }}
              onDeleteItem={handleDeleteItem}
              onRestockItem={(id, qty) => { setItems((p) => p.map((i) => i.id === id ? { ...i, stock: Number(i.stock || 0) + qty } : i)); notify(`Stock +${qty} updated!`, 'success'); }}
              onNotify={notify}
              adminLocked={adminLocked}
            />
          )}
          {activeTab === 'khata' && (
            <KhataBook
              shopProfile={shopProfile}
              customers={customers}
              onSaveCustomer={(cust, isEdit) => { setCustomers((p) => isEdit ? p.map((c) => c.id === cust.id ? cust : c) : [cust, ...p]); notify(isEdit ? 'Party updated!' : 'New party added!', 'success'); }}
              onDeleteCustomer={handleDeleteCustomer}
              onRecordJama={(cid, amt, mode, date, note) => {
                setCustomers((p) => p.map((c) => c.id === cid ? {
                  ...c,
                  ledger: [{ id: `PMT-${Date.now().toString().slice(-4)}`, date, particular: `${mode} Payment Received (Jama)${note ? ` — ${note}` : ''}`, udhaar: 0, jama: amt, cashReceived: amt, mode, status: 'Received' }, ...(c.ledger || [])],
                } : c));
                notify(`Jama ₹${amt} (${mode}) save ho gaya!`, 'success');
              }}
              onClearHisaab={(cid, rec, disc, mode, date) => {
                setCustomers((p) => p.map((c) => c.id === cid ? {
                  ...c,
                  ledger: [{ id: `CLR-${Date.now().toString().slice(-4)}`, date, particular: `Hisaab Clear (${mode} ₹${rec} + Chhoot ₹${disc})`, udhaar: 0, jama: rec + disc, cashReceived: rec, mode, status: 'Cleared' }, ...(c.ledger || [])],
                } : c));
                notify('Party ka Hisaab ₹0 clear ho gaya!', 'success');
              }}
              onEditLedgerRow={(cid, idx, upd) => { setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: c.ledger.map((r, i) => i === idx ? upd : r) } : c)); notify('Ledger entry updated!', 'success'); }}
              onDeleteLedgerRow={handleDeleteLedgerRow}
              onNotify={notify}
            />
          )}
          {activeTab === 'suppliers' && (
            <SuppliersExpenses
              expenses={expenses}
              suppliers={suppliers}
              items={items}
              onSaveExpense={(exp, isEdit) => { setExpenses((p) => isEdit ? p.map((e) => e.id === exp.id ? exp : e) : [exp, ...p]); notify(isEdit ? 'Expense updated!' : 'Expense saved!', 'success'); }}
              onDeleteExpense={handleDeleteExpense}
              onRecordSupplierPurchase={handleRecordSupplierPurchase}
              onSaveSupplier={(sup, isEdit) => { setSuppliers((p) => isEdit ? p.map((s) => s.id === sup.id ? sup : s) : [sup, ...p]); notify(isEdit ? 'Supplier updated!' : 'New supplier added!', 'success'); }}
              onDeleteSupplier={handleDeleteSupplier}
              onPaySupplier={handlePaySupplier}
            />
          )}
          {activeTab === 'reports' && (
            <GSTReports
              invoices={invoices}
              expenses={expenses}
              salesReturns={salesReturns}
              onNotify={notify}
              adminLocked={adminLocked}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsBackup
              shopProfile={shopProfile}
              onUpdateProfile={setShopProfile}
              fullState={{ shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, partyRates, cleanResetV35Done: true }}
              onResetAllData={handleResetAllData}
              onRestoreState={(d) => {
                if (d.shopProfile) setShopProfile({ ...DEFAULT_SHOP_PROFILE, ...d.shopProfile });
                if (d.items) setItems(d.items);
                if (d.customers) setCustomers(d.customers);
                if (d.invoices) setInvoices(d.invoices);
                if (d.quotations) setQuotations(d.quotations);
                if (d.salesReturns) setSalesReturns(d.salesReturns);
                if (d.suppliers) setSuppliers(d.suppliers);
                if (d.jobOrders) setJobOrders(d.jobOrders);
                if (d.expenses) setExpenses(d.expenses);
                if (d.partyRates) setPartyRates(d.partyRates);
              }}
              appInfo={appInfo}
              updateStatus={updateStatus}
              onNotify={notify}
              adminLocked={adminLocked}
              onToggleAdminLock={handleToggleAdminLock}
            />
          )}
          {activeTab === 'about' && (
            <AboutJJPlast
              shopProfile={shopProfile}
              onUpdateProfile={(p) => { setShopProfile(p); notify('About details updated!', 'success'); }}
              appInfo={appInfo}
              stats={{ items: items.length, parties: customers.length, bills: invoices.length }}
            />
          )}
        </div>
      </main>

      <DesignerInvoiceModal
        bill={activeDesignerBill}
        shopProfile={shopProfile}
        onClose={() => setActiveDesignerBill(null)}
        onUpdateBillContact={handleUpdateBillContact}
        onNotify={notify}
      />
      <JobSlipModal job={activeJobSlip} shopProfile={shopProfile} onClose={() => setActiveJobSlip(null)} onNotify={notify} />
      <SalesReturnModal invoice={returnInvoice} onSubmitReturn={handleSubmitSalesReturn} onClose={() => setReturnInvoice(null)} />

      <ConfirmModal config={confirmConfig} onClose={() => setConfirmConfig(null)} />
      <PinModal
        open={pinModalState.open}
        title={pinModalState.title}
        subtitle={pinModalState.subtitle}
        expectedPin={shopProfile.adminPin}
        onSuccess={() => pinModalState.onSuccess?.()}
        onClose={() => setPinModalState((s) => ({ ...s, open: false }))}
      />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {spotlightOpen && (
        <div className="no-print fixed inset-0 bg-black/70 z-50 flex items-start justify-center pt-24 p-4">
          <div className="bg-[#141923] border border-yellow-400/50 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center px-4 py-3 border-b border-slate-800 gap-2">
              <Search className="w-4 h-4 text-yellow-400" />
              <input autoFocus value={spotlightQuery} onChange={(e) => setSpotlightQuery(e.target.value)} placeholder="Search item, party, quotation, or bill ID..." className="flex-1 bg-transparent text-sm text-white outline-none" />
              <button onClick={() => setSpotlightOpen(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="max-h-72 overflow-y-auto p-3 space-y-1.5 text-xs">
              {items.filter((i) => i.name.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 4).map((i) => (
                <button key={i.id} onClick={() => { setActiveTab('inventory'); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-slate-800 flex justify-between">
                  <span className="font-semibold text-white">{i.name}</span><span className="text-yellow-400">Stock: {i.stock}</span>
                </button>
              ))}
              {customers.filter((c) => c.name.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 4).map((c) => (
                <button key={c.id} onClick={() => { setActiveTab('khata'); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-slate-800 flex justify-between">
                  <span className="font-semibold text-white">{c.name}</span><span className="text-emerald-400">Party Khata</span>
                </button>
              ))}
              {invoices.filter((inv) => inv.id.toLowerCase().includes(spotlightQuery.toLowerCase()) || inv.customerName.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 4).map((inv) => (
                <button key={inv.id} onClick={() => { setActiveDesignerBill(inv); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-slate-800 flex justify-between">
                  <span className="font-mono text-yellow-300">{inv.id} — {inv.customerName}</span><span className="text-slate-300">Open Bill</span>
                </button>
              ))}
              {quotations.filter((q) => q.id.toLowerCase().includes(spotlightQuery.toLowerCase()) || q.customerName.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 3).map((q) => (
                <button key={q.id} onClick={() => { setActiveDesignerBill(q); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-slate-800 flex justify-between">
                  <span className="font-mono text-sky-300">{q.id} — {q.customerName}</span><span className="text-slate-300">Quotation</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
