import { useRef, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { SandboxFile } from '../types';

async function writeJson(data: unknown, name: string) {
  if (window.sandboxAPI) {
    await window.sandboxAPI.saveJson(data, name);
    return;
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export interface ToolbarProps {
  onMissingCards: (passcodes: string[]) => void;
  onOpenTree: () => void;
}

export function Toolbar({ onMissingCards, onOpenTree }: ToolbarProps) {
  const [cardName, setCardName] = useState('');
  const [snapshotName, setSnapshotName] = useState('');
  const [comboName, setComboName] = useState('');
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const addCard = useSandbox((s) => s.addCard);
  const importDeck = useSandbox((s) => s.importDeck);
  const addSnapshot = useSandbox((s) => s.addSnapshot);
  const counterMode = useSandbox((s) => s.counterMode);
  const setCounterMode = useSandbox((s) => s.setCounterMode);
  const toFile = useSandbox((s) => s.toFile);
  const loadFile = useSandbox((s) => s.loadFile);
  const clearBoard = useSandbox((s) => s.clearBoard);
  const clearAll = useSandbox((s) => s.clearAll);
  const title = useSandbox((s) => s.title);
  const combos = useSandbox((s) => s.combos);
  const activeComboId = useSandbox((s) => s.activeComboId);
  const createCombo = useSandbox((s) => s.createCombo);
  const renameCombo = useSandbox((s) => s.renameCombo);
  const switchCombo = useSandbox((s) => s.switchCombo);
  const deleteCombo = useSandbox((s) => s.deleteCombo);

  const handleAddTextCard = () => {
    const name = cardName.trim() || '新卡片';
    for (let i = 0; i < count; i += 1) {
      addCard({ name, fallbackText: name, zone: 'deck' });
    }
    setCardName('');
  };

  const handleImageCard = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const name = file.name.replace(/\.[^.]+$/, '');
      for (let i = 0; i < count; i += 1) {
        addCard({ name, imageUrl: String(reader.result), fallbackText: name, zone: 'deck' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    addSnapshot(snapshotName);
    setSnapshotName('');
  };

  const handleCreateCombo = () => {
    createCombo(comboName);
    setComboName('');
  };

  const handleRenameCombo = () => {
    if (!activeComboId || !comboName.trim()) return;
    renameCombo(activeComboId, comboName);
    setComboName('');
  };

  const handleDeleteCombo = () => {
    if (!activeComboId || combos.length <= 1) return;
    const current = combos.find((c) => c.id === activeComboId);
    if (!window.confirm(`删除展开「${current?.name ?? ''}」及其全部节点？`)) return;
    deleteCombo(activeComboId);
  };

  const handleClearBoard = () => {
    if (!window.confirm('清空台面？所有卡会回到卡组/额外卡组并恢复初始状态。')) return;
    clearBoard();
  };

  const handleClearAll = () => {
    if (!window.confirm('清空所有卡？导入的卡组和卡片资料也会被删除。')) return;
    clearAll();
  };

  const handleExport = async () => {
    await writeJson(toFile(), `${title || 'sandbox'}.json`);
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      loadFile(JSON.parse(text) as SandboxFile);
    } catch (err) {
      alert(`导入失败：${String(err)}`);
    }
  };

  const handleYdk = async (text: string) => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const result = await importDeck(text);
      alert(`导入完成：主卡 ${result.main} 张，额外 ${result.extra} 张`);
      if (result.missing.length > 0) onMissingCards(result.missing);
    } catch (err) {
      alert(`YDK 导入失败：${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="toolbar">
      <div className="toolbar-group">
        <strong>Card Sandbox</strong>
        <span className="muted">{title}</span>
      </div>
      <div className="toolbar-group">
        <input
          value={cardName}
          onChange={(e) => setCardName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddTextCard()}
          placeholder="卡名"
          aria-label="新卡片名称"
        />
        <input
          type="number"
          min={1}
          value={count}
          onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
          title="添加数量"
          aria-label="添加数量"
          style={{ width: 52 }}
        />
        <button onClick={handleAddTextCard}>添加文字卡</button>
        <button onClick={() => fileRef.current?.click()}>添加图片卡</button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => handleImageCard(e.target.files?.[0])}
        />
      </div>
      <div className="toolbar-group">
        <label className="file-button">
          {busy ? '导入中…' : '导入 YDK'}
          <input
            type="file"
            accept=".ydk,text/plain"
            hidden
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) await handleYdk(await file.text());
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <div className="toolbar-group">
        <button
          className={counterMode ? 'active' : ''}
          onClick={() => setCounterMode(!counterMode)}
          title="开启后点击场上卡片放置/去除指示物"
        >
          指示物{counterMode ? '（开启）' : ''}
        </button>
      </div>
      <div className="toolbar-group">
        <input
          value={snapshotName}
          onChange={(e) => setSnapshotName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          placeholder="快照名称"
          aria-label="快照名称"
        />
        <button onClick={handleSave}>记录快照</button>
      </div>
      <div className="toolbar-group">
        <select
          value={activeComboId ?? ''}
          onChange={(e) => switchCombo(e.target.value)}
          title="当前展开"
          aria-label="当前展开"
        >
          {combos.map((combo) => (
            <option key={combo.id} value={combo.id}>
              {combo.name}
            </option>
          ))}
        </select>
        <input
          value={comboName}
          onChange={(e) => setComboName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreateCombo()}
          placeholder="展开名称"
          aria-label="展开名称"
        />
        <button onClick={handleCreateCombo}>新建展开</button>
        <button onClick={handleRenameCombo} disabled={!activeComboId || !comboName.trim()}>重命名</button>
        <button className="danger" onClick={handleDeleteCombo} disabled={combos.length <= 1}>删除展开</button>
        <button onClick={onOpenTree}>展开树</button>
      </div>
      <div className="toolbar-group">
        <button onClick={handleExport}>保存沙盘</button>
        <label className="file-button">
          打开沙盘
          <input type="file" accept="application/json,.json" hidden onChange={(e) => handleImport(e.target.files?.[0])} />
        </label>
        <button onClick={handleClearBoard}>清空台面</button>
        <button className="danger" onClick={handleClearAll}>清空所有卡</button>
      </div>
    </div>
  );
}
