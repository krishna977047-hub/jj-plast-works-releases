const { app, BrowserWindow, ipcMain, dialog, shell, Notification, screen } = require('electron');
const path = require('path');
const fs = require('fs');

let autoUpdater = null;
try {
  autoUpdater = require('electron-updater').autoUpdater;
} catch (err) {
  console.warn('electron-updater not loaded:', err.message);
}

const DATA_FILE = path.join(app.getPath('userData'), 'jj-plast-works-db.json');
const AUTO_BACKUP_DIR = path.join(app.getPath('documents'), 'JJ-Plast-AutoBackups');
let mainWindow = null;

function restoreWindowFocus() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.focus();
    mainWindow.webContents.focus();
  }
}

function writeDailyAutoBackup(jsonString) {
  try {
    fs.mkdirSync(AUTO_BACKUP_DIR, { recursive: true });
    const today = new Date().toISOString().slice(0, 10);
    const target = path.join(AUTO_BACKUP_DIR, `JJ-Plast-AutoBackup-${today}.json`);
    fs.writeFileSync(target, jsonString, 'utf-8');

    // Keep latest 15 daily auto-backups
    const allFiles = fs
      .readdirSync(AUTO_BACKUP_DIR)
      .filter((f) => f.startsWith('JJ-Plast-AutoBackup-') && f.endsWith('.json'))
      .sort()
      .reverse();
    for (const oldFile of allFiles.slice(15)) {
      try {
        fs.unlinkSync(path.join(AUTO_BACKUP_DIR, oldFile));
      } catch {}
    }
  } catch (err) {
    console.warn('Auto backup warning:', err.message);
  }
}

function isUpdaterConfigured() {
  if (app.isPackaged) {
    try {
      const updateYml = path.join(process.resourcesPath, 'app-update.yml');
      if (fs.existsSync(updateYml)) {
        const yml = fs.readFileSync(updateYml, 'utf-8');
        return !yml.includes('YOUR_GITHUB_USERNAME');
      }
    } catch {}
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf-8'));
    const pub = pkg?.build?.publish?.[0];
    return Boolean(pub && pub.owner && pub.owner !== 'YOUR_GITHUB_USERNAME' && pub.repo);
  } catch {
    return false;
  }
}

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater:status', payload);
  }
}

function setupAutoUpdater() {
  if (!app.isPackaged || !autoUpdater || !isUpdaterConfigured()) {
    return;
  }

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ status: 'checking', message: 'Update check ho raha hai...' });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({
      status: 'available',
      version: info?.version,
      message: `Naya update v${info?.version || ''} mila hai, download shuru...`,
    });
  });

  autoUpdater.on('update-not-available', () => {
    sendUpdateStatus({ status: 'latest', message: 'Aapka app latest version par hai.' });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({
      status: 'downloading',
      percent: Math.round(progress?.percent || 0),
      message: `Downloading update: ${Math.round(progress?.percent || 0)}%`,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      status: 'downloaded',
      version: info?.version,
      message: `Update v${info?.version || ''} ready hai! Restart karke install karein.`,
    });
    dialog
      .showMessageBox(mainWindow, {
        type: 'info',
        title: 'Naya Update Ready Hai',
        message: `JJ Plast Works ERP v${info?.version || ''} download ho chuka hai. Abhi restart karke install karein?`,
        buttons: ['Abhi Restart Karo', 'Baad Me'],
        defaultId: 0,
      })
      .then((res) => {
        if (res.response === 0) {
          autoUpdater.quitAndInstall();
        } else {
          restoreWindowFocus();
        }
      });
  });

  autoUpdater.on('error', (err) => {
    sendUpdateStatus({ status: 'error', message: `Update check failed: ${err?.message || 'Offline'}` });
  });

  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 4000);
}

function getAutoFhdZoom() {
  try {
    const { width } = screen.getPrimaryDisplay().workAreaSize;
    // Scale 1366x768 monitor to feel like spacious 1920x1080 (FHD)
    if (width <= 1380) return 0.75;
    if (width <= 1550) return 0.85;
    return 1.0;
  } catch {
    return 1.0;
  }
}

function createWindow() {
  const { width: waW, height: waH } = screen.getPrimaryDisplay().workAreaSize;
  mainWindow = new BrowserWindow({
    width: Math.min(1400, waW),
    height: Math.min(860, waH),
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#FFFDF5',
    title: 'JJ Plast Works — ID Card & PVC ERP',
    icon: path.join(__dirname, '../build/icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.maximize();

  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.setZoomFactor(getAutoFhdZoom());
    }
  });

  // Open WhatsApp (wa.me), mailto:, and external links in default browser / OS app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:')) {
      shell.openExternal(url).catch(() => {});
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('focus', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.focus();
    }
  });

  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

ipcMain.handle('display:setZoom', async (_e, factor) => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const f = factor === 'auto' ? getAutoFhdZoom() : Math.min(1.25, Math.max(0.65, Number(factor || 1)));
      mainWindow.webContents.setZoomFactor(f);
      return { ok: true, factor: f };
    }
    return { ok: false };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('app:info', async () => ({
  version: app.getVersion(),
  isPackaged: app.isPackaged,
  updaterConfigured: isUpdaterConfigured(),
  dataPath: DATA_FILE,
  autoBackupDir: AUTO_BACKUP_DIR,
}));

ipcMain.handle('updater:check', async () => {
  if (!app.isPackaged) {
    return { ok: false, message: 'Auto-update sirf installed .exe app me kaam karta hai.' };
  }
  if (!autoUpdater || !isUpdaterConfigured()) {
    return { ok: false, message: 'GitHub repo publish config set nahi hai.' };
  }
  try {
    await autoUpdater.checkForUpdates();
    return { ok: true, message: 'Update check started...' };
  } catch (err) {
    return { ok: false, message: err?.message || 'Update check error.' };
  }
});

ipcMain.handle('updater:install', async () => {
  if (autoUpdater && app.isPackaged) {
    autoUpdater.quitAndInstall();
    return { ok: true };
  }
  return { ok: false };
});

ipcMain.handle('db:load', async () => {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    }
    return null;
  } catch (err) {
    console.error('DB load error:', err);
    return null;
  }
});

ipcMain.handle('db:save', async (_e, data) => {
  try {
    const serialized = JSON.stringify(data, null, 2);
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, serialized, 'utf-8');
    writeDailyAutoBackup(serialized);
    return { ok: true, path: DATA_FILE };
  } catch (err) {
    console.error('DB save error:', err);
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('db:backup', async (_e, data) => {
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Save JJ Plast Works Backup',
    defaultPath: `JJ-Plast-Backup-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON Backup', extensions: ['json'] }],
  });
  restoreWindowFocus();
  if (!filePath) return { ok: false, cancelled: true };
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return { ok: true, path: filePath };
});

ipcMain.handle('backup:openFolder', async () => {
  try {
    fs.mkdirSync(AUTO_BACKUP_DIR, { recursive: true });
    await shell.openPath(AUTO_BACKUP_DIR);
    return { ok: true, path: AUTO_BACKUP_DIR };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('notify:show', async (_e, { title, body }) => {
  try {
    if (Notification.isSupported()) {
      new Notification({
        title: title || 'JJ Plast Works ERP',
        body: body || '',
        icon: path.join(__dirname, '../build/icon.ico'),
      }).show();
      return { ok: true };
    }
    return { ok: false };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('pdf:save', async (_e, { filename, pageSize }) => {
  try {
    const safeName = String(filename || 'JJ-Plast-Invoice.pdf').replace(/[\\/:*?"<>|]/g, '-');
    const { filePath } = await dialog.showSaveDialog(mainWindow, {
      title: `Save ${pageSize === 'A5' ? 'A5' : 'A4'} PDF`,
      defaultPath: path.join(app.getPath('downloads'), safeName),
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });
    restoreWindowFocus();
    if (!filePath) return { ok: false, cancelled: true };

    const prevZoom = mainWindow.webContents.getZoomFactor();
    let pdfBuffer = null;
    try {
      // Reset zoom to 100% so FHD scaling never shrinks the exported PDF page
      mainWindow.webContents.setZoomFactor(1);
      await mainWindow.webContents.executeJavaScript(
        'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'
      );
      pdfBuffer = await mainWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: pageSize === 'A5' ? 'A5' : 'A4',
        margins: { top: 0.2, bottom: 0.2, left: 0.2, right: 0.2 },
      });
    } finally {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.setZoomFactor(prevZoom);
      }
    }
    fs.writeFileSync(filePath, pdfBuffer);
    shell.showItemInFolder(filePath);
    return { ok: true, path: filePath };
  } catch (err) {
    restoreWindowFocus();
    return { ok: false, error: err.message };
  }
});

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
