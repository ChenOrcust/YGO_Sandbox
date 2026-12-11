import { useEffect, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import { MARKERS } from '../utils/markers';

export interface CardContextMenuProps {
  cardId: string | null;
  x: number;
  y: number;
  onClose: () => void;
  onShowMaterials: (zone: string) => void;
  onViewDetail: (id: string) => void;
  onCounter: (id: string) => void;
}

export function CardContextMenu({ cardId, x, y, onClose, onShowMaterials, onViewDetail, onCounter }: CardContextMenuProps) {
  const cards = useSandbox((s) => s.cards);
  const toggleFaceUp = useSandbox((s) => s.toggleFaceUp);
  const toggleDefense = useSandbox((s) => s.toggleDefense);
  const removeSelected = useSandbox((s) => s.removeSelected);
  const selectCard = useSandbox((s) => s.selectCard);
  const placeCard = useSandbox((s) => s.placeCard);
  const toggleMarker = useSandbox((s) => s.toggleMarker);
  const [submenu, setSubmenu] = useState<'move' | 'marker' | null>(null);
  useEffect(() => { setSubmenu(null); }, [cardId, x, y]);
  const setHeldCard = useSandbox((s) => s.setHeldCard);
  const addCards = useSandbox((s) => s.addCards);
  const board = useSandbox((s) => s.board);
  const activeZone = useSandbox((s) => s.activeZone);

  if (!cardId) return null;
  const card = cards.find((c) => c.instanceId === cardId);
  if (!card) return null;
  const isList = board.regions.find((region) => region.id === card.zone)?.kind === 'list' && activeZone === card.zone;
  const isField = board.regions.find((region) => region.id === card.zone)?.kind === 'slot' && activeZone !== card.zone;

  const act = (fn: () => void) => {
    setHeldCard(null);
    fn();
    onClose();
  };

  return (
    <div className="context-menu-backdrop" onClick={onClose}>
      <div className="context-menu" style={{ left: Math.max(0, Math.min(x, window.innerWidth - 220)), top: Math.max(0, Math.min(y, window.innerHeight - 360)) }} onClick={(e) => e.stopPropagation()}>
        <div className="context-menu-title">{card.name}</div>
        <button onClick={() => act(() => onViewDetail(cardId))}>查看描述…</button>
        <button onClick={() => setSubmenu(submenu === 'move' ? null : 'move')}>移动到… {submenu === 'move' ? '▾' : '▸'}</button>
        {submenu === 'move' && <div className="context-submenu">
          {board.regions.filter((region) => region.id !== card.zone).map((region) => (
            <button key={region.id} onClick={() => act(() => placeCard(cardId, region.id))}>{region.name}</button>
          ))}
          {card.zone !== 'deck' && <button onClick={() => act(() => placeCard(cardId, 'deck', 0))}>主卡组底部</button>}
        </div>}
        {isField && <>
        {card.defense && (
          <button onClick={() => act(() => toggleDefense(cardId))}>攻击表示</button>
        )}
        {!card.defense && (
          <button onClick={() => act(() => toggleDefense(cardId))}>守备表示</button>
        )}
        <button onClick={() => act(() => toggleFaceUp(cardId))}>
          {card.faceUp ? '变为里侧表示' : '变为表侧表示'}
        </button>
        <button onClick={() => act(() => onShowMaterials(card.zone))}>超量素材…</button>
        <button onClick={() => act(() => onCounter(cardId))}>设置指示物…</button>
        <button onClick={() => setSubmenu(submenu === 'marker' ? null : 'marker')}>卡片标记… {submenu === 'marker' ? '▾' : '▸'}</button>
        {submenu === 'marker' && <div className="marker-options">{MARKERS.map((marker) => {
          const selected = String(card.state.custom.markers ?? '').split(',').includes(marker.id);
          return <button key={marker.id} className={selected ? 'selected' : ''} title={marker.name} aria-label={`${selected ? '移除' : '添加'}${marker.name}标记`} aria-pressed={selected} onClick={() => toggleMarker(cardId, marker.id)}><span className="marker-badge" style={{ backgroundColor: marker.color ?? '#283f42' }}><img src={marker.url} alt="" /></span></button>;
        })}</div>}
        </>}
        {isList && card.zone === 'deck' && <button onClick={() => act(() => addCards([{
          cardId: card.cardId,
          originalCardId: card.originalCardId,
          altArtId: card.altArtId,
          name: card.name,
          imageUrl: card.imageUrl,
          customImageRef: card.customImageRef,
          fallbackText: card.fallbackText,
          description: card.description,
        }], 'deck', 1))}>复制卡片</button>}
        <button
          className="danger"
          onClick={() =>
            act(() => {
              selectCard(cardId);
              removeSelected();
            })
          }
        >
          删除卡片
        </button>
      </div>
    </div>
  );
}
