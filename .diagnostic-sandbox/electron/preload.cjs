const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sandboxAPI', {
  saveJson: (data, suggestedName, targetPath, assets) =>
    ipcRenderer.invoke('save-json', data, suggestedName, targetPath, assets),
  openJson: () => ipcRenderer.invoke('open-json'),
  getAutoSavePath: () => ipcRenderer.invoke('get-autosave-path'),
  autoSaveJson: (data) => ipcRenderer.invoke('autosave-json', data),
  loadAutoSave: () => ipcRenderer.invoke('load-autosave'),
  loadSettings: () => ipcRenderer.invoke('load-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  chooseDirectory: (currentPath) => ipcRenderer.invoke('choose-directory', currentPath),
  readExpansionCards: (options) => ipcRenderer.invoke('read-expansion-cards', options),
  readLocalCardImage: (options) => ipcRenderer.invoke('read-local-card-image', options),
  searchLocalCardPool: (options) => ipcRenderer.invoke('search-local-card-pool', options),
  fetchUrl: (url, options) => ipcRenderer.invoke('fetch-url', url, options),
  fetchExportImage: (url) => ipcRenderer.invoke('fetch-export-image', url),
});
