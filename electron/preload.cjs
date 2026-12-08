const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sandboxAPI', {
  saveJson: (data, suggestedName, targetPath) => ipcRenderer.invoke('save-json', data, suggestedName, targetPath),
  openJson: () => ipcRenderer.invoke('open-json'),
  getAutoSavePath: () => ipcRenderer.invoke('get-autosave-path'),
  autoSaveJson: (data) => ipcRenderer.invoke('autosave-json', data),
  loadAutoSave: () => ipcRenderer.invoke('load-autosave'),
  fetchUrl: (url, options) => ipcRenderer.invoke('fetch-url', url, options),
});
