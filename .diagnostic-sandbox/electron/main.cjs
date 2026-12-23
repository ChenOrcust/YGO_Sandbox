const { app, BrowserWindow, dialog, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const fsSync = require('fs');

let DatabaseSync = null;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch {
  DatabaseSync = null;
}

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
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const scale = Math.min(1, workArea.width / 1300, workArea.height / 1000);
  const win = new BrowserWindow({
    width: Math.max(960, Math.floor(1300 * scale)),
    height: Math.max(640, Math.floor(1000 * scale)),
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

function findCardDatabases(directory) {
  const files = [];
  const seen = new Set();
  const add = (filePath) => {
    if (seen.has(filePath)) return;
    try {
      if (fsSync.statSync(filePath).isFile()) {
        seen.add(filePath);
        files.push(filePath);
      }
    } catch {
      // 忽略不存在的候选路径
    }
  };
  const scan = (dir, depth = 0) => {
    if (depth > 3) return;
    let entries;
    try {
      entries = fsSync.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && /\.cdb$/i.test(entry.name)) add(full);
      else if (entry.isDirectory()) scan(full, depth + 1);
    }
  };
  if (!directory) return files;
  add(path.join(directory, 'cards.cdb'));
  scan(directory);
  return files;
}

function searchLocalCardPool(directory, keyword, limit = 100) {
  if (!DatabaseSync) {
    throw new Error('当前 Electron 版本不支持 node:sqlite，无法读取本地卡池');
  }
  const files = findCardDatabases(directory);
  if (files.length === 0) {
    throw new Error('未在游戏目录中找到 cards.cdb 或 .cdb 文件');
  }
  const needle = String(keyword ?? '').trim();
  if (!needle) return [];
  const numeric = /^\d+$/.test(needle);
  const byId = new Map();

  for (const file of files) {
    let db = null;
    try {
      try {
        db = new DatabaseSync(file, { readOnly: true });
      } catch {
        db = new DatabaseSync(file);
      }
      const sql = numeric
        ? 'SELECT t.id, t.name, t.desc, d.type FROM texts t LEFT JOIN datas d ON d.id = t.id WHERE t.id = ? LIMIT ?'
        : 'SELECT t.id, t.name, t.desc, d.type FROM texts t LEFT JOIN datas d ON d.id = t.id WHERE instr(lower(t.name), lower(?)) > 0 OR instr(lower(t.desc), lower(?)) > 0 LIMIT ?';
      const params = numeric ? [Number(needle), limit] : [needle, needle, limit];
      const rows = db.prepare(sql).all(...params);
      for (const row of rows) {
        const id = String(row.id ?? '').trim();
        if (!id || byId.has(id)) continue;
        byId.set(id, {
          id,
          name: String(row.name ?? id),
          desc: String(row.desc ?? ''),
          type: row.type ?? null,
        });
      }
    } catch {
      // 单个卡池文件损坏时跳过
    } finally {
      try {
        db?.close();
      } catch {
        // 忽略关闭错误
      }
    }
  }
  return [...byId.values()].slice(0, limit);
}

ipcMain.handle('search-local-card-pool', async (_event, payload) => {
  const directory = payload?.directory ?? '';
  const keyword = payload?.keyword ?? '';
  const limit = Number(payload?.limit ?? 100);
  try {
    const results = searchLocalCardPool(directory, keyword, limit);
    return { ok: true, results };
  } catch (err) {
    return { ok: false, results: [], error: String(err) };
  }
});

ipcMain.handle('fetch-export-image', async (_event, url) => {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'images.ygoprodeck.com') throw new Error('不支持此远程卡图来源');
    const response = await fetch(parsed.href, { signal: AbortSignal.timeout(15000), redirect: 'error' });
    const type = response.headers.get('content-type')?.split(';')[0] ?? '';
    if (!response.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) throw new Error('卡图下载失败');
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 8 * 1024 * 1024) throw new Error('卡图文件过大');
    return { ok: true, dataUrl: `data:${type};base64,${bytes.toString('base64')}` };
  } catch (err) { return { ok: false, error: String(err) }; }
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
