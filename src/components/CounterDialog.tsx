import { useState } from 'react';
import { useSandbox } from '../store/useSandbox';

export interface CounterDialogProps {
  cardId: string | null;
  onClose: () => void;
}

export function CounterDialog({ cardId, onClose }: CounterDialogProps) {
  const cards = useSandbox((s) => s.cards);
  const setCounter = useSandbox((s) => s.setCounter);
  const [amount, setAmount] = useState(1);

  if (!cardId) return null;
  const card = cards.find((c) => c.instanceId === cardId);
  if (!card) return null;

  const apply = (delta: number) => {
    const next = Math.max(0, card.state.counters + delta * amount);
    setCounter(cardId, next);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="small-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">指示物 · {card.name}</div>
        <div className="modal-section">
          <div className="modal-label">当前数量：{card.state.counters}</div>
          <div className="counter-input-row">
            <button onClick={() => setAmount((a) => Math.max(1, a - 1))}>−</button>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
            />
            <button onClick={() => setAmount((a) => a + 1)}>＋</button>
          </div>
        </div>
        <div className="modal-actions">
          <button onClick={onClose}>取消</button>
          <button onClick={() => apply(-1)}>去除</button>
          <button className="primary" onClick={() => apply(1)}>放置</button>
        </div>
      </div>
    </div>
  );
}
