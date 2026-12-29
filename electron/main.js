const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let autoUpdater = null;
try {
  autoUpdater = require('electron-updater').autoUpdater;
} catch (err) {
  console.warn('electron-updater not loaded:', err.message);
}

const DATA_FILE = path.join(app.getPath('userData'), 'jj-plast-works-db.json');
let mainWindow = null;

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

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 860,
    minWidth: 1080,
    minHeight: 680,
    backgroundColor: '#090B10',
    title: 'JJ Plast Works — ID Card & PVC ERP',
    icon: path.join(__dirname, '../build/icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Open WhatsApp (wa.me), mailto:, and external links in user's default browser / OS app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:')) {
      shell.openExternal(url).catch(() => {});
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

ipcMain.handle('app:info', async () => ({
  version: app.getVersion(),
  isPackaged: app.isPackaged,
  updaterConfigured: isUpdaterConfigured(),
  dataPath: DATA_FILE,
}));

ipcMain.handle('updater:check', async () => {
  if (!app.isPackaged) {
    return { ok: false, message: 'Auto-update sirf installed .exe app me kaam karta hai.' };
  }
  if (!autoUpdater || !isUpdaterConfigured()) {
    return { ok: false, message: 'GitHub repo publish config set nahi hai (package.json me YOUR_GITHUB_USERNAME badlein).' };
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
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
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
  if (!filePath) return { ok: false, cancelled: true };
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return { ok: true, path: filePath };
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
