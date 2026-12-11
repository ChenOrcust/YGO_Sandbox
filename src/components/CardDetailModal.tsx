import { useEffect, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import { useCardImage } from '../utils/useCardImage';

export interface CardDetailModalProps {
  cardId: string | null;
  onClose: () => void;
  create?: boolean;
}

export function CardDetailModal({ cardId, onClose, create = false }: CardDetailModalProps) {
  const cards = useSandbox((s) => s.cards);
  const updateCardInfo = useSandbox((s) => s.updateCardInfo);
  const addCard = useSandbox((s) => s.addCard);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    if (create) {
      setName('');
      setDescription('');
      setImageUrl('');
      return;
    }
    if (!cardId) return;
    const card = cards.find((c) => c.instanceId === cardId);
    if (card) {
      setName(card.name);
      setDescription(card.description);
      setImageUrl(card.imageUrl);
    }
  }, [cardId, create]);

  const card = cards.find((c) => c.instanceId === cardId);
  const { url: displayImageUrl, failed: displayImageFailed } = useCardImage(
    card ? { ...card, imageUrl } : null,
  );

  if (!create && !card) return null;

  const handleImageFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (create) {
      const cardName = name.trim() || '新卡片';
      addCard({ name: cardName, fallbackText: cardName, description, imageUrl, zone: 'deck' });
      onClose();
      return;
    }
    if (!cardId || !card) return;
    updateCardInfo(cardId, {
      name,
      description,
      imageUrl,
      customImageRef: imageUrl ? card.customImageRef : undefined,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="detail-left">
          <div className="detail-card-image">
            {(create ? imageUrl : displayImageUrl && !displayImageFailed ? displayImageUrl : '') ? (
              <img src={create ? imageUrl : displayImageUrl ?? ''} alt={name} />
            ) : (
              <div className="detail-placeholder">{name || '无卡图'}</div>
            )}
          </div>
          <label className="file-button detail-upload">
            替换卡图
            <input type="file" accept="image/*" hidden onChange={(e) => handleImageFile(e.target.files?.[0])} />
          </label>
          {imageUrl && (
            <button onClick={() => setImageUrl('')}>清除卡图</button>
          )}
        </div>
        <div className="detail-right">
          <div className="detail-field">
            <label>卡名</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="detail-field">
            <label>效果描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="输入效果文本 / 基本属性…"
            />
          </div>
          {card && <div className="detail-field">
            <label>卡组卡密</label>
            <input value={card.cardId} readOnly />
          </div>}
          {card?.originalCardId && card.originalCardId !== card.cardId && (
            <div className="detail-field">
              <label>原版卡密</label>
              <input value={card.originalCardId} readOnly />
            </div>
          )}
          <div className="modal-actions">
            <button onClick={onClose}>取消</button>
            <button className="primary" onClick={handleSave}>保存</button>
          </div>
        </div>
      </div>
    </div>
  );
}
