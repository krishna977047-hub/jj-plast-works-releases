const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jjPlastAPI', {
  isElectron: true,
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  loadDB: () => ipcRenderer.invoke('db:load'),
  saveDB: (data) => ipcRenderer.invoke('db:save', data),
  backupDB: (data) => ipcRenderer.invoke('db:backup', data),
  openAutoBackupFolder: () => ipcRenderer.invoke('backup:openFolder'),
  saveInvoicePDF: (filename, pageSize = 'A4') => ipcRenderer.invoke('pdf:save', { filename, pageSize }),
  showNotification: (title, body) => ipcRenderer.invoke('notify:show', { title, body }),
  setDisplayZoom: (factor) => ipcRenderer.invoke('display:setZoom', factor),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },
});
