import { useState } from 'react';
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
import './styles.css';

interface ContextTarget {
  id: string;
  x: number;
  y: number;
}

export default function App() {
  const [counterTargetId, setCounterTargetId] = useState<string | null>(null);
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);
  const [missingCards, setMissingCards] = useState<string[]>([]);
  const [treeOpen, setTreeOpen] = useState(false);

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
