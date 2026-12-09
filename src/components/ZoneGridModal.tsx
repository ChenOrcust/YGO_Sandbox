import { useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { CardInstance } from '../types';
import { useCardImage } from '../utils/useCardImage';

export interface ZoneGridModalProps {
  onViewDetail: (id: string) => void;
}

function CardThumb({
  card,
  dragging,
  onClick,
  onContext,
  onDragStart,
  onDragEnd,
}: {
  card: CardInstance;
  dragging: boolean;
  onClick: () => void;
  onContext: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const { url, failed } = useCardImage(card);

  return (
    <button
      className={`thumb ${dragging ? 'dragging' : ''}`}
      draggable
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onContext();
      }}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      title={`${card.name}（拖动调整顺序 / 左键拿起 / 右键查看描述）`}
    >
      <div className="thumb-img">
        {url && !failed ? <img src={url} alt={card.name} /> : <span className="thumb-text">{card.name}</span>}
      </div>
      <div className="thumb-label">{card.name}</div>
    </button>
  );
}

export function ZoneGridModal({ onViewDetail }: ZoneGridModalProps) {
  const board = useSandbox((s) => s.board);
  const cards = useSandbox((s) => s.cards);
  const activeZone = useSandbox((s) => s.activeZone);
  const setActiveZone = useSandbox((s) => s.setActiveZone);
  const setHeldCard = useSandbox((s) => s.setHeldCard);
  const reorderCard = useSandbox((s) => s.reorderCard);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  if (!activeZone) return null;

  const region = board.regions.find((r) => r.id === activeZone);
  const list = cards
    .filter((card) => card.zone === activeZone)
    .sort((a, b) => b.stackIndex - a.stackIndex);

  const clearDrag = () => {
    setDraggingId(null);
    setOverId(null);
  };

  return (
    <div className="modal-backdrop" onClick={() => setActiveZone(null)}>
      <div className="grid-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{region?.name ?? activeZone} · {list.length} 张</div>
          <button onClick={() => setActiveZone(null)}>关闭</button>
        </div>
        <div className="grid-hint">拖动卡片调整叠放顺序；左键拿起卡片放到场上；右键查看/编辑卡描述。</div>
        {list.length === 0 ? (
          <div className="muted empty">该区域暂无卡片。</div>
        ) : (
          <div className="card-grid">
            {list.map((card) => (
              <div
                key={card.instanceId}
                className={`grid-cell ${overId === card.instanceId && draggingId !== card.instanceId ? 'drop-target' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setOverId(card.instanceId);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingId) reorderCard(draggingId, card.instanceId);
                  clearDrag();
                }}
              >
                <CardThumb
                  card={card}
                  dragging={draggingId === card.instanceId}
                  onClick={() => {
                    setHeldCard(card.instanceId);
                    setActiveZone(null);
                  }}
                  onContext={() => onViewDetail(card.instanceId)}
                  onDragStart={() => setDraggingId(card.instanceId)}
                  onDragEnd={clearDrag}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
