const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs/promises');

const isDev = !app.isPackaged;
const getAutoSavePath = () =>
  isDev
    ? path.join(__dirname, '..', '.sandbox-autosave.json')
    : path.join(app.getPath('userData'), 'sandbox-autosave.json');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Card Sandbox',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL('http://127.0.0.1:5173');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('save-json', async (_event, data, suggestedName, targetPath) => {
  const win = BrowserWindow.getFocusedWindow();
  let filePath = targetPath;
  if (!filePath) {
    const result = await dialog.showSaveDialog(win, {
      title: '保存沙盘 JSON',
      defaultPath: suggestedName || 'sandbox.json',
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    win?.focus();
    if (result.canceled || !result.filePath) return { ok: false, canceled: true };
    filePath = result.filePath;
  }
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  return { ok: true, filePath };
});

ipcMain.handle('open-json', async () => {
  const win = BrowserWindow.getFocusedWindow();
  const result = await dialog.showOpenDialog(win, {
    title: '打开沙盘 JSON',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  });
  win?.focus();
  if (result.canceled || result.filePaths.length === 0) return { ok: false, canceled: true };
  const text = await fs.readFile(result.filePaths[0], 'utf8');
  return { ok: true, filePath: result.filePaths[0], data: JSON.parse(text) };
});

ipcMain.handle('get-autosave-path', async () => ({ ok: true, filePath: getAutoSavePath() }));

ipcMain.handle('autosave-json', async (_event, data) => {
  const filePath = getAutoSavePath();
  const tempPath = `${filePath}.tmp`;
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(tempPath, JSON.stringify(data), 'utf8');
    await fs.rename(tempPath, filePath);
    return { ok: true, filePath };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('load-autosave', async () => {
  const filePath = getAutoSavePath();
  try {
    const text = await fs.readFile(filePath, 'utf8');
    return { ok: true, data: JSON.parse(text), filePath };
  } catch (err) {
    if (err && err.code === 'ENOENT') return { ok: false, missing: true };
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('fetch-url', async (_event, url, options) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { ok: true, text: await res.text() };
  } catch (err) {
    return { ok: false, error: String(err) };
  } finally {
    clearTimeout(timer);
  }
});
