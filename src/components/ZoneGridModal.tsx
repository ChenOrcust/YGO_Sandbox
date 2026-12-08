import { cardsInZone, useSandbox } from '../store/useSandbox';
import type { CardInstance } from '../types';
import { useCardImage } from '../utils/useCardImage';

export interface ZoneGridModalProps {
  onViewDetail: (id: string) => void;
}

function CardThumb({
  card,
  onClick,
  onContext,
}: {
  card: CardInstance;
  onClick: () => void;
  onContext: () => void;
}) {
  const { url, failed } = useCardImage(card);

  return (
    <button
      className="thumb"
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onContext();
      }}
      title={`${card.name}（左键拿起 / 右键查看描述）`}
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
  const shiftStack = useSandbox((s) => s.shiftStack);

  if (!activeZone) return null;

  const region = board.regions.find((r) => r.id === activeZone);
  const list = cardsInZone(cards, activeZone).slice().reverse();

  return (
    <div className="modal-backdrop" onClick={() => setActiveZone(null)}>
      <div className="grid-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{region?.name ?? activeZone} · {list.length} 张</div>
          <button onClick={() => setActiveZone(null)}>关闭</button>
        </div>
        <div className="grid-hint">左键拿起卡片放到场上；右键查看/编辑卡描述。</div>
        {list.length === 0 ? (
          <div className="muted empty">该区域暂无卡片。</div>
        ) : (
          <div className="card-grid">
            {list.map((card, index) => (
              <div key={card.instanceId} className="grid-cell">
                <CardThumb
                  card={card}
                  onClick={() => {
                    setHeldCard(card.instanceId);
                    setActiveZone(null);
                  }}
                  onContext={() => onViewDetail(card.instanceId)}
                />
                <div className="grid-controls">
                  <span className="stack-badge">#{index + 1}</span>
                  <button title="上移一层" disabled={index === 0} onClick={() => shiftStack(card.instanceId, 1)}>↑</button>
                  <button title="下移一层" disabled={index === list.length - 1} onClick={() => shiftStack(card.instanceId, -1)}>↓</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
