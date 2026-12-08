import { cardsInZone, useSandbox } from '../store/useSandbox';

export interface CardContextMenuProps {
  cardId: string | null;
  x: number;
  y: number;
  onClose: () => void;
  onShowMaterials: (zone: string) => void;
  onViewDetail: (id: string) => void;
}

export function CardContextMenu({ cardId, x, y, onClose, onShowMaterials, onViewDetail }: CardContextMenuProps) {
  const cards = useSandbox((s) => s.cards);
  const toggleFaceUp = useSandbox((s) => s.toggleFaceUp);
  const toggleDefense = useSandbox((s) => s.toggleDefense);
  const removeSelected = useSandbox((s) => s.removeSelected);
  const selectCard = useSandbox((s) => s.selectCard);
  const setCounterMode = useSandbox((s) => s.setCounterMode);
  const setHeldCard = useSandbox((s) => s.setHeldCard);

  if (!cardId) return null;
  const card = cards.find((c) => c.instanceId === cardId);
  if (!card) return null;

  const stack = cardsInZone(cards, card.zone);
  const isLayered = stack.length > 1;

  const act = (fn: () => void) => {
    setHeldCard(null);
    fn();
    onClose();
  };

  return (
    <div className="context-menu-backdrop" onClick={onClose}>
      <div className="context-menu" style={{ left: x, top: y }} onClick={(e) => e.stopPropagation()}>
        <div className="context-menu-title">{card.name}</div>
        <button onClick={() => act(() => onViewDetail(cardId))}>查看描述…</button>
        {card.defense && (
          <button onClick={() => act(() => toggleDefense(cardId))}>攻击表示</button>
        )}
        {!card.defense && (
          <button onClick={() => act(() => toggleDefense(cardId))}>守备表示</button>
        )}
        <button onClick={() => act(() => toggleFaceUp(cardId))}>
          {card.faceUp ? '变为里侧表示' : '变为表侧表示'}
        </button>
        {isLayered && (
          <button onClick={() => act(() => onShowMaterials(card.zone))}>超量素材…</button>
        )}
        <button onClick={() => act(() => setCounterMode(true))}>设置指示物…</button>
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
