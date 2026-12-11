import { useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { CardInstance } from '../types';
import { useCardImage } from '../utils/useCardImage';

function CardThumb({
  card,
  dragging,
  over,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onClick,
  onContext,
}: {
  card: CardInstance;
  dragging: boolean;
  over: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragOver: () => void;
  onDrop: () => void;
  onClick: () => void;
  onContext: (x: number, y: number) => void;
}) {
  const imageUrl = useCardImage(card).url;

  return (
    <div className={`grid-cell ${over ? 'drop-target' : ''}`}>
      <button
        className={`thumb ${dragging ? 'dragging' : ''}`}
        draggable
        onClick={onClick}
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move';
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        onDragOver={(e) => {
          e.preventDefault();
          onDragOver();
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDrop();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          onContext(e.clientX, e.clientY);
        }}
        title={card.name}
      >
        <div className="thumb-img">
          {imageUrl ? (
            <img src={imageUrl} alt={card.name} />
          ) : (
            <div className="thumb-text">{card.name}</div>
          )}
          {!card.faceUp && <span className="face-down-mark">里</span>}
        </div>
      </button>
      <div className="thumb-label">{card.name}</div>
    </div>
  );
}

export function ZoneGridModal({
  onCardContext,
}: {
  onCardContext: (id: string, x: number, y: number) => void;
}) {
  const activeZone = useSandbox((s) => s.activeZone);
  const setActiveZone = useSandbox((s) => s.setActiveZone);
  const cards = useSandbox((s) => s.cards);
  const setHeldCard = useSandbox((s) => s.setHeldCard);
  const reorderCard = useSandbox((s) => s.reorderCard);
  const moveCard = useSandbox((s) => s.moveCard);
  const board = useSandbox((s) => s.board);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  if (!activeZone) return null;

  const region = board.regions.find((r) => r.id === activeZone);
  const draggingCard = cards.find((card) => card.instanceId === draggingId) ?? null;

  const sortedByZone = (zone: string) =>
    cards
      .filter((card) => card.zone === zone)
      .sort((a, b) => b.stackIndex - a.stackIndex);

  const finishDrag = () => {
    setDraggingId(null);
    setOverId(null);
  };

  const dropOnCard = (target: CardInstance) => {
    if (!draggingId || draggingId === target.instanceId) {
      finishDrag();
      return;
    }
    if (draggingCard?.zone === target.zone) {
      reorderCard(draggingId, target.instanceId);
    } else {
      moveCard(draggingId, target.zone, target.stackIndex + 1);
    }
    finishDrag();
  };

  const renderCard = (card: CardInstance) => (
    <CardThumb
      key={card.instanceId}
      card={card}
      dragging={draggingId === card.instanceId}
      over={overId === card.instanceId}
      onDragStart={() => setDraggingId(card.instanceId)}
      onDragEnd={finishDrag}
      onDragOver={() => setOverId(card.instanceId)}
      onDrop={() => dropOnCard(card)}
      onClick={() => {
        setHeldCard(card.instanceId);
        setActiveZone(null);
      }}
      onContext={(x, y) => onCardContext(card.instanceId, x, y)}
    />
  );

  const list = sortedByZone(activeZone);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setActiveZone(null)}>
      <div className="grid-modal">
        <div className="modal-header">
          <div className="modal-title">
            {region?.name ?? activeZone}
          </div>
          <button onClick={() => setActiveZone(null)}>关闭</button>
        </div>
        <div className="grid-hint">
          点击卡片拿起，拖动卡片调整叠放顺序。
        </div>

        <div className="card-grid">{list.map(renderCard)}</div>
      </div>
    </div>
  );
}
