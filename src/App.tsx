import { useEffect, useState } from 'react';
import { Canvas } from './components/Canvas';
import { CardContextMenu } from './components/CardContextMenu';
import { CardDetailModal } from './components/CardDetailModal';
import { CounterDialog } from './components/CounterDialog';
import { ExpansionTreeModal } from './components/ExpansionTreeModal';
import { MissingCardsDialog } from './components/MissingCardsDialog';
import { SnapshotPanel } from './components/SnapshotPanel';
import { Toolbar } from './components/Toolbar';
import { ZoneGridModal } from './components/ZoneGridModal';
import { useSandbox } from './store/useSandbox';
import type { SandboxFile } from './types';
import './styles.css';

interface ContextTarget {
  id: string;
  x: number;
  y: number;
}

const AUTOSAVE_KEY = 'ygo-sandbox-autosave';

async function saveAutoSandbox(file: SandboxFile) {
  if (window.sandboxAPI?.autoSaveJson) {
    await window.sandboxAPI.autoSaveJson(file);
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

export default function App() {
  const [counterTargetId, setCounterTargetId] = useState<string | null>(null);
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);
  const [missingCards, setMissingCards] = useState<string[]>([]);
  const [treeOpen, setTreeOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let unsubscribe: (() => void) | null = null;

    const write = () => {
      const file = useSandbox.getState().toFile();
      void saveAutoSandbox(file).catch((err) => console.warn('自动保存沙盘失败', err));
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

  return (
    <div className="app">
      <Toolbar onMissingCards={setMissingCards} onOpenTree={() => setTreeOpen(true)} />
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
      <ZoneGridModal onViewDetail={setDetailTargetId} />
      <CounterDialog cardId={counterTargetId} onClose={() => setCounterTargetId(null)} />
      <CardContextMenu
        cardId={contextTarget?.id ?? null}
        x={contextTarget?.x ?? 0}
        y={contextTarget?.y ?? 0}
        onClose={() => setContextTarget(null)}
        onShowMaterials={(zone) => useSandbox.getState().setActiveZone(zone)}
        onViewDetail={setDetailTargetId}
      />
      <CardDetailModal cardId={detailTargetId} onClose={() => setDetailTargetId(null)} />
      <MissingCardsDialog passcodes={missingCards} onClose={() => setMissingCards([])} />
      {treeOpen && <ExpansionTreeModal onClose={() => setTreeOpen(false)} />}
    </div>
  );
}
