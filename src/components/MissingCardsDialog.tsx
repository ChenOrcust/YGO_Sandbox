import { useEffect, useState } from 'react';
import { useSandbox } from '../store/useSandbox';

export interface MissingCardsDialogProps {
  passcodes: string[];
  onClose: () => void;
}

interface Row {
  passcode: string;
  name: string;
  description: string;
  imageUrl: string;
  instanceId: string;
}

export function MissingCardsDialog({ passcodes, onClose }: MissingCardsDialogProps) {
  const cards = useSandbox((s) => s.cards);
  const updateCardInfo = useSandbox((s) => s.updateCardInfo);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    if (passcodes.length === 0) return;
    const initial = passcodes.map((p) => {
      const inst = cards.find((c) => c.cardId === p);
      return {
        passcode: p,
        name: inst?.name === p ? '' : inst?.name ?? '',
        description: inst?.description ?? '',
        imageUrl: inst?.imageUrl ?? '',
        instanceId: inst?.instanceId ?? '',
      };
    });
    setRows(initial);
  }, [passcodes]);

  if (passcodes.length === 0) return null;

  const update = (passcode: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.passcode === passcode ? { ...r, ...patch } : r)));
  };

  const handleImage = (passcode: string, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update(passcode, { imageUrl: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    for (const row of rows) {
      if (row.instanceId) {
        updateCardInfo(row.instanceId, {
          name: row.name.trim() || row.passcode,
          description: row.description,
          imageUrl: row.imageUrl,
          customImageRef: undefined,
        });
      }
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="grid-modal" onClick={(e) => e.stopPropagation()} style={{ width: 760 }}>
        <div className="modal-header">
          <div className="modal-title">补充卡片信息 · {passcodes.length} 种</div>
          <button onClick={onClose}>关闭</button>
        </div>
        <div className="grid-hint">这些卡未查到信息（先行卡/DIY），填写名称和效果，也可上传卡图。</div>
        <div className="missing-list">
          {rows.map((row) => (
            <div key={row.passcode} className="missing-row">
              <div className="missing-row-head">卡密 {row.passcode}</div>
              <div className="missing-row-body">
                <div className="missing-thumb">
                  {row.imageUrl ? <img src={row.imageUrl} alt={row.name} /> : <span>无图</span>}
                  <label className="file-button">
                    上传
                    <input type="file" accept="image/*" hidden onChange={(e) => handleImage(row.passcode, e.target.files?.[0])} />
                  </label>
                </div>
                <div className="missing-fields">
                  <input
                    placeholder="卡名"
                    value={row.name}
                    onChange={(e) => update(row.passcode, { name: e.target.value })}
                  />
                  <textarea
                    placeholder="效果描述"
                    value={row.description}
                    onChange={(e) => update(row.passcode, { description: e.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="modal-actions">
          <button onClick={onClose}>取消</button>
          <button className="primary" onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>
  );
}
