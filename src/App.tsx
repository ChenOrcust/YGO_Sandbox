import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from './components/Canvas';
import { CardContextMenu } from './components/CardContextMenu';
import { CardDetailModal } from './components/CardDetailModal';
import { CardSearchModal } from './components/CardSearchModal';
import { CounterDialog } from './components/CounterDialog';
import { ExpansionTreeModal } from './components/ExpansionTreeModal';
import { MissingCardsDialog } from './components/MissingCardsDialog';
import { SettingsModal } from './components/SettingsModal';
import { SnapshotPanel } from './components/SnapshotPanel';
import { Toolbar } from './components/Toolbar';
import { ZoneGridModal } from './components/ZoneGridModal';
import { useSandbox } from './store/useSandbox';
import type { AppSettings, SandboxFile } from './types';
import { createBundle, hydrateBundle } from './utils/sandboxBundle';
import './styles.css';

interface ContextTarget {
  id: string;
  x: number;
  y: number;
}

const AUTOSAVE_KEY = 'ygo-sandbox-autosave';
const SETTINGS_KEY = 'ygo-sandbox-settings';

const progressFingerprint = (combos: SandboxFile['combos'], cards: SandboxFile['cards']) =>
  JSON.stringify({ combos, cards });

function titleFromPath(filePath?: string): string | null {
  if (!filePath) return null;
  const base = filePath.split(/[\\/]/).pop() ?? '';
  const title = base.replace(/\.(json|zip)$/i, '').trim();
  return title || null;
}

async function saveAutoSandbox(file: SandboxFile) {
  if (window.sandboxAPI?.autoSaveJson) {
    const result = await window.sandboxAPI.autoSaveJson(file);
    if (!result.ok) throw new Error(result.error ?? '自动保存失败');
    return;
  }
  localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(file));
}

async function loadAutoSandbox(): Promise<SandboxFile | null> {
  if (window.sandboxAPI?.loadAutoSave) {
    const result = await window.sandboxAPI.loadAutoSave();
    if (result.ok && result.data) return result.data as SandboxFile;
    return null;
  }
  const text = localStorage.getItem(AUTOSAVE_KEY);
  if (!text) return null;
  try {
    return JSON.parse(text) as SandboxFile;
  } catch {
    return null;
  }
}

function downloadSandbox(file: SandboxFile, name: string) {
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

interface FocusSnapshot {
  element: HTMLElement;
  start: number | null;
  end: number | null;
}

function captureFocus(): FocusSnapshot | null {
  const element = document.activeElement as HTMLElement | null;
  if (!element || !element.isConnected) return null;
  const input = element as HTMLInputElement | HTMLTextAreaElement;
  return {
    element,
    start: typeof input.selectionStart === 'number' ? input.selectionStart : null,
    end: typeof input.selectionEnd === 'number' ? input.selectionEnd : null,
  };
}

function restoreFocus(snapshot: FocusSnapshot | null) {
  if (!snapshot?.element.isConnected) return;
  snapshot.element.focus();
  const input = snapshot.element as HTMLInputElement | HTMLTextAreaElement;
  if (
    typeof input.setSelectionRange === 'function' &&
    typeof snapshot.start === 'number' &&
    typeof snapshot.end === 'number'
  ) {
    input.setSelectionRange(snapshot.start, snapshot.end);
  }
}

export default function App() {
  const savedCombos = useRef<string | null>(null);
  const boardTheme = useSandbox((s) => s.boardTheme);
  useEffect(() => {
    document.documentElement.dataset.boardTheme = boardTheme;
    return () => { delete document.documentElement.dataset.boardTheme; };
  }, [boardTheme]);
  const [counterTargetId, setCounterTargetId] = useState<string | null>(null);
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null);
  const [createCardOpen, setCreateCardOpen] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);
  const [missingCards, setMissingCards] = useState<string[]>([]);
  const [treeOpen, setTreeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cardSearchOpen, setCardSearchOpen] = useState(false);

  const persistSandbox = useCallback(async (saveAs: boolean) => {
    const focus = captureFocus();
    try {
      const state = useSandbox.getState();
      const file = state.toFile();
      const savedFingerprint = progressFingerprint(file.combos, file.cards);
      const name = `${state.title || 'sandbox'}.json`;
      if (!window.sandboxAPI?.saveJson) {
        downloadSandbox(file, name);
        savedCombos.current = savedFingerprint;
        return true;
      }
      const bundle = createBundle(file);
      const result = await window.sandboxAPI.saveJson(
        bundle.file,
        name,
        saveAs ? undefined : (state.filePath ?? undefined),
        bundle.assets,
      );
      if (!result.ok || !result.filePath) return false;
      const nextTitle = titleFromPath(result.filePath);
      if (nextTitle && nextTitle !== useSandbox.getState().title) {
        useSandbox.getState().setTitle(nextTitle);
        const updated = createBundle(useSandbox.getState().toFile());
        const updatedResult = await window.sandboxAPI.saveJson(
          updated.file,
          `${nextTitle}.json`,
          result.filePath,
          updated.assets,
        );
        if (!updatedResult.ok) throw new Error('保存失败');
      }
      const auto = await window.sandboxAPI.getAutoSavePath?.();
      useSandbox
        .getState()
        .setFilePath(result.filePath === auto?.filePath ? null : result.filePath);
      savedCombos.current = savedFingerprint;
      return true;
    } catch (err) {
      alert(`保存沙盘失败：${String(err)}`);
      return false;
    } finally {
      restoreFocus(focus);
    }
  }, []);

  const saveSandbox = useCallback(() => persistSandbox(false), [persistSandbox]);
  const saveAsSandbox = useCallback(() => persistSandbox(true), [persistSandbox]);

  const newSandbox = useCallback(() => {
    if (!window.confirm('新建沙盘？当前沙盘会被清空并解除文件绑定，已保存的 JSON 文件不受影响。')) {
      return;
    }
    const state = useSandbox.getState();
    state.clearAll();
    savedCombos.current = null;
    state.setTitle('未命名沙盘');
    state.setFilePath(null);
  }, []);

  const openSandbox = useCallback(async () => {
    const focus = captureFocus();
    try {
      if (!window.sandboxAPI?.openJson) return;
      const result = await window.sandboxAPI.openJson();
      if (!result.ok || !result.data) return;
      const file = hydrateBundle(result.data as SandboxFile, result.assets ?? {});
      useSandbox.getState().loadFile(file);
      savedCombos.current = progressFingerprint(useSandbox.getState().combos, useSandbox.getState().cards);
      const nextTitle = titleFromPath(result.filePath);
      if (nextTitle) useSandbox.getState().setTitle(nextTitle);
      const auto = await window.sandboxAPI.getAutoSavePath?.();
      useSandbox
        .getState()
        .setFilePath(result.filePath && result.filePath !== auto?.filePath ? result.filePath : null);
    } catch (err) {
      alert(`打开沙盘失败：${String(err)}`);
    } finally {
      restoreFocus(focus);
    }
  }, []);

  const prepareDeckImport = useCallback(async () => {
    const { combos, cards } = useSandbox.getState();
    const hasProgress = cards.length > 0 || combos.length > 1 || combos.some((combo) => combo.nodes.length > 1 || combo.name !== '默认展开' || combo.nodes.some((node) => node.note || node.name !== '起点'));
    if (!hasProgress || progressFingerprint(combos, cards) === savedCombos.current) return true;
    if (!window.confirm('当前展开有未保存的内容。导入 YDK 会清空现有展开。点击“确定”先保存沙盘，点击“取消”中止导入。')) return false;
    if (!await persistSandbox(false)) return false;
    const current = useSandbox.getState();
    if (progressFingerprint(current.combos, current.cards) !== savedCombos.current) {
      alert('保存期间沙盘发生变化，请重新保存后再导入。');
      return false;
    }
    return true;
  }, [persistSandbox]);

  const recordSnapshot = useCallback(() => {
    const state = useSandbox.getState();
    state.addSnapshot(state.snapshotName);
    state.setSnapshotName('');
  }, []);

  const undoSandbox = useCallback(() => {
    useSandbox.getState().undo();
  }, []);

  useEffect(() => {
    void (async () => {
      let settings: Partial<AppSettings> | null = null;
      try {
        if (window.sandboxAPI?.loadSettings) {
          const result = await window.sandboxAPI.loadSettings();
          if (result.ok && result.settings) settings = result.settings as Partial<AppSettings>;
        } else {
          const text = localStorage.getItem(SETTINGS_KEY);
          if (text) settings = JSON.parse(text) as Partial<AppSettings>;
        }
      } catch {
        settings = null;
      }
      if (!settings) return;
      const state = useSandbox.getState();
      if (settings.imageSource) state.setImageSource(settings.imageSource);
      if (typeof settings.gameDirectory === 'string') state.setGameDirectory(settings.gameDirectory);
      if (typeof settings.gameName === 'string') state.setGameName(settings.gameName);
      if (settings.boardTheme && ['classic', 'arcane', 'tech', 'kenney-scifi', 'vinish-fantasy', 'annomotion-dark', 'custom'].includes(settings.boardTheme)) {
        const theme = ['classic', 'arcane'].includes(settings.boardTheme) ? 'annomotion-dark' : settings.boardTheme === 'tech' ? 'kenney-scifi' : settings.boardTheme;
        state.setBoardAppearance(theme, typeof settings.boardBackground === 'string' ? settings.boardBackground : '');
      }
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let unsubscribe: (() => void) | null = null;
    let pendingWrite = Promise.resolve();

    const write = () => {
      const file = useSandbox.getState().toFile();
      pendingWrite = pendingWrite.then(() => saveAutoSandbox(file)).catch((err) => console.error('自动保存沙盘失败', err));
    };

    const schedule = () => {
      if (cancelled) return;
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = undefined;
        write();
      }, 300);
    };

    const flush = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
      }
      write();
    };

    void (async () => {
      try {
        const file = await loadAutoSandbox();
        if (!cancelled && file) useSandbox.getState().loadFile(file);
      } catch (err) {
        console.warn('自动加载沙盘失败', err);
      }
      if (cancelled) return;
      setRestoring(false);
      unsubscribe = useSandbox.subscribe(schedule);
      schedule();
    })();

    window.addEventListener('beforeunload', flush);
    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('beforeunload', flush);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key !== 's' && key !== 'z') return;
      if (key === 'z' && event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (key === 'z' && !event.shiftKey && target?.closest('input, textarea, select')) return;

      event.preventDefault();
      if (key === 's') {
        if (event.shiftKey) recordSnapshot();
        else void saveSandbox();
      } else {
        undoSandbox();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [recordSnapshot, saveSandbox, undoSandbox]);

  return (
    <div className="app">
      {restoring && <div className="startup-overlay" role="status">正在恢复上次沙盘…</div>}
      <Toolbar
        onMissingCards={setMissingCards}
        onOpenTree={() => setTreeOpen(true)}
        onNew={newSandbox}
        onSave={() => void saveSandbox()}
        onSaveAs={() => void saveAsSandbox()}
        onOpen={() => void openSandbox()}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCardSearch={() => setCardSearchOpen(true)}
        onCreateCard={() => setCreateCardOpen(true)}
        onPrepareDeckImport={prepareDeckImport}
        onDeckImported={() => { savedCombos.current = null; }}
        onSandboxImported={() => { savedCombos.current = progressFingerprint(useSandbox.getState().combos, useSandbox.getState().cards); }}
      />
      <div className="workspace">
        <div className="canvas-wrap">
          <Canvas
            onCounterCard={setCounterTargetId}
            onCardContext={(id, x, y) => setContextTarget({ id, x, y })}
          />
        </div>
        <div className="side-panel">
          <SnapshotPanel />
        </div>
      </div>
      <ZoneGridModal
        onCardContext={(id, x, y) => setContextTarget({ id, x, y })}
      />
      <CounterDialog cardId={counterTargetId} onClose={() => setCounterTargetId(null)} />
      <CardContextMenu
        cardId={contextTarget?.id ?? null}
        x={contextTarget?.x ?? 0}
        y={contextTarget?.y ?? 0}
        onClose={() => setContextTarget(null)}
        onShowMaterials={(zone) => useSandbox.getState().setActiveZone(zone)}
        onViewDetail={setDetailTargetId}
        onCounter={setCounterTargetId}
      />
      <CardDetailModal cardId={detailTargetId} onClose={() => setDetailTargetId(null)} />
      {createCardOpen && <CardDetailModal cardId={null} create onClose={() => setCreateCardOpen(false)} />}
      <MissingCardsDialog passcodes={missingCards} onClose={() => setMissingCards([])} />
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {cardSearchOpen && <CardSearchModal onClose={() => setCardSearchOpen(false)} />}
      {treeOpen && <ExpansionTreeModal onClose={() => setTreeOpen(false)} />}
    </div>
  );
}
