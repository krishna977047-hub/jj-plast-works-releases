import QuickWhatsAppCopyModal from './components/QuickWhatsAppCopyModal';
import React, { useEffect, useRef, useState } from 'react';
import { Search, Plus, X, FileSpreadsheet, Lock, Unlock, Volume2, VolumeX, Menu, Cloud, CloudOff } from 'lucide-react';
import Sidebar from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';
import AndroidUpdateBanner from './components/AndroidUpdateBanner';
import AppLockScreen from './components/AppLockScreen';
import PublicShareViewer from './components/PublicShareViewer';
import DesignerInvoiceModal from './components/DesignerInvoiceModal';
import JobSlipModal from './components/JobSlipModal';
import SalesReturnModal from './components/SalesReturnModal';
import RateListModal from './components/RateListModal';
import { ToastBanner, ConfirmModal, PinModal } from './components/AppDialogs';
import Dashboard from './pages/Dashboard';
import POSBilling from './pages/POSBilling';
import Quotations from './pages/Quotations';
import PartyExcelSheet from './pages/PartyExcelSheet';
import DayBook from './pages/DayBook';
import JobOrders from './pages/JobOrders';
import Inventory from './pages/Inventory';
import KhataBook from './pages/KhataBook';
import UdharDashboard from './pages/UdharDashboard';
import AuditLog from './pages/AuditLog';
import AboutJJPlast from './pages/AboutJJPlast';
import { SuppliersExpenses, SalesReports, SettingsBackup } from './pages/SuppliersReportsSettings';
import {
  DEFAULT_SHOP_PROFILE, INITIAL_ITEMS, INITIAL_CUSTOMERS, INITIAL_INVOICES,
  INITIAL_QUOTATIONS, INITIAL_SALES_RETURNS, INITIAL_SUPPLIERS, INITIAL_JOB_ORDERS, INITIAL_EXPENSES,
} from './data/initialData';
import { formatSerialId, formatINR, copyTextSafely } from './utils/format';
import { speakHindi, triggerDesktopAlert, unlockAudioForMobile } from './utils/voice';
import {
  SYNC_COLLECTIONS, loadSavedCloudConfig, saveCloudConfigLocal, initFirebaseClient, resetFirebaseClient,
  watchCloudAuth, cloudSignIn, cloudSignUp, cloudSignOut, subscribeToShop, makeRecordMap,
  pushDoc, removeDoc, pushMeta, splitProfileForCloud, uploadFullStateToCloud, pullFullStateFromCloud,
  detectDeviceLabel, pushAuditLog, subscribeAuditLogs,
  saveCloudBackupSnapshot, listCloudBackups, fetchCloudBackupSnapshot,
  publishPublicShare, buildStableShareToken, getPortalShareUrl, DEFAULT_PORTAL_URL,
} from './utils/cloudSync';

const STORAGE_KEY = 'jj_plast_works_erp_v32';
const LEGACY_KEYS = ['jj_plast_works_erp_v31', 'jj_plast_works_erp_v30', 'jj_plast_works_erp_v26', 'jj_plast_works_erp_v25'];

const nowTimeStr = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

function getShareTokenFromUrl() {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search || '');
    const fromQuery = params.get('share');
    if (fromQuery) return fromQuery.trim();
    const hash = window.location.hash || '';
    const m = hash.match(/share=([^&]+)/i);
    if (m && m[1]) return decodeURIComponent(m[1]).trim();
  } catch {}
  return '';
}

export default function App() {
  const publicShareToken = getShareTokenFromUrl();
  if (publicShareToken) {
    return <PublicShareViewer shareToken={publicShareToken} />;
  }

  return <ErpMainApp />;
}

function ErpMainApp() {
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
  const [directCashIns, setDirectCashIns] = useState([]);
  const [partyRates, setPartyRates] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);
  const [cloudBackups, setCloudBackups] = useState([]);

  const [editingDoc, setEditingDoc] = useState(null);
  const [activeDesignerBill, setActiveDesignerBill] = useState(null);
  const [activeJobSlip, setActiveJobSlip] = useState(null);
  const [returnInvoice, setReturnInvoice] = useState(null);
  const [rateListOpen, setRateListOpen] = useState(false);

  const [adminLocked, setAdminLocked] = useState(false);
  const [appScreenLocked, setAppScreenLocked] = useState(false);
  const bgTimestampRef = useRef(0);
  const [pinModalState, setPinModalState] = useState({ open: false, title: '', subtitle: '', onSuccess: null });

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const [confirmConfig, setConfirmConfig] = useState(null);
  const lastAlertKeyRef = useRef('');

  const [showWaCopyModal, setShowWaCopyModal] = useState(false);
  const [waModalInitialData, setWaModalInitialData] = useState(null);
  const [khataFocusId, setKhataFocusId] = useState('');
  const [appInfo, setAppInfo] = useState({ version: '4.0.1', isPackaged: false, updaterConfigured: false, dataPath: '', autoBackupDir: '' });

  const openWaCopyWithData = (data = null) => {
    setWaModalInitialData(data);
    setShowWaCopyModal(true);
  };
  const [updateStatus, setUpdateStatus] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cloud Sync state (PC #1 + PC #2 + Android APK)
  const [cloudConfig, setCloudConfig] = useState(() => loadSavedCloudConfig());
  const [cloudUser, setCloudUser] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('off');
  const [cloudMessage, setCloudMessage] = useState('');
  const cloudReadyRef = useRef(false);
  const cloudUnsubsRef = useRef(null);
  const applyingRemoteRef = useRef(false);
  const lastCloudMapsRef = useRef({});
  const lastCloudProfileJsonRef = useRef('');
  const lastCloudBrandingJsonRef = useRef('');
  const lastCloudRatesJsonRef = useRef('');
  const isElectronEnv = Boolean(typeof window !== 'undefined' && window.jjPlastAPI?.isElectron);

  const notify = (message, type = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  const sayAction = (text, { remote = false } = {}) => {
    if (shopProfile.voiceEnabled === false) return;
    if (remote && shopProfile.voiceOnRemoteSync === false) return;
    if (!remote && shopProfile.voiceOnMoney === false) return;
    speakHindi(text, { enabled: true, volume: shopProfile.voiceVolume ?? 1 });
  };

  const recordAudit = (category, title, details = '', amount = 0) => {
    const entry = {
      id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      date: new Date().toISOString().slice(0, 10),
      time: nowTimeStr(),
      device: detectDeviceLabel(),
      category,
      title,
      details,
      amount: Number(amount || 0),
    };
    setAuditLogs((prev) => [entry, ...(prev || [])].slice(0, 150));
    if (cloudUser?.uid) {
      pushAuditLog(cloudUser.uid, entry);
    }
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
        if (saved.cloudConfig && saved.cloudConfig.apiKey) {
          saveCloudConfigLocal(saved.cloudConfig);
          setCloudConfig(saved.cloudConfig);
        } else {
          const fallbackCfg = loadSavedCloudConfig();
          if (fallbackCfg) setCloudConfig(fallbackCfg);
        }
        if (saved.shopProfile) {
          const merged = { ...DEFAULT_SHOP_PROFILE, ...saved.shopProfile };
          setShopProfile(merged);
          if (merged.adminPin) setAdminLocked(true);
          if (merged.adminPin && merged.appLockEnabled) setAppScreenLocked(true);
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
          if (saved.directCashIns) setDirectCashIns(saved.directCashIns);
          if (saved.partyRates) setPartyRates(saved.partyRates);
          if (saved.auditLogs) setAuditLogs(saved.auditLogs.slice(0, 150));
        } else {
          setItems([]); setCustomers([]); setInvoices([]); setQuotations([]);
          setSalesReturns([]); setSuppliers([]); setJobOrders([]); setExpenses([]); setDirectCashIns([]); setPartyRates({});
        }
      }
      setLoaded(true);
    }
    init();

    let unsubscribe = null;
    if (window.jjPlastAPI?.onUpdateStatus) {
      unsubscribe = window.jjPlastAPI.onUpdateStatus((payload) => setUpdateStatus(payload));
    }
    const handleFirstInteract = () => {
      unlockAudioForMobile();
    };
    window.addEventListener('pointerdown', handleFirstInteract, { once: true, passive: true });
    window.addEventListener('touchstart', handleFirstInteract, { once: true, passive: true });
    return () => {
      if (unsubscribe) unsubscribe();
      window.removeEventListener('pointerdown', handleFirstInteract);
      window.removeEventListener('touchstart', handleFirstInteract);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const z = shopProfile.displayZoom || 'auto';
    if (window.jjPlastAPI?.setDisplayZoom) {
      window.jjPlastAPI.setDisplayZoom(z).catch(() => {});
    }
  }, [loaded, shopProfile.displayZoom]);

  useEffect(() => {
    if (!shopProfile.adminPin || !shopProfile.appLockEnabled) return;
    const onVisChange = () => {
      if (document.hidden) {
        bgTimestampRef.current = Date.now();
      } else if (bgTimestampRef.current && Date.now() - bgTimestampRef.current > 60000) {
        setAppScreenLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, [shopProfile.adminPin, shopProfile.appLockEnabled]);

  useEffect(() => {
    if (!loaded) return;
    const payload = {
      shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns, partyRates, auditLogs, cloudConfig,
      cleanResetV35Done: true,
    };
    if (window.jjPlastAPI?.saveDB) window.jjPlastAPI.saveDB(payload);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns, partyRates, cloudConfig, loaded]);

  const collectionSetters = {
    items: setItems,
    customers: setCustomers,
    invoices: setInvoices,
    quotations: setQuotations,
    salesReturns: setSalesReturns,
    suppliers: setSuppliers,
    jobOrders: setJobOrders,
    expenses: setExpenses,
    directCashIns: setDirectCashIns,
  };

  const applyRemoteSnapshotState = (colName, list) => {
    const prevMap = lastCloudMapsRef.current[colName];
    const nextMap = makeRecordMap(list);

    if (cloudReadyRef.current && prevMap) {
      const prevItems = new Map();
      prevMap.forEach((rawJson, k) => {
        try { prevItems.set(k, JSON.parse(rawJson)); } catch {}
      });
      const nextItems = new Map();
      (list || []).forEach((it) => {
        if (!it?.id) return;
        const k = String(it.id).split('/').join('__').split('\\').join('__').split('#').join('_');
        nextItems.set(k, it);
      });

      const added = [];
      const deleted = [];
      nextItems.forEach((it, k) => {
        if (!prevMap.has(k)) added.push(it);
      });
      prevMap.forEach((_raw, k) => {
        if (!nextItems.has(k)) deleted.push(prevItems.get(k));
      });

      const announce = (msg) => sayAction(`दूसरे डिवाइस से अपडेट: ${msg}`, { remote: true });

      if (colName === 'expenses') {
        if (added.length === 1 && deleted.length === 0) {
          const ex = added[0];
          announce(`${ex.mode || ''} खर्च ${Math.round(Number(ex.amount || 0))} रुपये जोड़ा गया, ${ex.title || ''}`);
        } else if (deleted.length === 1 && added.length === 0) {
          const ex = deleted[0] || {};
          announce(`खर्च ${Math.round(Number(ex.amount || 0))} रुपये हटाया गया`);
        } else if (added.length || deleted.length) {
          announce(`आज का हिसाब खर्च में ${added.length} जोड़े और ${deleted.length} हटाए गए`);
        }
      } else if (colName === 'directCashIns') {
        if (added.length === 1 && deleted.length === 0) {
          const dc = added[0];
          announce(`${dc.mode || ''} जमा ${Math.round(Number(dc.amount || 0))} रुपये जोड़े गए`);
        } else if (deleted.length === 1 && added.length === 0) {
          const dc = deleted[0] || {};
          announce(`जमा ${Math.round(Number(dc.amount || 0))} रुपये हटाए गए`);
        } else if (added.length || deleted.length) {
          announce(`आज का हिसाब जमा में ${added.length} जोड़े और ${deleted.length} हटाए गए`);
        }
      } else if (colName === 'invoices') {
        if (added.length === 1 && deleted.length === 0) {
          const inv = added[0];
          announce(`नया बिल ${Math.round(Number(inv.grandTotal || 0))} रुपये का बना, ${inv.customerName || ''}`);
        } else if (deleted.length === 1 && added.length === 0) {
          const inv = deleted[0] || {};
          announce(`बिल ${inv.id || ''} हटाया गया`);
        }
      } else if (colName === 'customers') {
        if (added.length === 1 && deleted.length === 0) {
          announce(`नई पार्टी ${added[0].name || ''} जोड़ी गई`);
        } else if (deleted.length === 1 && added.length === 0) {
          announce(`पार्टी ${deleted[0]?.name || ''} हटाई गई`);
        }
      } else if (colName === 'jobOrders') {
        if (added.length === 1 && deleted.length === 0) {
          announce(`नया जॉब ऑर्डर ${added[0].client || ''} के लिए बना`);
        } else if (deleted.length === 1 && added.length === 0) {
          announce(`जॉब ऑर्डर ${deleted[0]?.id || ''} हटाया गया`);
        }
      } else if (colName === 'items') {
        if (added.length === 1 && deleted.length === 0) {
          announce(`नया आइटम ${added[0].name || ''} स्टॉक में जोड़ा गया`);
        } else if (deleted.length === 1 && added.length === 0) {
          announce(`आइटम ${deleted[0]?.name || ''} हटाया गया`);
        }
      }
    }

    lastCloudMapsRef.current[colName] = nextMap;
    applyingRemoteRef.current = true;
    const setter = collectionSetters[colName];
    if (setter) setter(list);
    setTimeout(() => { applyingRemoteRef.current = false; }, 120);
  };

  useEffect(() => {
    if (!loaded || !cloudConfig) {
      setCloudUser(null);
      setCloudStatus('off');
      cloudReadyRef.current = false;
      return;
    }
    let unsubAuth = () => {};
    let cancelled = false;
    (async () => {
      try {
        await initFirebaseClient(cloudConfig);
        if (cancelled) return;
        unsubAuth = watchCloudAuth((u) => {
          setCloudUser(u || null);
          if (!u) {
            setCloudStatus('off');
            cloudReadyRef.current = false;
            cloudUnsubsRef.current?.();
            cloudUnsubsRef.current = null;
          }
        });
      } catch (err) {
        if (!cancelled) {
          setCloudStatus('error');
          setCloudMessage(err?.message || 'Firebase init error.');
        }
      }
    })();
    return () => {
      cancelled = true;
      unsubAuth();
    };
  }, [loaded, cloudConfig]);

  useEffect(() => {
    if (!loaded || !cloudUser) return;
    setCloudStatus('syncing');
    setCloudMessage('Cloud se connect ho raha hai...');
    cloudReadyRef.current = false;

    const unsub = subscribeToShop(cloudUser.uid, {
      onCollection: (colName, list) => {
        if (!cloudReadyRef.current && list.length === 0) {
          lastCloudMapsRef.current[colName] = new Map();
          return;
        }
        applyRemoteSnapshotState(colName, list);
      },
      onMeta: (metaKey, data) => {
        if (!data) {
          if (metaKey === 'profile') lastCloudProfileJsonRef.current = '';
          if (metaKey === 'branding') lastCloudBrandingJsonRef.current = '';
          if (metaKey === 'partyRates') lastCloudRatesJsonRef.current = '';
          return;
        }
        applyingRemoteRef.current = true;
        if (metaKey === 'profile') {
          const clean = { ...data };
          delete clean._updatedAt;
          lastCloudProfileJsonRef.current = JSON.stringify(clean);
          setShopProfile((prev) => ({ ...prev, ...clean }));
        } else if (metaKey === 'branding') {
          const clean = { ...data };
          delete clean._updatedAt;
          lastCloudBrandingJsonRef.current = JSON.stringify(clean);
          setShopProfile((prev) => ({ ...prev, ...clean }));
        } else if (metaKey === 'partyRates') {
          const rates = data.rates || {};
          lastCloudRatesJsonRef.current = JSON.stringify(rates);
          setPartyRates(rates);
        }
        setTimeout(() => { applyingRemoteRef.current = false; }, 120);
      },
      onInitialReady: () => {
        cloudReadyRef.current = true;
        setCloudStatus('synced');
        setCloudMessage(`Live sync active • ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
      },
      onError: (err) => {
        setCloudStatus('error');
        setCloudMessage(err?.message || 'Firestore permission/network error.');
      },
    });
    const unsubAudit = subscribeAuditLogs(
      cloudUser.uid,
      (remoteLogs) => {
        if (remoteLogs && remoteLogs.length > 0) setAuditLogs(remoteLogs);
      },
      () => {}
    );
    listCloudBackups(cloudUser.uid).then(setCloudBackups).catch(() => {});

    cloudUnsubsRef.current = () => {
      unsub?.();
      unsubAudit?.();
    };
    return () => {
      unsub?.();
      unsubAudit?.();
      cloudUnsubsRef.current = null;
      cloudReadyRef.current = false;
    };
  }, [loaded, cloudUser]);

  // Automatic 1x Daily Cloud Backup Snapshot (Free Firestore, keeps last 7 days)
  useEffect(() => {
    if (!loaded || !cloudUser || cloudStatus !== 'synced') return;
    const todayKey = new Date().toISOString().slice(0, 10);
    const guardKey = `jj_last_cloud_backup_${cloudUser.uid}`;
    if (localStorage.getItem(guardKey) === todayKey) return;
    const hasData = invoices.length > 0 || customers.length > 0 || items.length > 0;
    if (!hasData) return;

    const timer = setTimeout(() => {
      saveCloudBackupSnapshot(cloudUser.uid, {
        shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns, partyRates,
      }, { dateKey: todayKey })
        .then(() => {
          localStorage.setItem(guardKey, todayKey);
          return listCloudBackups(cloudUser.uid);
        })
        .then((list) => { if (list) setCloudBackups(list); })
        .catch(() => {});
    }, 6000);
    return () => clearTimeout(timer);
  }, [loaded, cloudUser, cloudStatus, invoices.length, customers.length, items.length]);

  useEffect(() => {
    if (!loaded || !cloudUser || !cloudReadyRef.current || applyingRemoteRef.current) return;
    const allLocal = { items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns };
    const tasks = [];

    SYNC_COLLECTIONS.forEach((colName) => {
      const prevMap = lastCloudMapsRef.current[colName];
      if (!prevMap) return;
      const currArr = allLocal[colName] || [];
      const currMap = makeRecordMap(currArr);

      currArr.forEach((item) => {
        if (!item?.id) return;
        const key = String(item.id).split('/').join('__').split('\\').join('__').split('#').join('_');
        const nextJson = currMap.get(key);
        if (prevMap.get(key) !== nextJson) {
          tasks.push(pushDoc(cloudUser.uid, colName, item));
        }
      });

      prevMap.forEach((_val, oldKey) => {
        if (!currMap.has(oldKey)) {
          tasks.push(removeDoc(cloudUser.uid, colName, oldKey));
        }
      });

      lastCloudMapsRef.current[colName] = currMap;
    });

    if (tasks.length > 0) {
      setCloudStatus('syncing');
      Promise.all(tasks)
        .then(() => {
          setCloudStatus('synced');
          setCloudMessage(`Synced ${tasks.length} change(s) • ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
        })
        .catch((err) => {
          setCloudStatus('error');
          setCloudMessage(err?.message || 'Sync write failed.');
        });
    }
  }, [loaded, cloudUser, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns]);

  useEffect(() => {
    if (!loaded || !cloudUser || !cloudReadyRef.current || applyingRemoteRef.current) return;
    const { profile, branding } = splitProfileForCloud(shopProfile);
    const profJson = JSON.stringify(profile);
    const brandJson = JSON.stringify(branding);
    const ops = [];
    if (lastCloudProfileJsonRef.current && profJson !== lastCloudProfileJsonRef.current) {
      lastCloudProfileJsonRef.current = profJson;
      ops.push(pushMeta(cloudUser.uid, 'profile', profile));
    }
    if (brandJson.length < 900000 && brandJson !== lastCloudBrandingJsonRef.current && lastCloudBrandingJsonRef.current !== '') {
      lastCloudBrandingJsonRef.current = brandJson;
      ops.push(pushMeta(cloudUser.uid, 'branding', branding));
    }
    if (ops.length > 0) {
      Promise.all(ops).catch((err) => setCloudMessage(err?.message || 'Profile sync error.'));
    }
  }, [loaded, cloudUser, shopProfile]);

  useEffect(() => {
    if (!loaded || !cloudUser || !cloudReadyRef.current || applyingRemoteRef.current) return;
    const rJson = JSON.stringify(partyRates || {});
    if (lastCloudRatesJsonRef.current && rJson !== lastCloudRatesJsonRef.current) {
      lastCloudRatesJsonRef.current = rJson;
      pushMeta(cloudUser.uid, 'partyRates', { rates: partyRates || {} }).catch(() => {});
    }
  }, [loaded, cloudUser, partyRates]);

  const cloudProps = {
    config: cloudConfig,
    user: cloudUser,
    status: cloudStatus,
    message: cloudMessage,
    cloudBackups,
    onRefreshCloudBackups: async () => {
      if (!cloudUser) return;
      const list = await listCloudBackups(cloudUser.uid);
      setCloudBackups(list);
      notify(`${list.length} Cloud Backup snapshot(s) mil gaye.`, 'info');
    },
    onSaveCloudSnapshot: async () => {
      if (!cloudUser) {
        notify('Pehle Cloud Sync me Login karein.', 'error');
        return;
      }
      try {
        const res = await saveCloudBackupSnapshot(cloudUser.uid, {
          shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns, partyRates,
        });
        const list = await listCloudBackups(cloudUser.uid);
        setCloudBackups(list);
        recordAudit('system', 'Cloud Backup Saved', `Snapshot ${res.id} (${res.sizeKb} KB) saved`, 0);
        notify(`Cloud Backup (${res.id}) save ho gaya! (${res.sizeKb} KB)`, 'success');
      } catch (err) {
        notify(err?.message || 'Cloud Backup save fail hua.', 'error');
      }
    },
    onRestoreCloudSnapshot: (backupId) => {
      if (!cloudUser) return;
      runProtected('Restore Cloud Backup', () => {
        askConfirm({
          title: `Restore Cloud Backup (${backupId})?`,
          message: `Kya aap ${backupId} ke Cloud Backup se poora data restore karna chahte hain? Current data us snapshot se replace ho jayega.`,
          confirmText: 'Yes, Restore',
          danger: true,
          onConfirm: async () => {
            try {
              const d = await fetchCloudBackupSnapshot(cloudUser.uid, backupId);
              if (d.shopProfile) setShopProfile((prev) => ({ ...DEFAULT_SHOP_PROFILE, ...prev, ...d.shopProfile }));
              if (d.items) setItems(d.items);
              if (d.customers) setCustomers(d.customers);
              if (d.invoices) setInvoices(d.invoices);
              if (d.quotations) setQuotations(d.quotations);
              if (d.salesReturns) setSalesReturns(d.salesReturns);
              if (d.suppliers) setSuppliers(d.suppliers);
              if (d.jobOrders) setJobOrders(d.jobOrders);
              if (d.expenses) setExpenses(d.expenses);
              if (d.directCashIns) setDirectCashIns(d.directCashIns);
              if (d.partyRates) setPartyRates(d.partyRates);
              recordAudit('system', 'Cloud Backup Restored', `Restored snapshot ${backupId}`, 0);
              notify(`Cloud Backup (${backupId}) successfully restore ho gaya!`, 'success');
            } catch (err) {
              notify(err?.message || 'Cloud Backup restore fail hua.', 'error');
            }
          },
        });
      });
    },
    onSaveConfig: async (cfg) => {
      await resetFirebaseClient();
      saveCloudConfigLocal(cfg);
      setCloudConfig(cfg);
      setCloudUser(null);
      setCloudMessage('Firebase config save ho gaya — ab Login karein.');
    },
    onSignIn: async (email, pass) => {
      await initFirebaseClient(cloudConfig);
      await cloudSignIn(email, pass);
      notify('Cloud Sync login successful! Live sync shuru.', 'success');
    },
    onSignUp: async (email, pass) => {
      await initFirebaseClient(cloudConfig);
      await cloudSignUp(email, pass);
      notify('Shop Cloud Account ban gaya! Ab "Upload This Device Data → Cloud" dabayein.', 'success');
    },
    onSignOut: async () => {
      await cloudSignOut();
      notify('Cloud Sync disconnected.', 'info');
    },
    onPushProfile: async (updatedProfile) => {
      if (!cloudUser) return;
      const { profile, branding } = splitProfileForCloud(updatedProfile || shopProfile);
      await pushMeta(cloudUser.uid, 'profile', profile);
      lastCloudProfileJsonRef.current = JSON.stringify(profile);
      const brandJson = JSON.stringify(branding);
      if (brandJson.length < 900000) {
        await pushMeta(cloudUser.uid, 'branding', branding);
        lastCloudBrandingJsonRef.current = brandJson;
      }
    },
    onUploadLocal: async () => {
      if (!cloudUser) return;
      try {
        setCloudStatus('syncing');
        const res = await uploadFullStateToCloud(cloudUser.uid, {
          shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns, partyRates,
        });
        SYNC_COLLECTIONS.forEach((colName) => {
          const mapObj = { items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns };
          lastCloudMapsRef.current[colName] = makeRecordMap(mapObj[colName] || []);
        });
        const { profile, branding } = splitProfileForCloud(shopProfile);
        lastCloudProfileJsonRef.current = JSON.stringify(profile);
        lastCloudBrandingJsonRef.current = JSON.stringify(branding);
        lastCloudRatesJsonRef.current = JSON.stringify(partyRates || {});
        cloudReadyRef.current = true;
        setCloudStatus('synced');
        setCloudMessage(`Uploaded ${res.count} records to Cloud!`);
        notify(`PC ka poora data (${res.count} records) Cloud par upload ho gaya!`, 'success');
      } catch (err) {
        setCloudStatus('error');
        setCloudMessage(err?.message || 'Upload failed.');
        notify(err?.message || 'Upload fail hua.', 'error');
      }
    },
    onPullCloud: async () => {
      if (!cloudUser) return;
      try {
        setCloudStatus('syncing');
        const data = await pullFullStateFromCloud(cloudUser.uid);
        SYNC_COLLECTIONS.forEach((colName) => {
          if (data[colName]) applyRemoteSnapshotState(colName, data[colName]);
        });
        applyingRemoteRef.current = true;
        if (data.profile || data.branding) {
          setShopProfile((prev) => ({ ...prev, ...(data.profile || {}), ...(data.branding || {}) }));
        }
        if (data.partyRates) setPartyRates(data.partyRates);
        setTimeout(() => { applyingRemoteRef.current = false; }, 120);
        setCloudStatus('synced');
        setCloudMessage(`Pulled latest data • ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
        notify('Cloud se latest data pull ho gaya!', 'success');
      } catch (err) {
        setCloudStatus('error');
        notify(err?.message || 'Pull fail hua.', 'error');
      }
    },
  };

  useEffect(() => {
    if (!loaded || shopProfile.voiceEnabled === false) return;
    const checkReminders = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayStr = now.toISOString().slice(0, 10);
      const voiceOpts = { enabled: shopProfile.voiceEnabled !== false, volume: shopProfile.voiceVolume ?? 1 };

      if (hhmm === (shopProfile.morningReminderTime || '11:00')) {
        const key = `morning-${todayStr}-${hhmm}`;
        if (lastAlertKeyRef.current !== key) {
          lastAlertKeyRef.current = key;
          const dueJobs = jobOrders.filter((j) => j.stage !== 'Delivered' && j.deliveryDate && j.deliveryDate <= todayStr);
          const pendingUdhaar = customers.reduce((s, c) => s + Math.max(0, (c.ledger || []).reduce((a, l) => a + (Number(l.udhaar || 0) - Number(l.jama || 0)), 0)), 0);
          const lowItems = items.filter((i) => i.stock <= i.minStock && i.minStock > 0);

          const parts = [];
          if (dueJobs.length > 0) parts.push(`आज ${dueJobs.length} जॉब ऑर्डर की डिलीवरी है।`);
          if (pendingUdhaar > 0) parts.push(`कुल ${Math.round(pendingUdhaar)} रुपये उधारी बाकी है।`);
          if (lowItems.length > 0) parts.push(`${lowItems.length} आइटम का स्टॉक कम है।`);

          if (parts.length > 0) {
            const msg = parts.join(' ');
            triggerDesktopAlert('JJ Plast Works — Daily Reminder', `${dueJobs.length} Jobs Due • Udhaar ₹${Math.round(pendingUdhaar)} • ${lowItems.length} Low Stock`, `नमस्ते, जे जे प्लास्ट वर्क्स रिमाइंडर। ${msg}`, voiceOpts);
            notify(`Daily Reminder: ${dueJobs.length} Jobs Due, ${lowItems.length} Low Stock`, 'info');
          }
        }
      }

      if (hhmm === (shopProfile.eveningClosingTime || '20:00')) {
        const key = `evening-${todayStr}-${hhmm}`;
        if (lastAlertKeyRef.current !== key) {
          lastAlertKeyRef.current = key;
          triggerDesktopAlert(
            'JJ Plast Works — Dukaan Closing Reminder',
            'Aaj Ka Hisaab (Galla Cash, UPI aur Auto-Backup) check kar lijiye.',
            'शाम का समय हो गया है। कृपया आज का हिसाब और गल्ला क्लोजिंग चेक कर लीजिए।',
            voiceOpts
          );
          notify('Dukaan Closing Reminder: Aaj Ka Hisaab check kar lein!', 'info');
        }
      }
    };

    const timer = setInterval(checkReminders, 45000);
    return () => clearInterval(timer);
  }, [loaded, shopProfile, jobOrders, customers, items]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F1') { e.preventDefault(); setActiveTab('pos'); }
      else if (e.key === 'F2') { e.preventDefault(); setActiveTab('jobs'); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSpotlightOpen((o) => !o); }
      else if (e.key === 'Escape') { setSpotlightOpen(false); setActiveDesignerBill(null); setActiveJobSlip(null); setReturnInvoice(null); setRateListOpen(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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

  const getShopPublicSummary = () => ({
    name: shopProfile.name,
    tagline: shopProfile.tagline,
    address: shopProfile.address,
    phone: shopProfile.whatsapp || shopProfile.phone,
    upiId: shopProfile.upiId || '',
  });

  const handleShareOnlineBill = async (bill) => {
    if (!cloudUser) {
      notify('Live Online Link banane ke liye pehle Settings me Cloud Sync Login karein.', 'error');
      return;
    }
    try {
      const token = buildStableShareToken(cloudUser.uid, bill.isQuotation ? 'qtn' : 'bill', bill.id);
      const subtotal = Number(bill.subtotal || (bill.items || []).reduce((s, it) => s + Number(it.total || 0), 0));
      const discount = Number(bill.discount || 0);
      const grandTotal = Math.max(0, subtotal - discount);
      const paidAmount = bill.paidAmount !== undefined ? Math.min(grandTotal, Number(bill.paidAmount)) : (bill.status === 'PAID' ? grandTotal : 0);
      const balanceDue = Math.max(0, grandTotal - paidAmount);

      await publishPublicShare(cloudUser.uid, token, {
        type: 'bill',
        title: `Bill ${bill.id}`,
        docId: bill.id,
        date: bill.date,
        customerName: bill.customerName,
        customerPhone: bill.customerPhone || '',
        status: bill.status || 'PAID',
        paymentMode: bill.paymentMode || 'Cash',
        items: (bill.items || []).map((i) => ({ name: i.name, qty: i.qty, unit: i.unit || 'Pcs', rate: i.rate, total: i.total })),
        subtotal,
        discount,
        grandTotal,
        paidAmount,
        balanceDue,
        shop: getShopPublicSummary(),
      });

      const url = getPortalShareUrl(token, shopProfile.publicPortalUrl || DEFAULT_PORTAL_URL);
      const msg = `*🧾 DIGITAL BILL — ${(shopProfile.name || 'JJ PLAST WORKS').toUpperCase()}*
Namaste *${bill.customerName}* ji,
Aapka Bill (${bill.id}) Total *${formatINR(grandTotal)}* ready hai.

Online Bill dekhne aur UPI Pay karne ke liye click karein:
${url}

Dhanyawad! 🙏`;
      await copyTextSafely(msg);
      recordAudit('bill', 'Shared Online Bill Link', `${bill.id} • ${bill.customerName}`, grandTotal);
      notify('Online Digital Bill Link + WhatsApp message copy ho gaya! WhatsApp me paste karein.', 'success');
    } catch (err) {
      notify(err?.message || 'Online Bill Link error (Settings me Updated Firestore Rules publish karein).', 'error');
    }
  };

  const handleShareLiveKhata = async (party, totals) => {
    if (!cloudUser) {
      notify('Live Khata Link banane ke liye pehle Settings me Cloud Sync Login karein.', 'error');
      return;
    }
    try {
      const token = buildStableShareToken(cloudUser.uid, 'khata', party.id);
      await publishPublicShare(cloudUser.uid, token, {
        type: 'khata',
        title: `Khata - ${party.name}`,
        partyName: party.name,
        partyPhone: party.whatsapp || party.phone || '',
        udhaar: Number(totals?.udhaar || 0),
        jama: Number(totals?.jama || 0),
        due: Number(totals?.due || 0),
        ledger: (party.ledger || []).slice(0, 30).map((r) => ({
          id: r.id || '',
          date: r.date || '',
          particular: r.particular || '',
          udhaar: Number(r.udhaar || 0),
          jama: Number(r.jama || 0),
        })),
        shop: getShopPublicSummary(),
      });

      const url = getPortalShareUrl(token, shopProfile.publicPortalUrl || DEFAULT_PORTAL_URL);
      const msg = `*📒 LIVE KHATA STATEMENT — ${(shopProfile.name || 'JJ PLAST WORKS').toUpperCase()}*
Namaste *${party.name}* ji,
Aapka live baki balance *${formatINR(totals?.due || 0)}* hai.

Apna poora live khata dekhne aur UPI payment ke liye link kholein:
${url}

Dhanyawad! 🙏`;
      await copyTextSafely(msg);
      recordAudit('payment', 'Shared Live Khata Link', `${party.name} (Due ${formatINR(totals?.due || 0)})`, totals?.due || 0);
      notify('Live Khata Link + WhatsApp message copy ho gaya! WhatsApp me paste karein.', 'success');
    } catch (err) {
      notify(err?.message || 'Live Khata Link error (Settings me Updated Firestore Rules publish karein).', 'error');
    }
  };

  const publishJobShareSilent = async (job) => {
    if (!cloudUser || !job?.id) return null;
    const token = buildStableShareToken(cloudUser.uid, 'job', job.id);
    const totalAmount = Number(job.totalAmount || 0);
    const advance = Number(job.advance || 0);
    const due = Math.max(0, totalAmount - advance);
    await publishPublicShare(cloudUser.uid, token, {
      type: 'job',
      title: `Job ${job.id}`,
      jobId: job.id,
      client: job.client,
      serviceType: job.serviceType || 'Printing Order',
      description: job.description || '',
      stage: job.stage || 'Design',
      deliveryDate: job.deliveryDate || '',
      totalAmount,
      advance,
      due,
      shop: getShopPublicSummary(),
    });
    return token;
  };

  const handleShareJobTrack = async (job) => {
    if (!cloudUser) {
      notify('Live Job Track Link banane ke liye pehle Settings me Cloud Sync Login karein.', 'error');
      return;
    }
    try {
      const token = await publishJobShareSilent(job);
      const url = getPortalShareUrl(token, shopProfile.publicPortalUrl || DEFAULT_PORTAL_URL);
      const msg = `*🖨️ LIVE ORDER TRACKING — ${(shopProfile.name || 'JJ PLAST WORKS').toUpperCase()}*
Namaste *${job.client}* ji,
Aapka order (${job.id} • ${job.serviceType || 'Printing'}) abhi *${job.stage}* stage par hai.

Live status check karne ke liye click karein:
${url}

Dhanyawad! 🙏`;
      await copyTextSafely(msg);
      recordAudit('job', 'Shared Job Track Link', `${job.id} • ${job.client} (${job.stage})`, job.totalAmount || 0);
      notify('Live Job Track Link + WhatsApp message copy ho gaya! Stage update par yeh link khud update hoga.', 'success');
    } catch (err) {
      notify(err?.message || 'Job Track Link error (Settings me Updated Firestore Rules publish karein).', 'error');
    }
  };

  const handleSaveInvoice = (draftBill, isEdit = false) => {
    let finalId = draftBill.id;
    if (!isEdit || !finalId) {
      const nextNum = Number(shopProfile.nextInvoiceNumber || 1);
      finalId = formatSerialId(shopProfile.invoicePrefix || 'JJ', nextNum, draftBill.date);
      setShopProfile((p) => ({ ...p, nextInvoiceNumber: nextNum + 1 }));
    }

    const bill = { ...draftBill, id: finalId, isQuotation: false, createdTime: draftBill.createdTime || nowTimeStr() };

    if (isEdit) {
      const oldBill = invoices.find((inv) => inv.id === finalId);
      setInvoices((prev) => prev.map((inv) => inv.id === finalId ? bill : inv));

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
            state: bill.customerState || c.state,
            ledger: newLedger,
          };
        }));
      }
      notify(`Bill ${finalId} update ho gaya!`, 'success');
      recordAudit('bill', `Bill Updated (${finalId})`, `${bill.customerName} • ${bill.paymentMode}`, bill.grandTotal);
    } else {
      setInvoices((prev) => [bill, ...prev]);

      const droppedLowNames = [];
      setItems((prev) => prev.map((item) => {
        const soldQty = (bill.items || [])
          .filter((bi) => (bi.id && bi.id === item.id) || bi.name.trim().toLowerCase() === item.name.trim().toLowerCase())
          .reduce((sum, bi) => sum + Number(bi.qty || 0), 0);
        if (soldQty <= 0) return item;
        const nextStock = Math.max(0, Number(item.stock || 0) - soldQty);
        if (item.minStock > 0 && nextStock <= item.minStock) droppedLowNames.push(item.name);
        return { ...item, stock: nextStock };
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
            state: bill.customerState || c.state,
            ledger: updatedLedger,
          };
        }));
      }
      notify(`Bill ${finalId} generate ho gaya!`, 'success');
      recordAudit('bill', `New Bill (${finalId})`, `${bill.customerName} • ${bill.paymentMode}`, bill.grandTotal);

      if (shopProfile.voiceEnabled !== false && shopProfile.voiceOnBillSave !== false) {
        const lowPart = droppedLowNames.length > 0 ? ` ध्यान दें, ${droppedLowNames[0]} का स्टॉक कम हो गया है।` : '';
        speakHindi(`बिल सेव हो गया है। कुल राशि ${Math.round(bill.grandTotal)} रुपये।${lowPart}`, { enabled: true, volume: shopProfile.voiceVolume ?? 1 });
      }
    }

    rememberPartyRates(bill);
    setEditingDoc(null);
    setActiveDesignerBill(bill);
  };

  const handleToggleInvoiceStatus = (id) => {
    const today = new Date().toISOString().slice(0, 10);
    setInvoices((prev) => prev.map((inv) => {
      if (inv.id !== id) return inv;
      const nextStatus = inv.status === 'PAID' ? 'PENDING' : 'PAID';
      return {
        ...inv,
        status: nextStatus,
        paidDate: nextStatus === 'PAID' ? today : null,
        paidAmount: nextStatus === 'PAID' ? inv.grandTotal : 0,
        balanceDue: nextStatus === 'PAID' ? 0 : inv.grandTotal,
      };
    }));
  };

  const handleDuplicateBill = (inv) => {
    setEditingDoc({
      ...inv,
      id: null,
      _isDuplicate: true,
      date: new Date().toISOString().slice(0, 10),
    });
    setActiveTab('pos');
    notify(`Bill ${inv.id} ke items naye bill me copy ho gaye!`, 'info');
  };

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
      message: `Quotation ${quote.id} (${quote.customerName}) ko naye serial Invoice / Bill me badal kar stock & khata update karein?`,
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
          paidDate: quote.customerId ? null : new Date().toISOString().slice(0, 10),
          status: quote.customerId ? 'PENDING' : 'PAID',
        };
        handleSaveInvoice(draftBill, false);
      },
    });
  };

  const handleSubmitSalesReturn = (ret) => {
    const nextCn = Number(shopProfile.nextCreditNoteNumber || 1);
    const cnId = formatSerialId('CN', nextCn, ret.date);
    setShopProfile((p) => ({ ...p, nextCreditNoteNumber: nextCn + 1 }));

    const record = { ...ret, id: cnId, createdTime: nowTimeStr() };
    setSalesReturns((prev) => [record, ...prev]);

    setItems((prev) => prev.map((item) => {
      const retQty = (ret.items || [])
        .filter((ri) => (ri.id && ri.id === item.id) || ri.name.trim().toLowerCase() === item.name.trim().toLowerCase())
        .reduce((s, ri) => s + Number(ri.returnQty || 0), 0);
      return retQty > 0 ? { ...item, stock: Number(item.stock || 0) + retQty } : item;
    }));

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

  const settlePartyPendingInvoices = (customerId, paymentDate, clearAll = false, paidAmountNow = 0) => {
    if (!customerId) return;
    setInvoices((prev) => {
      let remaining = Number(paidAmountNow || 0);
      const copy = [...prev];
      for (let i = copy.length - 1; i >= 0; i--) {
        const inv = copy[i];
        if (inv.customerId === customerId && inv.status !== 'PAID') {
          if (clearAll) {
            copy[i] = { ...inv, status: 'PAID', paidDate: paymentDate, paidAmount: inv.grandTotal, balanceDue: 0 };
          } else if (remaining > 0) {
            const due = Math.max(0, Number(inv.grandTotal || 0) - Number(inv.paidAmount || 0));
            if (remaining >= due) {
              remaining -= due;
              copy[i] = { ...inv, status: 'PAID', paidDate: paymentDate, paidAmount: inv.grandTotal, balanceDue: 0 };
            } else {
              copy[i] = { ...inv, status: 'PARTIAL', paidAmount: Number(inv.paidAmount || 0) + remaining, balanceDue: due - remaining };
              remaining = 0;
            }
          }
        }
      }
      return copy;
    });
  };

  const handleRecordSupplierPurchase = ({ date, supplierId, itemId, qty, unitCost, total, paid, mode }) => {
    const item = items.find((i) => i.id === itemId);
    const sup = suppliers.find((s) => s.id === supplierId);
    const itemLabel = item ? item.name : 'Stock Item';
    const supLabel = sup ? sup.name : 'Direct Market';

    setItems((prev) => prev.map((i) => i.id === itemId ? { ...i, stock: Number(i.stock || 0) + qty, purchase: unitCost } : i));

    if (sup) {
      const ledgerItems = [{ id: `PUR-${Date.now().toString().slice(-4)}`, date, createdTime: nowTimeStr(), particular: `${itemLabel} x${qty} @ ₹${unitCost}`, billed: total, paid, mode }];
      setSuppliers((prev) => prev.map((s) => s.id === sup.id ? { ...s, ledger: [...ledgerItems, ...(s.ledger || [])] } : s));
    }

    setExpenses((prev) => [{
      id: `PUR-${Date.now().toString().slice(-4)}`,
      date,
      createdTime: nowTimeStr(),
      title: sup ? `Stock-In (${supLabel}): ${itemLabel} x${qty}` : `Stock-In: ${itemLabel} x${qty} (${supLabel})`,
      category: 'Supplier Purchase',
      amount: total,
      mode: sup ? 'Udhaar' : mode,
    }, ...prev]);
    notify(`Stock +${qty} (${itemLabel}) badh gaya!`, 'success');
  };

  const handlePaySupplier = (supId, amt, mode, date, note) => {
    setSuppliers((prev) => prev.map((s) => s.id === supId ? {
      ...s,
      ledger: [{ id: `SPAY-${Date.now().toString().slice(-4)}`, date, createdTime: nowTimeStr(), particular: `${mode} Payment${note ? ` — ${note}` : ''}`, billed: 0, paid: amt, mode }, ...(s.ledger || [])],
    } : s));
    notify(`Supplier payment ₹${amt} save ho gaya!`, 'success'); sayAction(`सप्लायर को ${Math.round(Number(amt || 0))} रुपये भुगतान सेव हुआ`);
  };

  const handleDeleteInvoice = (id) => {
    runProtected('Delete Bill', () => {
      askConfirm({
        title: 'Delete Invoice?', message: `Kya aap sach me Bill ${id} delete karna chahte hain?`, confirmText: 'Delete Bill', danger: true,
        onConfirm: () => { const target = invoices.find((i) => i.id === id); setInvoices((p) => p.filter((i) => i.id !== id)); recordAudit('delete', `Bill Deleted (${id})`, target ? `${target.customerName} • ${target.date}` : 'Invoice deleted', target?.grandTotal || 0); notify(`Bill ${id} delete ho gaya.`, 'info'); },
      });
    });
  };
  const handleDeleteQuote = (id) => {
    askConfirm({
      title: 'Delete Quotation?', message: `Quotation ${id} delete karna hai?`, confirmText: 'Delete', danger: true,
      onConfirm: () => { setQuotations((p) => p.filter((q) => q.id !== id)); notify(`Quotation ${id} delete ho gaya.`, 'info'); },
    });
  };
  const handleDeleteItem = (id, name) => {
    runProtected('Delete Item', () => {
      askConfirm({
        title: 'Delete Inventory Item?', message: `"${name}" ko inventory se delete karna hai?`, confirmText: 'Delete', danger: true,
        onConfirm: () => { setItems((p) => p.filter((i) => i.id !== id)); notify(`${name} delete ho gaya.`, 'info'); },
      });
    });
  };
  const handleDeleteCustomer = (id, name) => {
    runProtected('Delete Party', () => {
      askConfirm({
        title: 'Delete Party?', message: `"${name}" aur unka poora khata delete karna hai?`, confirmText: 'Delete Party', danger: true,
        onConfirm: () => { setCustomers((p) => p.filter((c) => c.id !== id)); recordAudit('delete', 'Party Deleted', name, 0); notify(`${name} delete ho gaya.`, 'info'); },
      });
    });
  };
  const handleDeleteSupplier = (id, name) => {
    runProtected('Delete Supplier', () => {
      askConfirm({
        title: 'Delete Supplier?', message: `Supplier "${name}" ko delete karna hai?`, confirmText: 'Delete', danger: true,
        onConfirm: () => { setSuppliers((p) => p.filter((s) => s.id !== id)); notify(`Supplier ${name} delete ho gaya.`, 'info'); },
      });
    });
  };
  const handleDeleteJob = (id) => {
    runProtected('Delete Job Order', () => {
      askConfirm({
        title: 'Delete Job Order?', message: `Job Order ${id} delete karna hai?`, confirmText: 'Delete', danger: true,
        onConfirm: () => { setJobOrders((p) => p.filter((j) => j.id !== id)); recordAudit('delete', `Job Deleted (${id})`, 'Job order removed', 0); notify(`Job ${id} delete ho gaya.`, 'info'); },
      });
    });
  };
  const handleDeleteExpense = (id) => {
    runProtected('Delete Expense', () => {
      askConfirm({
        title: 'Delete Entry?', message: 'Is expense / purchase entry ko delete karna hai?', confirmText: 'Delete', danger: true,
        onConfirm: () => { const ex = expenses.find((e) => e.id === id); setExpenses((p) => p.filter((e) => e.id !== id)); recordAudit('delete', 'Expense Deleted', ex?.title || id, ex?.amount || 0); notify('Entry delete ho gayi.', 'info'); sayAction('खर्च एंट्री हटाई गई'); },
      });
    });
  };
  const handleDeleteLedgerRow = (cid, idx) => {
    runProtected('Delete Ledger Entry', () => {
      askConfirm({
        title: 'Delete Ledger Entry?', message: 'Is Khata entry ko delete karna hai?', confirmText: 'Delete', danger: true,
        onConfirm: () => { setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: c.ledger.filter((_, i) => i !== idx) } : c)); notify('Ledger entry delete ho gayi.', 'info'); sayAction('खाता एंट्री हटाई गई'); },
      });
    });
  };
  const handleEditSupplierLedgerRow = (sid, idx, upd) => {
    setSuppliers((p) => p.map((s) => s.id === sid ? { ...s, ledger: (s.ledger || []).map((r, i) => i === idx ? upd : r) } : s));
    notify('Supplier entry update ho gayi!', 'success');
  };
  const handleDeleteSupplierLedgerRow = (sid, idx) => {
    runProtected('Delete Supplier Entry', () => {
      askConfirm({
        title: 'Delete Supplier Entry?', message: 'Is Supplier payment/purchase entry ko delete karna hai?', confirmText: 'Delete', danger: true,
        onConfirm: () => { setSuppliers((p) => p.map((s) => s.id === sid ? { ...s, ledger: (s.ledger || []).filter((_, i) => i !== idx) } : s)); notify('Supplier entry delete ho gayi.', 'info'); },
      });
    });
  };
  const handleDeleteSalesReturn = (id) => {
    runProtected('Delete Sales Return', () => {
      askConfirm({
        title: 'Delete Sales Return Refund?', message: `Credit Note ${id} delete karna hai?`, confirmText: 'Delete', danger: true,
        onConfirm: () => { setSalesReturns((p) => p.filter((sr) => sr.id !== id)); notify(`Sales Return ${id} delete ho gaya.`, 'info'); },
      });
    });
  };
  const handleResetAllData = () => {
    runProtected('Reset All Data', () => {
      askConfirm({
        title: 'Reset All Data to Zero (₹0)?',
        message: 'Saare Items, Parties, Bills, Quotations, Suppliers, Job Orders aur Expenses clear ho jayenge. Shop Profile, Stamp & UPI QR safe rahega.',
        confirmText: 'Yes, Reset to ₹0', danger: true,
        onConfirm: () => {
          setItems([]); setCustomers([]); setInvoices([]); setQuotations([]); setSalesReturns([]);
          setSuppliers([]); setJobOrders([]); setExpenses([]); setDirectCashIns([]); setPartyRates({});
          setShopProfile((p) => ({ ...p, nextInvoiceNumber: 1, nextQuotationNumber: 1, nextCreditNoteNumber: 1 }));
          setActiveDesignerBill(null); setActiveJobSlip(null);
          notify('App poora clean (₹0) ho gaya hai!', 'success');
        },
      });
    });
  };

  const titles = {
    dashboard: 'Dashboard Overview',
    pos: 'POS Billing & Invoice',
    quotations: 'Quotations / Rate Estimates',
    excel: 'Party Excel / List & Auto Quantity Tally',
    daybook: 'Aaj Ka Hisaab (Day Book & Galla Closing)',
    jobs: 'Job Orders & Printing Checklist',
    inventory: 'Inventory, Stock & Rate List',
    udhar: 'Udhar / Baki Collection Dashboard',
    khata: 'Khata Book (Trust, Profit & Payment Speed)',
    suppliers: 'Stock-In Purchase & Supplier Khata',
    reports: 'Sales & Profit Reports',
    audit: 'Activity & Audit Log (Multi-Device Watch)',
    settings: 'Settings, Stamp, Voice & PIN Lock',
    about: 'About JJ Plast Works',
  };

  const lowStockCount = items.filter((i) => i.stock <= i.minStock && i.minStock > 0).length;
  const activeJobsCount = jobOrders.filter((j) => j.stage !== 'Delivered').length;
  const openQuotesCount = quotations.filter((q) => q.status !== 'CONVERTED').length;
  const pendingUdharCount = customers.filter((c) => {
    const u = (c.ledger || []).reduce((s, l) => s + Number(l.udhaar || 0), 0);
    const j = (c.ledger || []).reduce((s, l) => s + Number(l.jama || 0), 0);
    return u - j > 0;
  }).length;

  return (
    <div className="app-shell flex min-h-screen bg-[#FFFDF5] text-stone-900">
      <Sidebar
        shopProfile={shopProfile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockCount}
        activeJobsCount={activeJobsCount}
        openQuotesCount={openQuotesCount}
        pendingUdharCount={pendingUdharCount}
        appVersion={appInfo.version}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className={`flex-1 flex flex-col min-w-0 ${activeDesignerBill || activeJobSlip || rateListOpen ? 'no-print' : ''}`}>
        <header className="no-print safe-top min-h-16 px-3 sm:px-6 py-2 border-b border-amber-200 bg-[#FFFDF5]/95 backdrop-blur flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-amber-100 border border-amber-300 text-stone-900 shrink-0"
              aria-label="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black text-stone-900 truncate">{titles[activeTab]}</h2>
              <p className="hidden sm:block text-[11px] text-stone-500 font-medium truncate">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' })} • <span className="text-emerald-700 font-bold">Shop Open</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              title={cloudMessage || 'Cloud Sync Settings (PC + Android APK)'}
              className={`px-2.5 py-1.5 sm:py-2 rounded-xl border text-[10px] sm:text-[11px] font-extrabold flex items-center gap-1 ${
                cloudStatus === 'synced'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : cloudStatus === 'syncing'
                    ? 'bg-amber-100 border-amber-300 text-amber-900'
                    : cloudStatus === 'error'
                      ? 'bg-red-50 border-red-300 text-red-700'
                      : 'bg-white border-amber-200 text-stone-500'
              }`}
            >
              {cloudStatus === 'synced' ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {cloudStatus === 'synced' ? 'Live' : cloudStatus === 'syncing' ? 'Sync...' : cloudStatus === 'error' ? 'Error' : 'Cloud'}
              </span>
            </button>
            <button onClick={() => setSpotlightOpen(true)} className="hidden xl:flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-amber-200 text-xs text-stone-500 w-40 justify-between shadow-sm">
              <span className="flex items-center gap-1.5"><Search className="w-3.5 h-3.5 text-amber-600" /> Search...</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-[#FAF3DC] text-stone-700 font-mono">Ctrl+K</kbd>
            </button>
            {isElectronEnv && (
              <select
                value={shopProfile.displayZoom || 'auto'}
                onChange={(e) => {
                  const val = e.target.value;
                  setShopProfile((p) => ({ ...p, displayZoom: val }));
                  notify(`Display Scale set to ${val === 'auto' ? 'Auto FHD' : `${Math.round(Number(val) * 100)}%`}`, 'info');
                }}
                title="Screen Size / FHD Scaling (1920x1080 view on 1366x768 monitor)"
                className="hidden md:block px-2 py-2 rounded-xl bg-white border border-amber-200 text-[11px] font-extrabold text-stone-700 outline-none cursor-pointer"
              >
                <option value="auto">FHD Auto (75%)</option>
                <option value="0.71">FHD 1920 (71%)</option>
                <option value="0.72">FHD Wide (72%)</option>
                <option value="0.80">Compact (80%)</option>
                <option value="0.90">Medium (90%)</option>
                <option value="1">Normal (100%)</option>
              </select>
            )}
            <button
              onClick={() => {
                const next = shopProfile.voiceEnabled === false;
                setShopProfile((p) => ({ ...p, voiceEnabled: next }));
                notify(next ? 'Hindi Voice Reminders ON!' : 'Voice Reminders Muted.', 'info');
              }}
              title={shopProfile.voiceEnabled !== false ? 'Hindi Voice ON — Click to Mute' : 'Voice Muted — Click to Turn ON'}
              className={`p-2 rounded-xl border text-xs font-bold ${
                shopProfile.voiceEnabled !== false
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'bg-white border-amber-200 text-stone-400'
              }`}
            >
              {shopProfile.voiceEnabled !== false ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            {shopProfile.adminPin && (
              <button
                onClick={handleToggleAdminLock}
                title={adminLocked ? 'Admin Locked — Click to Unlock' : 'Admin Unlocked — Click to Lock Counter'}
                className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 ${
                  adminLocked
                    ? 'bg-amber-200 border-amber-400 text-amber-950'
                    : 'bg-emerald-100 border-emerald-300 text-emerald-900'
                }`}
              >
                {adminLocked ? <><Lock className="w-3.5 h-3.5" /> Locked</> : <><Unlock className="w-3.5 h-3.5" /> Admin</>}
              </button>
            )}
            <button onClick={() => setActiveTab('excel')} className="hidden sm:flex px-3 py-2 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-900 hover:bg-emerald-600 hover:text-white font-extrabold text-xs items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" /> Party List
            </button>
            <button onClick={() => { setEditingDoc(null); setActiveTab('pos'); }} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs flex items-center gap-1.5 shadow-sm border border-amber-500/40">
              <Plus className="w-4 h-4" /> <span className="hidden sm:inline">NEW BILL [F1]</span><span className="sm:hidden">Bill</span>
            </button>
          </div>
        </header>

        <AndroidUpdateBanner currentVersion={appInfo.version} isElectronEnv={isElectronEnv} />

        <div className="p-3 sm:p-6 pb-28 lg:pb-6 flex-1">
          {activeTab === 'dashboard' && (
            <Dashboard
              invoices={invoices}
              items={items}
              customers={customers}
              jobOrders={jobOrders}
              expenses={expenses}
              setActiveTab={setActiveTab}
              onToggleInvoiceStatus={handleToggleInvoiceStatus}
              onDeleteInvoice={(id) => { handleDeleteInvoice(id); sayAction(`बिल ${id} हटाने की पुष्टि मांगी गई`); }}
              onViewBill={setActiveDesignerBill}
              onEditBill={(inv) => { setEditingDoc(inv); setActiveTab('pos'); }}
              onDuplicateBill={handleDuplicateBill}
              onSalesReturn={(inv) => setReturnInvoice(inv)}
              adminLocked={adminLocked}
            />
          )}
          {activeTab === 'pos' && (
            <POSBilling
              shopProfile={shopProfile}
              items={items}
              customers={customers}
              invoices={invoices}
              partyRates={partyRates}
              editingDoc={editingDoc}
              onCancelEdit={() => setEditingDoc(null)}
              onSaveInvoice={handleSaveInvoice}
              onSaveQuotation={handleSaveQuotation}
              onNotify={notify}
              adminLocked={adminLocked}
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
              directCashIns={directCashIns}
              onViewBill={setActiveDesignerBill}
              onEditBill={(inv) => { setEditingDoc(inv); setActiveTab('pos'); }}
              onDeleteInvoice={handleDeleteInvoice}
              onSaveExpense={(exp, isEdit) => {
                const rec = isEdit ? exp : { ...exp, createdTime: exp.createdTime || nowTimeStr() };
                setExpenses((p) => isEdit ? p.map((e) => e.id === rec.id ? rec : e) : [rec, ...p]);
                notify(isEdit ? 'Expense update ho gaya!' : 'Expense save ho gaya!', 'success'); sayAction(isEdit ? `खर्च ${Math.round(Number(rec.amount || 0))} रुपये अपडेट हुआ` : `${rec.mode || ''} खर्च ${Math.round(Number(rec.amount || 0))} रुपये जुड़ा`);
              }}
              onDeleteExpense={handleDeleteExpense}
              onRecordJama={(cid, amt, mode, date, note, customTime) => {
                setCustomers((p) => p.map((c) => c.id === cid ? {
                  ...c,
                  ledger: [{ id: `PMT-${Date.now().toString().slice(-4)}`, date, createdTime: customTime || nowTimeStr(), particular: `${mode} Payment Received (Jama)${note ? ` — ${note}` : ''}`, udhaar: 0, jama: amt, cashReceived: amt, mode, status: 'Received' }, ...(c.ledger || [])],
                } : c));
                settlePartyPendingInvoices(cid, date, false, amt);
                notify(`Jama ₹${amt} (${mode}) save ho gaya!`, 'success'); sayAction(`${mode} जमा ${Math.round(Number(amt || 0))} रुपये प्राप्त हुए`);
              }}
              onEditLedgerRow={(cid, idx, upd) => {
                setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: (c.ledger || []).map((r, i) => i === idx ? upd : r) } : c));
                notify('Khata Jama entry update ho gayi!', 'success'); sayAction(`खाता जमा ${Math.round(Number(upd.jama || 0))} रुपये अपडेट हुआ`);
              }}
              onDeleteLedgerRow={handleDeleteLedgerRow}
              onAddDirectCashIn={(entry) => {
                setDirectCashIns((p) => [{ ...entry, createdTime: entry.createdTime || nowTimeStr() }, ...p]);
                notify(`Direct Jama ₹${entry.amount} (${entry.mode}) save ho gaya!`, 'success'); sayAction(`डायरेक्ट ${entry.mode || ''} जमा ${Math.round(Number(entry.amount || 0))} रुपये जुड़े`);
              }}
              onEditDirectCashIn={(upd) => {
                setDirectCashIns((p) => p.map((x) => x.id === upd.id ? upd : x));
                notify('Direct Jama update ho gaya!', 'success'); sayAction(`डायरेक्ट जमा ${Math.round(Number(upd.amount || 0))} रुपये अपडेट हुआ`);
              }}
              onDeleteDirectCashIn={(id) => {
                runProtected('Delete Direct Jama', () => {
                  askConfirm({
                    title: 'Delete Direct Jama?', message: 'Is Direct Jama entry ko delete karna hai?', confirmText: 'Delete', danger: true,
                    onConfirm: () => { setDirectCashIns((p) => p.filter((x) => x.id !== id)); notify('Direct Jama delete ho gaya.', 'info'); sayAction('डायरेक्ट जमा एंट्री हटाई गई'); },
                  });
                });
              }}
              onEditSupplierLedgerRow={handleEditSupplierLedgerRow}
              onDeleteSupplierLedgerRow={handleDeleteSupplierLedgerRow}
              onDeleteSalesReturn={handleDeleteSalesReturn}
              onGoToTab={setActiveTab}
            />
          )}
          {activeTab === 'jobs' && (
            <JobOrders
              jobOrders={jobOrders}
              onSaveJob={(job, isEdit) => {
                setJobOrders((p) => isEdit ? p.map((j) => j.id === job.id ? job : j) : [job, ...p]);
                recordAudit('job', isEdit ? `Job Updated (${job.id})` : `New Job (${job.id})`, `${job.client} • ${job.serviceType} (${job.stage})`, job.totalAmount || 0);
                notify(isEdit ? 'Job Order updated!' : 'New Job Order saved!', 'success');
                sayAction(isEdit ? `जॉब ऑर्डर ${job.client || ''} अपडेट हुआ` : `नया जॉब ऑर्डर ${job.client || ''} के लिए सेव हुआ`);
              }}
              onDeleteJob={handleDeleteJob}
              onAdvanceStage={(id, st) => {
                const target = jobOrders.find((j) => j.id === id);
                const updated = target ? { ...target, stage: st } : null;
                setJobOrders((p) => p.map((j) => j.id === id ? { ...j, stage: st } : j));
                recordAudit('job', `Job Stage -> ${st}`, `${target?.client || id} (${id})`, target?.totalAmount || 0);
                if (updated && cloudUser) publishJobShareSilent(updated).catch(() => {});
                notify(`Stage updated to ${st}!`, 'success');
              }}
              onViewSlip={setActiveJobSlip}
              onShareJobTrack={handleShareJobTrack}
            />
          )}
          {activeTab === 'inventory' && (
            <Inventory
              items={items}
              onSaveItem={(item, isEdit) => { setItems((p) => isEdit ? p.map((i) => i.id === item.id ? item : i) : [item, ...p]); notify(isEdit ? 'Item updated!' : 'New item added!', 'success'); sayAction(isEdit ? `आइटम ${item.name || ''} अपडेट हुआ` : `नया आइटम ${item.name || ''} स्टॉक में जुड़ा`); }}
              onDeleteItem={handleDeleteItem}
              onRestockItem={(id, qty) => { setItems((p) => p.map((i) => i.id === id ? { ...i, stock: Number(i.stock || 0) + qty } : i)); notify(`Stock +${qty} updated!`, 'success'); sayAction(`स्टॉक में ${qty} नग जोड़े गए`); }}
              onOpenRateList={() => setRateListOpen(true)}
              onNotify={notify}
              adminLocked={adminLocked}
            />
          )}
          {activeTab === 'udhar' && (
            <UdharDashboard
              shopProfile={shopProfile}
              customers={customers}
              invoices={invoices}
              items={items}
              onRecordJama={(cid, amt, mode, date, note) => {
                setCustomers((p) => p.map((c) => c.id === cid ? {
                  ...c,
                  ledger: [{ id: `PMT-${Date.now().toString().slice(-4)}`, date, createdTime: nowTimeStr(), particular: `${mode} Payment Received (Jama)${note ? ` — ${note}` : ''}`, udhaar: 0, jama: amt, cashReceived: amt, mode, status: 'Received' }, ...(c.ledger || [])],
                } : c));
                settlePartyPendingInvoices(cid, date, false, amt);
                const pName = customers.find((c) => c.id === cid)?.name || cid;
                recordAudit('payment', `Jama Received (${mode})`, `${pName}${note ? ` — ${note}` : ''}`, amt);
                notify(`Jama ₹${amt} (${mode}) save ho gaya!`, 'success');
                sayAction(`${Math.round(Number(amt || 0))} रुपये जमा हुए`);
              }}
              onOpenKhataParty={(cid) => { setKhataFocusId(cid); setActiveTab('khata'); }}
              onOpenWaCopy={openWaCopyWithData}
              onNotify={notify}
            />
          )}
          {activeTab === 'khata' && (
            <KhataBook
              shopProfile={shopProfile}
              customers={customers}
              invoices={invoices}
              items={items}
              initialSelectedId={khataFocusId}
              onOpenWaCopy={openWaCopyWithData}
              onShareLiveKhata={handleShareLiveKhata}
              onSaveCustomer={(cust, isEdit) => { setCustomers((p) => isEdit ? p.map((c) => c.id === cust.id ? cust : c) : [cust, ...p]); notify(isEdit ? 'Party updated!' : 'New party added!', 'success'); }}
              onDeleteCustomer={handleDeleteCustomer}
              onRecordJama={(cid, amt, mode, date, note) => {
                setCustomers((p) => p.map((c) => c.id === cid ? {
                  ...c,
                  ledger: [{ id: `PMT-${Date.now().toString().slice(-4)}`, date, createdTime: nowTimeStr(), particular: `${mode} Payment Received (Jama)${note ? ` — ${note}` : ''}`, udhaar: 0, jama: amt, cashReceived: amt, mode, status: 'Received' }, ...(c.ledger || [])],
                } : c));
                settlePartyPendingInvoices(cid, date, false, amt);
                const pName = customers.find((c) => c.id === cid)?.name || cid;
                recordAudit('payment', `Jama Received (${mode})`, `${pName}${note ? ` — ${note}` : ''}`, amt);
                notify(`Jama ₹${amt} (${mode}) save ho gaya!`, 'success');
                sayAction(`${Math.round(Number(amt || 0))} रुपये जमा हुए`);
              }}
              onClearHisaab={(cid, rec, disc, mode, date) => {
                setCustomers((p) => p.map((c) => c.id === cid ? {
                  ...c,
                  ledger: [{ id: `CLR-${Date.now().toString().slice(-4)}`, date, createdTime: nowTimeStr(), particular: `Hisaab Clear (${mode} ₹${rec} + Chhoot ₹${disc})`, udhaar: 0, jama: rec + disc, cashReceived: rec, mode, status: 'Cleared' }, ...(c.ledger || [])],
                } : c));
                settlePartyPendingInvoices(cid, date, true, rec + disc);
                const clrName = customers.find((c) => c.id === cid)?.name || cid; recordAudit('payment', 'Hisaab Cleared (₹0)', `${clrName} (${mode} ₹${rec} + Chhoot ₹${disc})`, rec); notify('Party ka Hisaab ₹0 clear ho gaya!', 'success'); sayAction(`पार्टी का हिसाब ${Math.round(Number(rec || 0))} रुपये में क्लियर हुआ`);
              }}
              onEditLedgerRow={(cid, idx, upd) => { setCustomers((p) => p.map((c) => c.id === cid ? { ...c, ledger: c.ledger.map((r, i) => i === idx ? upd : r) } : c)); notify('Ledger entry updated!', 'success'); }}
              onDeleteLedgerRow={handleDeleteLedgerRow}
              onNotify={notify}
              adminLocked={adminLocked}
            />
          )}
          {activeTab === 'suppliers' && (
            <SuppliersExpenses
              expenses={expenses}
              suppliers={suppliers}
              items={items}
              onSaveExpense={(exp, isEdit) => { const item = isEdit ? exp : { ...exp, createdTime: exp.createdTime || nowTimeStr() }; setExpenses((p) => isEdit ? p.map((e) => e.id === item.id ? item : e) : [item, ...p]); notify(isEdit ? 'Expense updated!' : 'Expense saved!', 'success'); }}
              onDeleteExpense={handleDeleteExpense}
              onRecordSupplierPurchase={handleRecordSupplierPurchase}
              onSaveSupplier={(sup, isEdit) => { setSuppliers((p) => isEdit ? p.map((s) => s.id === sup.id ? sup : s) : [sup, ...p]); notify(isEdit ? 'Supplier updated!' : 'New supplier added!', 'success'); }}
              onDeleteSupplier={handleDeleteSupplier}
              onPaySupplier={handlePaySupplier}
            />
          )}
          {activeTab === 'reports' && (
            <SalesReports
              invoices={invoices}
              expenses={expenses}
              salesReturns={salesReturns}
              onNotify={notify}
              adminLocked={adminLocked}
            />
          )}
          {activeTab === 'audit' && (
            <AuditLog
              logs={auditLogs}
              cloudStatus={cloudStatus}
              adminLocked={adminLocked}
              onClearLocalLogs={() => {
                runProtected('Clear Activity Log', () => {
                  askConfirm({
                    title: 'Clear Local Activity Log?',
                    message: 'Kya aap local activity log clear karna chahte hain?',
                    confirmText: 'Clear',
                    danger: true,
                    onConfirm: () => { setAuditLogs([]); notify('Activity log clear ho gaya.', 'info'); },
                  });
                });
              }}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsBackup
              shopProfile={shopProfile}
              onUpdateProfile={setShopProfile}
              fullState={{ shopProfile, items, customers, invoices, quotations, salesReturns, suppliers, jobOrders, expenses, directCashIns, partyRates, cleanResetV35Done: true }}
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
                if (d.directCashIns) setDirectCashIns(d.directCashIns);
                if (d.partyRates) setPartyRates(d.partyRates);
              }}
              appInfo={appInfo}
              updateStatus={updateStatus}
              onNotify={notify}
              adminLocked={adminLocked}
              onToggleAdminLock={handleToggleAdminLock}
              onLockAppNow={() => setAppScreenLocked(true)}
              cloudProps={cloudProps}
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
        onShareOnlineBill={handleShareOnlineBill}
        onNotify={notify}
      />
      <JobSlipModal job={activeJobSlip} shopProfile={shopProfile} onClose={() => setActiveJobSlip(null)} onNotify={notify} />
      <SalesReturnModal invoice={returnInvoice} onSubmitReturn={handleSubmitSalesReturn} onClose={() => setReturnInvoice(null)} />
      <RateListModal open={rateListOpen} items={items} shopProfile={shopProfile} onClose={() => setRateListOpen(false)} onNotify={notify} />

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
        <div className="no-print fixed inset-0 bg-stone-950/55 z-50 flex items-start justify-center pt-24 p-4">
          <div className="bg-white border-2 border-amber-400 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center px-4 py-3 border-b border-amber-200 gap-2 bg-[#FFFDF5]">
              <Search className="w-4 h-4 text-amber-600" />
              <input autoFocus value={spotlightQuery} onChange={(e) => setSpotlightQuery(e.target.value)} placeholder="Search item, party, quotation, or bill ID..." className="flex-1 bg-transparent text-sm text-stone-900 outline-none" />
              <button onClick={() => setSpotlightOpen(false)}><X className="w-4 h-4 text-stone-500" /></button>
            </div>
            <div className="max-h-72 overflow-y-auto p-3 space-y-1.5 text-xs">
              {items.filter((i) => i.name.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 4).map((i) => (
                <button key={i.id} onClick={() => { setActiveTab('inventory'); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-amber-50 flex justify-between">
                  <span className="font-bold text-stone-900">{i.name}</span><span className="text-amber-700 font-bold">Stock: {i.stock}</span>
                </button>
              ))}
              {customers.filter((c) => c.name.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 4).map((c) => (
                <button key={c.id} onClick={() => { setActiveTab('khata'); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-amber-50 flex justify-between">
                  <span className="font-bold text-stone-900">{c.name}</span><span className="text-emerald-700 font-bold">Party Khata</span>
                </button>
              ))}
              {invoices.filter((inv) => inv.id.toLowerCase().includes(spotlightQuery.toLowerCase()) || inv.customerName.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 4).map((inv) => (
                <button key={inv.id} onClick={() => { setActiveDesignerBill(inv); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-amber-50 flex justify-between">
                  <span className="font-mono text-amber-800 font-bold">{inv.id} — {inv.customerName}</span><span className="text-stone-600">Open Bill</span>
                </button>
              ))}
              {quotations.filter((q) => q.id.toLowerCase().includes(spotlightQuery.toLowerCase()) || q.customerName.toLowerCase().includes(spotlightQuery.toLowerCase())).slice(0, 3).map((q) => (
                <button key={q.id} onClick={() => { setActiveDesignerBill(q); setSpotlightOpen(false); }} className="w-full text-left p-2.5 rounded-xl hover:bg-amber-50 flex justify-between">
                  <span className="font-mono text-sky-700 font-bold">{q.id} — {q.customerName}</span><span className="text-stone-600">Quotation</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    
      {/* Mobile Fixed Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenMenu={() => setMobileMenuOpen(true)}
        pendingUdharCount={pendingUdharCount}
      />

      {/* Quick WhatsApp Reminder Copy Button & Modal */}
      <button
        type="button"
        onClick={() => openWaCopyWithData(null)}
        title="WhatsApp Reminder Message Copy (Khata Connected)"
        className="no-print fixed right-3 bottom-[68px] lg:bottom-5 lg:right-5 z-40 px-3 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-[11px] shadow-lg border-2 border-amber-600 flex items-center gap-1"
      >
        <span>📋</span>
        <span>WA Msg</span>
      </button>
      <AppLockScreen
        open={appScreenLocked && Boolean(shopProfile.adminPin)}
        expectedPin={shopProfile.adminPin}
        shopName={shopProfile.name}
        onUnlock={() => setAppScreenLocked(false)}
      />
      <QuickWhatsAppCopyModal
        open={showWaCopyModal}
        onClose={() => { setShowWaCopyModal(false); setWaModalInitialData(null); }}
        customers={customers}
        items={items}
        partyRates={partyRates}
        shopProfile={shopProfile}
        initialData={waModalInitialData}
        onNotify={notify}
      />
</div>
  );
}