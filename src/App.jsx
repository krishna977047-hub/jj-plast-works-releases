import React, { useEffect, useState } from 'react';
import { Search, Plus, X, FileSpreadsheet } from 'lucide-react';
import Sidebar from './components/Sidebar';
import DesignerInvoiceModal from './components/DesignerInvoiceModal';
import JobSlipModal from './components/JobSlipModal';
import Dashboard from './pages/Dashboard';
import POSBilling from './pages/POSBilling';
import PartyExcelSheet from './pages/PartyExcelSheet';
import JobOrders from './pages/JobOrders';
import Inventory from './pages/Inventory';
import KhataBook from './pages/KhataBook';
import AboutJJPlast from './pages/AboutJJPlast';
import { SuppliersExpenses, GSTReports, SettingsBackup } from './pages/SuppliersReportsSettings';
import { DEFAULT_SHOP_PROFILE, INITIAL_ITEMS, INITIAL_CUSTOMERS, INITIAL_INVOICES, INITIAL_JOB_ORDERS, INITIAL_EXPENSES } from './data/initialData';

const STORAGE_KEY = 'jj_plast_works_erp_v32';
const LEGACY_KEYS = ['jj_plast_works_erp_v31', 'jj_plast_works_erp_v30', 'jj_plast_works_erp_v26', 'jj_plast_works_erp_v25'];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [shopProfile, setShopProfile] = useState(DEFAULT_SHOP_PROFILE);
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [jobOrders, setJobOrders] = useState(INITIAL_JOB_ORDERS);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [activeDesignerBill, setActiveDesignerBill] = useState(null);
  const [activeJobSlip, setActiveJobSlip] = useState(null);
  const [appInfo, setAppInfo] = useState({ version: '3.5.0', isPackaged: false, updaterConfigured: false, dataPath: '' });
  const [updateStatus, setUpdateStatus] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');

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
        if (saved.shopProfile) setShopProfile({ ...DEFAULT_SHOP_PROFILE, ...saved.shopProfile });
        if (saved.cleanResetV35Done) {
          if (saved.items) setItems(saved.items);
          if (saved.customers) setCustomers(saved.customers.map((c) => ({ runningSheet: [], ledger: [], whatsapp: c.phone || '', ...c })));
          if (saved.invoices) setInvoices(saved.invoices);
          if (saved.jobOrders) setJobOrders(saved.jobOrders);
          if (saved.expenses) setExpenses(saved.expenses);
        } else {
          // One-time v3.5.0 clean start: clears old sample data while keeping Shop Profile & UPI QR safe
          setItems([]);
          setCustomers([]);
          setInvoices([]);
          setJobOrders([]);
          setExpenses([]);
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
    const payload = { shopProfile, items, customers, invoices, jobOrders, expenses, cleanResetV35Done: true };
    if (window.jjPlastAPI?.saveDB) window.jjPlastAPI.saveDB(payload);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [shopProfile, items, customers, invoices, jobOrders, expenses, loaded]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F1') { e.preventDefault(); setActiveTab('pos'); }
      else if (e.key === 'F2') { e.preventDefault(); setActiveTab('jobs'); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSpotlightOpen((o) => !o); }
      else if (e.key === 'Escape') { setSpotlightOpen(false); setActiveDesignerBill(null); setActiveJobSlip(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSaveInvoice = (bill) => {
    setInvoices((prev) => [bill, ...prev]);
    setItems((prev) => prev.map((item) => {
      const soldQty = bill.items
        .filter((bi) => (bi.id && bi.id === item.id) || bi.name.trim().toLowerCase() === item.name.trim().toLowerCase())
        .reduce((sum, bi) => sum + Number(bi.qty || 0), 0);
      return soldQty > 0 ? { ...item, stock: Math.max(0, Number(item.stock || 0) - soldQty) } : item;
    }));
    if (bill.customerId) {
      setCustomers((prev) => prev.map((c) => {
        if (c.id !== bill.customerId) return c;
        const updatedLedger = bill.paymentMode === 'Udhaar'
          ? [
              {
                id: bill.id,
                date: bill.date,
                particular: bill.items.map((i) => `${i.name} x${i.qty}`).join(', '),
                udhaar: bill.grandTotal,
                jama: 0,
                status: 'Pending',
              },
              ...c.ledger,
            ]
          : c.ledger;
        return {
          ...c,
          phone: bill.customerPhone || c.phone,
          whatsapp: bill.customerWhatsapp || c.whatsapp || c.phone,
          email: bill.customerEmail || c.email,
          ledger: updatedLedger,
        };
      }));
    }
    setActiveDesignerBill(bill);
  };

  const handleUpdateBillContact = (billId, contact) => {
    setInvoices((prev) => prev.map((inv) => inv.id === billId ? { ...inv, ...contact } : inv));
    setActiveDesignerBill((prev) => prev && prev.id === billId ? { ...prev, ...contact } : prev);
  };

  const handleAddCustomer = (cust) => setCustomers((prev) => [cust, ...prev]);
  const handleAddSheetRow = (custId, row) => setCustomers((prev) => prev.map((c) => c.id === custId ? { ...c, runningSheet: [...(c.runningSheet || []), row] } : c));
  const handleEditSheetRow = (custId, rowId, updated) => setCustomers((prev) => prev.map((c) => c.id === custId ? { ...c, runningSheet: (c.runningSheet || []).map((r) => r.id === rowId ? updated : r) } : c));
  const handleDeleteSheetRow = (custId, rowId) => setCustomers((prev) => prev.map((c) => c.id === custId ? { ...c, runningSheet: (c.runningSheet || []).filter((r) => r.id !== rowId) } : c));
  const handleClearSheetAndBill = (custId, bill, shouldClear) => {
    handleSaveInvoice(bill);
    if (shouldClear) setCustomers((prev) => prev.map((c) => c.id === custId ? { ...c, runningSheet: [] } : c));
  };

  const handleSaveExpense = (exp, isEdit) => setExpenses((prev) => isEdit ? prev.map((e) => e.id === exp.id ? exp : e) : [exp, ...prev]);

  const handleResetAllData = () => {
    setItems([]);
    setCustomers([]);
    setInvoices([]);
    setJobOrders([]);
    setExpenses([]);
    setActiveDesignerBill(null);
    setActiveJobSlip(null);
  };

  const titles = {
    dashboard: 'Dashboard Overview',
    pos: 'POS Billing & Designer Invoice',
    excel: 'Party Excel / List & Auto Quantity Tally',
    jobs: 'Job Orders & Raincoat Repair',
    inventory: 'Inventory & Stock',
    khata: 'Khata Book (Udhaar & Hisaab Clear)',
    suppliers: 'Purchase & Shop Expenses',
    reports: 'GST & Tax Reports',
    settings: 'Settings, UPI QR & Auto-Update',
    about: 'About JJ Plast Works',
  };

  const lowStockCount = items.filter((i) => i.stock <= i.minStock && i.minStock > 0).length;
  const activeJobsCount = jobOrders.filter((j) => j.stage !== 'Delivered').length;

  return (
    <div className="flex min-h-screen bg-[#090B10] text-slate-100">
      <Sidebar
        shopProfile={shopProfile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockCount}
        activeJobsCount={activeJobsCount}
        appVersion={appInfo.version}
      />

      <main className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-16 px-6 border-b border-slate-800/80 bg-[#0D1017]/90 backdrop-blur flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-white truncate">{titles[activeTab]}</h2>
            <p className="text-[11px] text-slate-400">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' })} • <span className="text-emerald-400 font-semibold">Shop Open</span>
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button onClick={() => setSpotlightOpen(true)} className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-xl bg-[#141923] border border-slate-800 text-xs text-slate-400 w-48 justify-between">
              <span className="flex items-center gap-1.5"><Search className="w-3.5 h-3.5" /> Search...</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 font-mono">Ctrl+K</kbd>
            </button>
            <button onClick={() => setActiveTab('excel')} className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500 hover:text-black font-extrabold text-xs flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" /> Party Excel List
            </button>
            <button onClick={() => setActiveTab('pos')} className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold text-xs flex items-center gap-1.5">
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
              onDeleteInvoice={(id) => setInvoices((p) => p.filter((i) => i.id !== id))}
              onViewBill={setActiveDesignerBill}
            />
          )}
          {activeTab === 'pos' && <POSBilling shopProfile={shopProfile} items={items} customers={customers} onSaveInvoice={handleSaveInvoice} />}
          {activeTab === 'excel' && (
            <PartyExcelSheet
              shopProfile={shopProfile}
              customers={customers}
              items={items}
              onAddCustomer={handleAddCustomer}
              onAddSheetRow={handleAddSheetRow}
              onEditSheetRow={handleEditSheetRow}
              onDeleteSheetRow={handleDeleteSheetRow}
              onClearSheetAndBill={handleClearSheetAndBill}
            />
          )}
          {activeTab === 'jobs' && (
            <JobOrders
              jobOrders={jobOrders}
              onSaveJob={(job, isEdit) => setJobOrders((p) => isEdit ? p.map((j) => j.id === job.id ? job : j) : [job, ...p])}
              onDeleteJob={(id) => setJobOrders((p) => p.filter((j) => j.id !== id))}
              onAdvanceStage={(id, st) => setJobOrders((p) => p.map((j) => j.id === id ? { ...j, stage: st } : j))}
              onViewSlip={setActiveJobSlip}
            />
          )}
          {activeTab === 'inventory' && (
            <Inventory
              items={items}
              onSaveItem={(item, isEdit) => setItems((p) => isEdit ? p.map((i) => i.id === item.id ? item : i) : [item, ...p])}
              onDeleteItem={(id) => setItems((p) => p.filter((i) => i.id !== id))}
              onRestockItem={(id, qty) => setItems((p) => p.map((i) => i.id === id ? { ...i, stock: Number(i.stock || 0) + qty } : i))}
            />
          )}
          {activeTab === 'khata' && (
            <KhataBook
              shopProfile={shopProfile}
              customers={customers}
              onSaveCustomer={(cust, isEdit) => setCustomers((p) => isEdit ? p.map((c) => c.id === cust.id ? cust : c) : [cust, ...p])}
              onDeleteCustomer={(id) => setCustomers((p) => p.filter((c) => c.id !== id))}
              onRecordJama={(cid, amt, mode) => setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: [{ id: `PMT-${Date.now().toString().slice(-4)}`, date: new Date().toISOString().slice(0, 10), particular: `${mode} Payment Received (Jama)`, udhaar: 0, jama: amt, status: 'Received' }, ...c.ledger] } : c))}
              onClearHisaab={(cid, rec, disc) => setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: [{ id: `CLR-${Date.now().toString().slice(-4)}`, date: new Date().toISOString().slice(0, 10), particular: `Hisaab Clear (Jama ₹${rec} + Chhoot ₹${disc})`, udhaar: 0, jama: rec + disc, status: 'Cleared' }, ...c.ledger] } : c))}
              onEditLedgerRow={(cid, idx, updatedRow) => setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: c.ledger.map((r, i) => i === idx ? updatedRow : r) } : c))}
              onDeleteLedgerRow={(cid, idx) => setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: c.ledger.filter((_, i) => i !== idx) } : c))}
            />
          )}
          {activeTab === 'suppliers' && (
            <SuppliersExpenses
              expenses={expenses}
              onSaveExpense={handleSaveExpense}
              onDeleteExpense={(id) => setExpenses((p) => p.filter((e) => e.id !== id))}
            />
          )}
          {activeTab === 'reports' && <GSTReports invoices={invoices} expenses={expenses} />}
          {activeTab === 'settings' && (
            <SettingsBackup
              shopProfile={shopProfile}
              onUpdateProfile={setShopProfile}
              fullState={{ shopProfile, items, customers, invoices, jobOrders, expenses, cleanResetV35Done: true }}
              onResetAllData={handleResetAllData}
              onRestoreState={(d) => {
                if (d.shopProfile) setShopProfile({ ...DEFAULT_SHOP_PROFILE, ...d.shopProfile });
                if (d.items) setItems(d.items);
                if (d.customers) setCustomers(d.customers);
                if (d.invoices) setInvoices(d.invoices);
                if (d.jobOrders) setJobOrders(d.jobOrders);
                if (d.expenses) setExpenses(d.expenses);
              }}
              appInfo={appInfo}
              updateStatus={updateStatus}
            />
          )}
          {activeTab === 'about' && (
            <AboutJJPlast
              shopProfile={shopProfile}
              onUpdateProfile={setShopProfile}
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
      />
      <JobSlipModal job={activeJobSlip} shopProfile={shopProfile} onClose={() => setActiveJobSlip(null)} />

      {spotlightOpen && (
        <div className="no-print fixed inset-0 bg-black/70 z-50 flex items-start justify-center pt-24 p-4">
          <div className="bg-[#141923] border border-yellow-400/50 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center px-4 py-3 border-b border-slate-800 gap-2">
              <Search className="w-4 h-4 text-yellow-400" />
              <input autoFocus value={spotlightQuery} onChange={(e) => setSpotlightQuery(e.target.value)} placeholder="Search item, party, or bill ID..." className="flex-1 bg-transparent text-sm text-white outline-none" />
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
