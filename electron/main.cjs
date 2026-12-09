const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs/promises');

const isDev = !app.isPackaged;
const getAutoSavePath = () =>
  isDev
    ? path.join(__dirname, '..', '.sandbox-autosave.json')
    : path.join(app.getPath('userData'), 'sandbox-autosave.json');
const getSettingsPath = () =>
  isDev
    ? path.join(__dirname, '..', '.sandbox-settings.json')
    : path.join(app.getPath('userData'), 'sandbox-settings.json');

const DEFAULT_SETTINGS = { imageSource: 'remote', gameDirectory: '', gameName: 'ygopro2' };
const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

function extToMime(ext) {
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return `image/${ext}`;
}

function mimeToExt(mime) {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/gif') return 'gif';
  return 'jpg';
}

async function writeBundleAssets(filePath, assets) {
  const dir = `${filePath}.assets`;
  await fs.rm(dir, { recursive: true, force: true });
  const entries = Object.entries(assets || {});
  if (entries.length === 0) return dir;
  await fs.mkdir(dir, { recursive: true });
  for (const [name, dataUrl] of entries) {
    const match = /^data:([^;,]+);base64,(.*)$/.exec(dataUrl || '');
    if (!match) continue;
    const ext = mimeToExt(match[1]);
    const safeName = path.basename(String(name)).replace(/\.[^.]+$/, '') + `.${ext}`;
    await fs.writeFile(path.join(dir, safeName), Buffer.from(match[2], 'base64'));
  }
  return dir;
}

async function readBundleAssets(dir) {
  const assets = {};
  let names;
  try {
    names = await fs.readdir(dir);
  } catch {
    return assets;
  }
  for (const name of names) {
    const ext = path.extname(name).slice(1).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) continue;
    const buffer = await fs.readFile(path.join(dir, name));
    assets[name] = `data:${extToMime(ext)};base64,${buffer.toString('base64')}`;
  }
  return assets;
}

async function pathExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJsonIfExists(filePath) {
  try {
    const text = await fs.readFile(filePath, 'utf8');
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function findExpansionDirectories(directory) {
  if (!directory) return [];
  const parent = path.dirname(directory);
  const candidates = [
    path.join(directory, 'expansions'),
    directory,
    path.join(parent, 'expansions'),
    parent,
  ];
  const found = [];
  for (const candidate of [...new Set(candidates)]) {
    if (await pathExists(candidate)) found.push(candidate);
  }
  return found;
}

function idFromPicUrl(value) {
  const match = /pics\/(\d+)\.(?:jpg|jpeg|png|webp|gif)/i.exec(String(value ?? ''));
  return match ? match[1] : null;
}

async function loadExpansionCards(directory) {
  const cards = {};
  const write = (id, patch) => {
    if (!id || !/^\d+$/.test(String(id))) return;
    cards[String(id)] = { ...(cards[String(id)] ?? { id: String(id) }), ...patch };
  };

  for (const root of await findExpansionDirectories(directory)) {
    const v1 = await readJsonIfExists(path.join(root, 'test-release.json'));
    if (Array.isArray(v1)) {
      for (const item of v1) {
        const id = item?.id ?? idFromPicUrl(item?.picUrl);
        write(id, {
          name: item?.name,
          desc: item?.desc,
          types: item?.overallString,
          picUrl: item?.picUrl,
        });
      }
    }

    const code2name = await readJsonIfExists(path.join(root, 'pre-release-code2name.json'));
    if (code2name && !Array.isArray(code2name)) {
      for (const [id, name] of Object.entries(code2name)) write(id, { name });
    }

    const v2 = await readJsonIfExists(path.join(root, 'test-release-v2.json'));
    if (Array.isArray(v2)) {
      for (const item of v2) {
        const id = item?.id ?? idFromPicUrl(item?.picUrl);
        write(id, {
          name: item?.name,
          desc: item?.desc,
          types: item?.overallString,
          picUrl: item?.picUrl,
        });
      }
    }
  }
  return cards;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'YGO Combo Sandbox',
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

ipcMain.handle('save-json', async (_event, data, suggestedName, targetPath, assets) => {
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
  const assetDir = await writeBundleAssets(filePath, assets);
  return { ok: true, filePath, assetDir };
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
  const filePath = result.filePaths[0];
  const text = await fs.readFile(filePath, 'utf8');
  const assets = await readBundleAssets(`${filePath}.assets`);
  return { ok: true, filePath, data: JSON.parse(text), assets };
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

ipcMain.handle('load-settings', async () => {
  try {
    const text = await fs.readFile(getSettingsPath(), 'utf8');
    return { ok: true, settings: { ...DEFAULT_SETTINGS, ...JSON.parse(text) } };
  } catch {
    return { ok: true, settings: { ...DEFAULT_SETTINGS } };
  }
});

ipcMain.handle('save-settings', async (_event, settings) => {
  try {
    await fs.mkdir(path.dirname(getSettingsPath()), { recursive: true });
    await fs.writeFile(getSettingsPath(), JSON.stringify(settings, null, 2), 'utf8');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('choose-directory', async (_event, currentPath) => {
  const win = BrowserWindow.getFocusedWindow();
  const result = await dialog.showOpenDialog(win, {
    title: '选择游戏目录或卡图目录',
    defaultPath: currentPath || undefined,
    properties: ['openDirectory'],
  });
  win?.focus();
  if (result.canceled || result.filePaths.length === 0) return { ok: false, canceled: true };
  return { ok: true, filePath: result.filePaths[0] };
});

ipcMain.handle('read-expansion-cards', async (_event, options) => {
  const directory = options?.directory ?? '';
  if (!directory) return { ok: true, cards: {} };
  try {
    return { ok: true, cards: await loadExpansionCards(directory) };
  } catch (err) {
    return { ok: false, error: String(err), cards: {} };
  }
});

ipcMain.handle('read-local-card-image', async (_event, options) => {
  const { directory, cardId, originalCardId, altArtId } = options || {};
  if (!directory || !cardId) return { ok: false };
  const ids = [...new Set([altArtId, cardId, originalCardId].map(String))].filter((id) => /^\d+$/.test(id));
  const parent = path.dirname(directory);
  const roots = [
    path.join(directory, 'picture', 'card'),
    path.join(directory, 'pics'),
    path.join(directory, 'picture'),
    path.join(directory, 'expansions', 'pics'),
    path.join(parent, 'expansions', 'pics'),
    path.join(parent, 'pics'),
    directory,
  ];
  for (const root of roots) {
    for (const id of ids) {
      for (const ext of IMAGE_EXTS) {
        const filePath = path.join(root, `${id}.${ext}`);
        try {
          const buffer = await fs.readFile(filePath);
          return {
            ok: true,
            filePath,
            dataUrl: `data:${extToMime(ext)};base64,${buffer.toString('base64')}`,
          };
        } catch {
          // 尝试下一个候选路径
        }
      }
    }
  }
  return { ok: false };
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
