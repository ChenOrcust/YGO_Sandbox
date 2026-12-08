const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sandboxAPI', {
  saveJson: (data, suggestedName) => ipcRenderer.invoke('save-json', data, suggestedName),
  openJson: () => ipcRenderer.invoke('open-json'),
  autoSaveJson: (data) => ipcRenderer.invoke('autosave-json', data),
  loadAutoSave: () => ipcRenderer.invoke('load-autosave'),
  fetchUrl: (url, options) => ipcRenderer.invoke('fetch-url', url, options),
});
