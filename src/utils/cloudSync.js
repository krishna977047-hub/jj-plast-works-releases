import { initializeApp, getApps, deleteApp } from 'firebase/app';
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, onAuthStateChanged,
} from 'firebase/auth';
import {
  initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, onSnapshot, setDoc, deleteDoc, writeBatch, getDocs, getDoc,
} from 'firebase/firestore';

import { DEFAULT_FIREBASE_CONFIG, DEFAULT_SYNC_EMAIL } from '../config/firebaseDefaultConfig';

export const CLOUD_CONFIG_KEY = 'jj_plast_firebase_config_v1';
export { DEFAULT_SYNC_EMAIL };

export const SYNC_COLLECTIONS = [
  'items',
  'customers',
  'invoices',
  'quotations',
  'salesReturns',
  'suppliers',
  'jobOrders',
  'expenses',
  'directCashIns',
];

const BRANDING_KEYS = ['upiQrImage', 'stampImage', 'billLogoImage'];
const LOCAL_ONLY_PROFILE_KEYS = ['displayZoom']; // Per-device zoom setting shouldn't force PC zoom on phone/PC2

const APP_NAME = 'jj-plast-cloud';

let activeApp = null;
let activeAuth = null;
let activeDb = null;

// Sanitize doc IDs so invoice numbers like "JJ/2026-27/001" never break Firestore paths
export function toDocId(rawId) {
  const s = String(rawId || '').trim();
  if (!s) return `DOC_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return s.replaceAll('/', '__').replaceAll('\\', '__').replaceAll('#', '_');
}

export function isValidFirebaseConfig(cfg) {
  return Boolean(cfg && cfg.apiKey && cfg.projectId && cfg.authDomain);
}

// Smart parser: accepts pure JSON OR raw JS snippet copied from Firebase Console
export function parseFirebaseConfigInput(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;

  // Attempt 1: direct JSON
  try {
    const parsed = JSON.parse(text);
    if (isValidFirebaseConfig(parsed)) return cleanConfig(parsed);
  } catch {}

  // Attempt 2: extract {...} object literal from JS snippet (e.g. const firebaseConfig = { ... };)
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;

  let body = text.slice(start, end + 1);
  // Remove single-line and multi-line comments
  body = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  // Quote unquoted keys safely
  body = body.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":');
  // Convert single-quoted string values to double-quoted
  body = body.replace(/:\s*'([^']*)'/g, ': "$1"');
  // Strip trailing commas
  body = body.replace(/,\s*([}\]])/g, '$1');

  try {
    const parsed = JSON.parse(body);
    if (isValidFirebaseConfig(parsed)) return cleanConfig(parsed);
  } catch {}
  return null;
}

function cleanConfig(cfg) {
  const out = {};
  const allowed = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'];
  allowed.forEach((k) => {
    if (cfg[k]) out[k] = String(cfg[k]).trim();
  });
  return out;
}

export function hasBuiltInFirebaseConfig() {
  return isValidFirebaseConfig(DEFAULT_FIREBASE_CONFIG);
}

export function loadSavedCloudConfig() {
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidFirebaseConfig(parsed)) return parsed;
    }
  } catch {}
  if (isValidFirebaseConfig(DEFAULT_FIREBASE_CONFIG)) {
    const cleaned = cleanConfig(DEFAULT_FIREBASE_CONFIG);
    try { localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cleaned)); } catch {}
    return cleaned;
  }
  return null;
}

export function saveCloudConfigLocal(cfg) {
  if (!cfg) {
    localStorage.removeItem(CLOUD_CONFIG_KEY);
    return;
  }
  localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cleanConfig(cfg)));
}

export async function initFirebaseClient(cfg) {
  if (!isValidFirebaseConfig(cfg)) {
    throw new Error('Firebase config invalid hai (apiKey, authDomain, projectId zaroori hain).');
  }
  const existing = getApps().find((a) => a.name === APP_NAME);
  if (existing && activeApp && activeDb && activeAuth) {
    return { app: activeApp, auth: activeAuth, db: activeDb };
  }
  if (existing) {
    await deleteApp(existing).catch(() => {});
  }
  activeApp = initializeApp(cleanConfig(cfg), APP_NAME);
  activeAuth = getAuth(activeApp);
  try {
    activeDb = initializeFirestore(activeApp, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    activeDb = getFirestore(activeApp);
  }
  return { app: activeApp, auth: activeAuth, db: activeDb };
}

export async function resetFirebaseClient() {
  const existing = getApps().find((a) => a.name === APP_NAME);
  if (existing) {
    await deleteApp(existing).catch(() => {});
  }
  activeApp = null;
  activeAuth = null;
  activeDb = null;
}

export function watchCloudAuth(callback) {
  if (!activeAuth) return () => {};
  return onAuthStateChanged(activeAuth, callback);
}

export async function cloudSignIn(email, password) {
  if (!activeAuth) throw new Error('Pehle Firebase config save karein.');
  const cred = await signInWithEmailAndPassword(activeAuth, String(email).trim(), String(password));
  return cred.user;
}

export async function cloudSignUp(email, password) {
  if (!activeAuth) throw new Error('Pehle Firebase config save karein.');
  const cred = await createUserWithEmailAndPassword(activeAuth, String(email).trim(), String(password));
  return cred.user;
}

export async function cloudSignOut() {
  if (!activeAuth) return;
  await signOut(activeAuth);
}

export function splitProfileForCloud(shopProfile = {}) {
  const profile = {};
  const branding = {};
  Object.keys(shopProfile).forEach((k) => {
    if (LOCAL_ONLY_PROFILE_KEYS.includes(k)) return;
    if (BRANDING_KEYS.includes(k)) branding[k] = shopProfile[k] || '';
    else profile[k] = shopProfile[k];
  });
  return { profile, branding };
}

// Recursively remove undefined values so Firestore setDoc never rejects
export function stripUndefined(val) {
  if (Array.isArray(val)) return val.map(stripUndefined);
  if (val && typeof val === 'object') {
    const out = {};
    Object.keys(val).forEach((k) => {
      if (val[k] !== undefined) out[k] = stripUndefined(val[k]);
    });
    return out;
  }
  return val;
}

export function makeRecordMap(arr = []) {
  const map = new Map();
  (arr || []).forEach((item) => {
    if (!item || !item.id) return;
    const key = toDocId(item.id);
    map.set(key, JSON.stringify(stripUndefined(item)));
  });
  return map;
}

// Subscribe to all shop collections + meta docs in real time
export function subscribeToShop(uid, { onCollection, onMeta, onInitialReady, onError }) {
  if (!activeDb || !uid) return () => {};
  const unsubs = [];
  const pendingKeys = new Set([...SYNC_COLLECTIONS, 'meta_profile', 'meta_branding', 'meta_partyRates']);
  let initialFired = false;

  const markDone = (key) => {
    pendingKeys.delete(key);
    if (!initialFired && pendingKeys.size === 0) {
      initialFired = true;
      onInitialReady?.();
    }
  };

  SYNC_COLLECTIONS.forEach((colName) => {
    const colRef = collection(activeDb, 'shops', uid, colName);
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const list = [];
        snap.forEach((d) => {
          const data = d.data();
          if (data && data.id) list.push(data);
        });
        // Sort newest-first where date/id exist for clean display consistency
        list.sort((a, b) => {
          const da = String(a.date || '');
          const db = String(b.date || '');
          if (da !== db) return db.localeCompare(da);
          return String(b.id || '').localeCompare(String(a.id || ''));
        });
        onCollection?.(colName, list, snap.metadata?.hasPendingWrites);
        markDone(colName);
      },
      (err) => {
        onError?.(err);
        markDone(colName);
      }
    );
    unsubs.push(unsub);
  });

  ['profile', 'branding', 'partyRates'].forEach((metaKey) => {
    const docRef = doc(activeDb, 'shops', uid, 'meta', metaKey);
    const unsub = onSnapshot(
      docRef,
      (snap) => {
        onMeta?.(metaKey, snap.exists() ? snap.data() : null, snap.metadata?.hasPendingWrites);
        markDone(`meta_${metaKey}`);
      },
      (err) => {
        onError?.(err);
        markDone(`meta_${metaKey}`);
      }
    );
    unsubs.push(unsub);
  });

  return () => unsubs.forEach((fn) => fn());
}

export async function pushDoc(uid, colName, item) {
  if (!activeDb || !uid || !item?.id) return;
  const ref = doc(activeDb, 'shops', uid, colName, toDocId(item.id));
  await setDoc(ref, stripUndefined({ ...item, _updatedAt: Date.now() }));
}

export async function removeDoc(uid, colName, rawId) {
  if (!activeDb || !uid || !rawId) return;
  const ref = doc(activeDb, 'shops', uid, colName, toDocId(rawId));
  await deleteDoc(ref);
}

export async function pushMeta(uid, metaKey, dataObj) {
  if (!activeDb || !uid || !dataObj) return;
  const ref = doc(activeDb, 'shops', uid, 'meta', metaKey);
  await setDoc(ref, stripUndefined({ ...dataObj, _updatedAt: Date.now() }));
}

// One-click full upload (used when connecting PC #1 for the first time)
export async function uploadFullStateToCloud(uid, stateObj) {
  if (!activeDb || !uid) throw new Error('Cloud connected nahi hai.');
  const ops = [];
  SYNC_COLLECTIONS.forEach((colName) => {
    const arr = Array.isArray(stateObj[colName]) ? stateObj[colName] : [];
    arr.forEach((item) => {
      if (!item?.id) return;
      ops.push({
        ref: doc(activeDb, 'shops', uid, colName, toDocId(item.id)),
        data: stripUndefined({ ...item, _updatedAt: Date.now() }),
      });
    });
  });

  const { profile, branding } = splitProfileForCloud(stateObj.shopProfile || {});
  ops.push({
    ref: doc(activeDb, 'shops', uid, 'meta', 'profile'),
    data: stripUndefined({ ...profile, _updatedAt: Date.now() }),
  });
  // Only upload branding if it fits comfortably under Firestore 1 MiB limit
  const brandingJson = JSON.stringify(branding);
  if (brandingJson.length < 900000) {
    ops.push({
      ref: doc(activeDb, 'shops', uid, 'meta', 'branding'),
      data: stripUndefined({ ...branding, _updatedAt: Date.now() }),
    });
  }
  ops.push({
    ref: doc(activeDb, 'shops', uid, 'meta', 'partyRates'),
    data: stripUndefined({ rates: stateObj.partyRates || {}, _updatedAt: Date.now() }),
  });

  // Firestore batch limit is 500 writes — commit safely in chunks of 400
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(activeDb);
    ops.slice(i, i + 400).forEach((op) => batch.set(op.ref, op.data));
    await batch.commit();
  }
  return { ok: true, count: ops.length };
}

// One-click manual pull from Cloud
export async function pullFullStateFromCloud(uid) {
  if (!activeDb || !uid) throw new Error('Cloud connected nahi hai.');
  const result = {};
  for (const colName of SYNC_COLLECTIONS) {
    const snap = await getDocs(collection(activeDb, 'shops', uid, colName));
    const list = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data && data.id) list.push(data);
    });
    list.sort((a, b) => {
      const da = String(a.date || '');
      const db = String(b.date || '');
      if (da !== db) return db.localeCompare(da);
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
    result[colName] = list;
  }
  const profSnap = await getDoc(doc(activeDb, 'shops', uid, 'meta', 'profile'));
  const brandSnap = await getDoc(doc(activeDb, 'shops', uid, 'meta', 'branding'));
  const ratesSnap = await getDoc(doc(activeDb, 'shops', uid, 'meta', 'partyRates'));
  result.profile = profSnap.exists() ? profSnap.data() : null;
  result.branding = brandSnap.exists() ? brandSnap.data() : null;
  result.partyRates = ratesSnap.exists() ? (ratesSnap.data()?.rates || {}) : null;
  return result;
}

// Compress uploaded QR / Stamp / Logo PNG so Firestore meta/branding stays fast & under 1 MiB
export function compressImageFile(file, maxDim = 520, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Image read failed'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => resolve(ev.target.result);
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const isPng = file.type === 'image/png' || file.name?.toLowerCase().endsWith('.png');
        const out = isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
        // Fallback to JPEG if PNG base64 is still bulky (> 250KB)
        if (out.length > 260000 && isPng) {
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          resolve(out);
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function detectDeviceLabel() {
  if (typeof window === 'undefined') return 'Web';
  if (window.jjPlastAPI?.isElectron) return 'Windows PC';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'Android APK';
  return 'Web Browser';
}

export const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /shops/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /publicShares/{shareId} {
      allow get: if true;
      allow list: if false;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && resource.data.ownerUid == request.auth.uid;
    }
  }
}`;


export const DEFAULT_PORTAL_URL = 'https://krishna977047-hub.github.io/jj-plast-works-releases/';

export function getPortalShareUrl(token, customBaseUrl = '') {
  const base = String(customBaseUrl || DEFAULT_PORTAL_URL).trim().replace(/\/+$/, '');
  return `${base}/?share=${encodeURIComponent(token)}`;
}

export function buildStableShareToken(uid, kind, rawId) {
  const uidPart = String(uid || 'shop').slice(0, 6).replace(/[^a-zA-Z0-9]/g, '');
  const cleanId = String(rawId || 'item').replace(/[^a-zA-Z0-9]/g, '').slice(-14);
  return `${kind}_${uidPart}_${cleanId}`.toLowerCase();
}

// ------------------------------------------------------------------------------
// ADDON 1 (FREE): LIVE AUDIT LOG & MULTI-DEVICE ACTIVITY FEED
// ------------------------------------------------------------------------------
export async function pushAuditLog(uid, entry) {
  if (!activeDb || !uid || !entry?.id) return;
  try {
    const ref = doc(activeDb, 'shops', uid, 'auditLogs', toDocId(entry.id));
    await setDoc(ref, stripUndefined({ ...entry, _updatedAt: Date.now() }));
  } catch (err) {
    console.warn('Audit log write skipped:', err?.message || err);
  }
}

export function subscribeAuditLogs(uid, onUpdate, onError) {
  if (!activeDb || !uid) return () => {};
  const colRef = collection(activeDb, 'shops', uid, 'auditLogs');
  return onSnapshot(
    colRef,
    (snap) => {
      const list = [];
      snap.forEach((d) => {
        const data = d.data();
        if (data && data.id) list.push(data);
      });
      list.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
      onUpdate?.(list.slice(0, 150));
    },
    (err) => onError?.(err)
  );
}

// ------------------------------------------------------------------------------
// ADDON 2 (FREE): AUTO DAILY CLOUD BACKUP SNAPSHOTS (LAST 7 DAYS IN FIRESTORE)
// ------------------------------------------------------------------------------
export async function saveCloudBackupSnapshot(uid, stateObj, { dateKey, device } = {}) {
  if (!activeDb || !uid) throw new Error('Cloud connected nahi hai.');
  const todayKey = dateKey || new Date().toISOString().slice(0, 10);
  const { profile } = splitProfileForCloud(stateObj.shopProfile || {});
  const cleanPayload = stripUndefined({
    shopProfile: profile,
    items: stateObj.items || [],
    customers: stateObj.customers || [],
    invoices: stateObj.invoices || [],
    quotations: stateObj.quotations || [],
    salesReturns: stateObj.salesReturns || [],
    suppliers: stateObj.suppliers || [],
    jobOrders: stateObj.jobOrders || [],
    expenses: stateObj.expenses || [],
    directCashIns: stateObj.directCashIns || [],
    partyRates: stateObj.partyRates || {},
  });

  const payloadJson = JSON.stringify(cleanPayload);
  // Firestore single document limit is 1 MiB (~1,048,576 bytes). Keep safely under 900 KB.
  if (payloadJson.length > 900000) {
    throw new Error('Data size 900KB se zyada hai — local Manual Backup use karein.');
  }

  const ref = doc(activeDb, 'shops', uid, 'cloudBackups', todayKey);
  await setDoc(ref, {
    id: todayKey,
    date: todayKey,
    savedAt: Date.now(),
    savedTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
    device: device || detectDeviceLabel(),
    counts: {
      bills: (stateObj.invoices || []).length,
      parties: (stateObj.customers || []).length,
      items: (stateObj.items || []).length,
      jobs: (stateObj.jobOrders || []).length,
    },
    sizeKb: Math.round(payloadJson.length / 1024),
    payloadJson,
  });

  // Prune older snapshots so only latest 7 daily cloud backups stay (keeps free storage tiny)
  try {
    const snap = await getDocs(collection(activeDb, 'shops', uid, 'cloudBackups'));
    const ids = [];
    snap.forEach((d) => ids.push(d.id));
    ids.sort((a, b) => b.localeCompare(a));
    for (const oldId of ids.slice(7)) {
      await deleteDoc(doc(activeDb, 'shops', uid, 'cloudBackups', oldId)).catch(() => {});
    }
  } catch {}

  return { ok: true, id: todayKey, sizeKb: Math.round(payloadJson.length / 1024) };
}

export async function listCloudBackups(uid) {
  if (!activeDb || !uid) return [];
  const snap = await getDocs(collection(activeDb, 'shops', uid, 'cloudBackups'));
  const list = [];
  snap.forEach((d) => {
    const data = d.data() || {};
    list.push({
      id: d.id,
      date: data.date || d.id,
      savedAt: data.savedAt || 0,
      savedTime: data.savedTime || '',
      device: data.device || 'Unknown',
      counts: data.counts || {},
      sizeKb: data.sizeKb || 0,
    });
  });
  list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return list;
}

export async function fetchCloudBackupSnapshot(uid, backupId) {
  if (!activeDb || !uid || !backupId) throw new Error('Backup ID missing.');
  const snap = await getDoc(doc(activeDb, 'shops', uid, 'cloudBackups', backupId));
  if (!snap.exists()) throw new Error('Cloud backup snapshot nahi mila.');
  const data = snap.data();
  if (!data?.payloadJson) throw new Error('Backup data empty hai.');
  return JSON.parse(data.payloadJson);
}

// ------------------------------------------------------------------------------
// ADDON 3 (FREE): PUBLIC READ-ONLY SHARE LINKS (BILL / KHATA / JOB TRACKER)
// ------------------------------------------------------------------------------
export async function publishPublicShare(uid, shareToken, sharePayload) {
  if (!activeDb || !uid) {
    throw new Error('Online Share Link banane ke liye pehle Settings me Cloud Sync Login karein.');
  }
  const ref = doc(activeDb, 'publicShares', toDocId(shareToken));
  await setDoc(
    ref,
    stripUndefined({
      ...sharePayload,
      ownerUid: uid,
      token: shareToken,
      updatedAt: Date.now(),
      updatedLabel: new Date().toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true,
      }),
    })
  );
  return shareToken;
}

export async function fetchPublicShare(shareToken) {
  const cfg = loadSavedCloudConfig();
  if (!cfg) {
    throw new Error('Firebase config is portal me configured nahi hai.');
  }
  const { db } = await initFirebaseClient(cfg);
  const snap = await getDoc(doc(db, 'publicShares', toDocId(shareToken)));
  if (!snap.exists()) return null;
  return snap.data();
}
