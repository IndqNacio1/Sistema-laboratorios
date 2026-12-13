const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('laboratorioSetup', {
  read: () => ipcRenderer.invoke('setup:read'),
  save: (values) => ipcRenderer.invoke('setup:save', values),
  folder: () => ipcRenderer.invoke('setup:folder'),
  check: (values) => ipcRenderer.invoke('setup:check', values),
});
