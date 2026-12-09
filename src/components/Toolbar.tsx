import { useRef, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { SandboxFile } from '../types';

export interface ToolbarProps {
  onMissingCards: (passcodes: string[]) => void;
  onOpenTree: () => void;
  onNew: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onOpen: () => void;
  onOpenSettings: () => void;
}

export function Toolbar({
  onMissingCards,
  onOpenTree,
  onNew,
  onSave,
  onSaveAs,
  onOpen,
  onOpenSettings,
}: ToolbarProps) {
  const [cardName, setCardName] = useState('');
  const [comboName, setComboName] = useState('');
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(1);
  const imageRef = useRef<HTMLInputElement>(null);
  const openFileRef = useRef<HTMLInputElement>(null);

  const addCard = useSandbox((s) => s.addCard);
  const importDeck = useSandbox((s) => s.importDeck);
  const addSnapshot = useSandbox((s) => s.addSnapshot);
  const counterMode = useSandbox((s) => s.counterMode);
  const setCounterMode = useSandbox((s) => s.setCounterMode);
  const loadFile = useSandbox((s) => s.loadFile);
  const setFilePath = useSandbox((s) => s.setFilePath);
  const setTitle = useSandbox((s) => s.setTitle);
  const clearBoard = useSandbox((s) => s.clearBoard);
  const clearAll = useSandbox((s) => s.clearAll);
  const title = useSandbox((s) => s.title);
  const filePath = useSandbox((s) => s.filePath);
  const combos = useSandbox((s) => s.combos);
  const activeComboId = useSandbox((s) => s.activeComboId);
  const createCombo = useSandbox((s) => s.createCombo);
  const renameCombo = useSandbox((s) => s.renameCombo);
  const switchCombo = useSandbox((s) => s.switchCombo);
  const deleteCombo = useSandbox((s) => s.deleteCombo);
  const snapshotName = useSandbox((s) => s.snapshotName);
  const setSnapshotName = useSandbox((s) => s.setSnapshotName);
  const undoStack = useSandbox((s) => s.undoStack);
  const undo = useSandbox((s) => s.undo);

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

  const handleSnapshot = () => {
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

  const handleOpenClick = () => {
    if (window.sandboxAPI?.openJson) onOpen();
    else openFileRef.current?.click();
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    try {
      loadFile(JSON.parse(await file.text()) as SandboxFile);
      const nextTitle = file.name.replace(/\.(json|zip)$/i, '').trim();
      if (nextTitle) setTitle(nextTitle);
      setFilePath(null);
    } catch (err) {
      alert(`导入失败：${String(err)}`);
    }
  };

  const handleYdk = async (text: string) => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const result = await importDeck(text);
      alert(`导入完成，已替换当前卡组：主卡 ${result.main} 张，额外 ${result.extra} 张`);
      if (result.missing.length > 0) onMissingCards(result.missing);
    } catch (err) {
      alert(`YDK 导入失败：${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="toolbar">
      <div className="toolbar-group brand">
        <strong>YGO Combo Sandbox</strong>
        <span className="muted" title={filePath ?? '当前为临时沙盘'}>
          {title}
        </span>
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
        <button onClick={() => imageRef.current?.click()}>添加图片卡</button>
        <input
          ref={imageRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => handleImageCard(e.target.files?.[0])}
        />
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
        <button className="accent" onClick={undo} disabled={undoStack.length === 0} title="Ctrl+Z">
          撤销
        </button>
        <button onClick={handleClearBoard}>清空台面</button>
      </div>

      <div className="toolbar-group">
        <input
          value={snapshotName}
          onChange={(e) => setSnapshotName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSnapshot()}
          placeholder="快照名称"
          aria-label="快照名称"
        />
        <button className="primary" onClick={handleSnapshot} title="Ctrl+Shift+S">
          记录快照
        </button>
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
        <button className="primary" onClick={handleCreateCombo}>新建展开</button>
        <button onClick={handleRenameCombo} disabled={!activeComboId || !comboName.trim()}>
          重命名
        </button>
        <button onClick={onOpenTree}>展开树</button>
        <button
          className="danger"
          onClick={handleDeleteCombo}
          disabled={combos.length <= 1}
        >
          删除展开
        </button>
      </div>

      <div className="toolbar-group">
        <button onClick={onNew} title="清空当前沙盘并开始新的未命名沙盘">新建沙盘</button>
        <button className="accent" onClick={onSave} title="Ctrl+S">
          保存沙盘
        </button>
        <button onClick={onSaveAs} title="保存为新的 JSON 文件，原文件不受影响">另存沙盘</button>
        <button onClick={handleOpenClick}>打开沙盘</button>
        <button onClick={onOpenSettings}>卡图设置</button>
        <input
          ref={openFileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            void handleImport(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button className="danger" onClick={handleClearAll}>清空所有卡</button>
      </div>
    </div>
  );
}
