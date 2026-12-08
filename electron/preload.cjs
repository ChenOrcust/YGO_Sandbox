const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sandboxAPI', {
  saveJson: (data, suggestedName) => ipcRenderer.invoke('save-json', data, suggestedName),
  openJson: () => ipcRenderer.invoke('open-json'),
  fetchUrl: (url, options) => ipcRenderer.invoke('fetch-url', url, options),
});
