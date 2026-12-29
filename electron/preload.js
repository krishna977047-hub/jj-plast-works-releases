const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jjPlastAPI', {
  isElectron: true,
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  loadDB: () => ipcRenderer.invoke('db:load'),
  saveDB: (data) => ipcRenderer.invoke('db:save', data),
  backupDB: (data) => ipcRenderer.invoke('db:backup', data),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (cb) => {
    const handler = (_e, payload) => cb(payload);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },
});
