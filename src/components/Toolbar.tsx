import { useEffect, useRef, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { SandboxFile } from '../types';
import { parseYdk } from '../utils/ydk';

export interface ToolbarProps {
  onMissingCards: (passcodes: string[]) => void;
  onOpenTree: () => void;
  onNew: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onOpen: () => void;
  onOpenSettings: () => void;
  onOpenCardSearch: () => void;
  onCreateCard: () => void;
  onPrepareDeckImport: () => Promise<boolean>;
  onDeckImported: () => void;
  onSandboxImported: () => void;
}

type MenuKey = 'file' | 'edit' | 'combo' | 'view';

const MENU_LABELS: Record<MenuKey, string> = {
  file: '文件',
  edit: '编辑',
  combo: '展开',
  view: '视图',
};

export function Toolbar({
  onMissingCards,
  onOpenTree,
  onNew,
  onSave,
  onSaveAs,
  onOpen,
  onOpenSettings,
  onOpenCardSearch,
  onCreateCard,
  onPrepareDeckImport,
  onDeckImported,
  onSandboxImported,
}: ToolbarProps) {
  const [busy, setBusy] = useState(false);
  const [ydkTextOpen, setYdkTextOpen] = useState(false);
  const [ydkText, setYdkText] = useState('');
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const ydkRef = useRef<HTMLInputElement>(null);
  const openFileRef = useRef<HTMLInputElement>(null);
  const snapshotInputRef = useRef<HTMLInputElement>(null);
  const comboInputRef = useRef<HTMLInputElement>(null);

  const importDeck = useSandbox((s) => s.importDeck);
  const addSnapshot = useSandbox((s) => s.addSnapshot);
  const loadFile = useSandbox((s) => s.loadFile);
  const setFilePath = useSandbox((s) => s.setFilePath);
  const setTitle = useSandbox((s) => s.setTitle);
  const clearBoard = useSandbox((s) => s.clearBoard);
  const clearAll = useSandbox((s) => s.clearAll);
  const title = useSandbox((s) => s.title);
  const filePath = useSandbox((s) => s.filePath);
  const combos = useSandbox((s) => s.combos);
  const activeComboId = useSandbox((s) => s.activeComboId);
  const activeCombo = combos.find((combo) => combo.id === activeComboId) ?? null;
  const comboName = useSandbox((s) => s.comboNameDraft);
  const setComboName = useSandbox((s) => s.setComboNameDraft);
  const createCombo = useSandbox((s) => s.createCombo);
  const renameCombo = useSandbox((s) => s.renameCombo);
  const switchCombo = useSandbox((s) => s.switchCombo);
  const deleteCombo = useSandbox((s) => s.deleteCombo);
  const snapshotName = useSandbox((s) => s.snapshotName);
  const setSnapshotName = useSandbox((s) => s.setSnapshotName);
  const undoStack = useSandbox((s) => s.undoStack);
  const undo = useSandbox((s) => s.undo);
  const drawCards = useSandbox((s) => s.drawCards);
  const shuffleDeck = useSandbox((s) => s.shuffleDeck);
  const restoreDeckOrder = useSandbox((s) => s.restoreDeckOrder);
  const createToken = useSandbox((s) => s.createToken);
  const deckCount = useSandbox((s) => s.cards.filter((card) => card.zone === 'deck').length);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const runMenuAction = (action: () => void) => () => {
    setOpenMenu(null);
    action();
  };

  const focusComboInput = () =>
    runMenuAction(() => {
      comboInputRef.current?.focus();
      comboInputRef.current?.select();
    });

  const handleSnapshot = () => {
    addSnapshot(snapshotName);
    setSnapshotName('');
  };

  const handleCreateCombo = () => {
    const requested = comboName.trim();
    const base = !requested || requested === activeCombo?.name ? '新展开' : requested;
    let name = base;
    let suffix = 2;
    while (combos.some((combo) => combo.name === name)) name = `${base} ${suffix++}`;
    createCombo(name);
    requestAnimationFrame(() => {
      comboInputRef.current?.focus();
      comboInputRef.current?.select();
    });
  };

  const handleRenameCombo = () => {
    const nextName = comboName.trim();
    if (!activeComboId || !nextName || nextName === activeCombo?.name) return;
    renameCombo(activeComboId, nextName);
  };

  const handleDeleteCombo = () => {
    if (!activeComboId || combos.length <= 1) return;
    const current = combos.find((c) => c.id === activeComboId);
    if (!window.confirm(`删除展开「${current?.name ?? ''}」及其全部节点？`)) return;
    deleteCombo(activeComboId);
  };

  const canRenameCombo = Boolean(
    activeComboId && comboName.trim() && comboName.trim() !== activeCombo?.name,
  );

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
      onSandboxImported();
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
      const parsed = parseYdk(text);
      if (!parsed.main.length && !parsed.extra.length && !parsed.side.length) throw new Error('未找到有效的卡片密码，请检查 YDK 内容。');
      if (!await onPrepareDeckImport()) return;
      const result = await importDeck(text);
      onDeckImported();
      alert(`导入完成，已替换卡组并新建空白展开：主卡 ${result.main} 张，额外 ${result.extra} 张，副卡 ${result.side} 张`);
      if (result.missing.length > 0) onMissingCards(result.missing);
      setYdkTextOpen(false);
      setYdkText('');
    } catch (err) {
      alert(`YDK 导入失败：${String(err)}`);
    } finally {
      setBusy(false);
      window.focus();
      requestAnimationFrame(() => comboInputRef.current?.focus());
    }
  };

  const renderMenu = (key: MenuKey) => {
    if (openMenu !== key) return null;

    return (
      <div className="menu-dropdown" role="menu">
        {key === 'file' && (
          <>
            <button className="menu-item" onClick={runMenuAction(() => { onNew(); requestAnimationFrame(() => { window.focus(); comboInputRef.current?.focus(); comboInputRef.current?.select(); }); })} role="menuitem">
              新建沙盘
            </button>
            <button className="menu-item" onClick={runMenuAction(handleOpenClick)} role="menuitem">
              打开沙盘
              {!window.sandboxAPI?.openJson && <span className="menu-shortcut">浏览器</span>}
            </button>
            <div className="menu-separator" />
            <button className="menu-item primary-text" onClick={runMenuAction(onSave)} role="menuitem">
              保存沙盘
              <span className="menu-shortcut">Ctrl+S</span>
            </button>
            <button className="menu-item" onClick={runMenuAction(onSaveAs)} role="menuitem">
              另存沙盘
            </button>
            <div className="menu-separator" />
            <button
              className="menu-item"
              onClick={runMenuAction(() => ydkRef.current?.click())}
              disabled={busy}
              role="menuitem"
            >
              {busy ? '导入中…' : '导入 YDK 文件'}
            </button>
            <button className="menu-item" onClick={runMenuAction(() => setYdkTextOpen(true))} disabled={busy} role="menuitem">
              粘贴 YDK 文本
            </button>
            {!window.sandboxAPI?.openJson && (
              <button
                className="menu-item"
                onClick={runMenuAction(() => openFileRef.current?.click())}
                role="menuitem"
              >
                导入 JSON
              </button>
            )}
          </>
        )}

        {key === 'edit' && (
          <>
            <button
              className="menu-item"
              onClick={runMenuAction(undo)}
              disabled={undoStack.length === 0}
              role="menuitem"
            >
              撤销
              <span className="menu-shortcut">Ctrl+Z</span>
            </button>
            <div className="menu-separator" />
            <button className="menu-item" onClick={runMenuAction(handleClearBoard)} role="menuitem">
              清空台面
            </button>
            <button className="menu-item danger-text" onClick={runMenuAction(handleClearAll)} role="menuitem">
              清空所有卡
            </button>
          </>
        )}

        {key === 'combo' && (
          <>
            <button className="menu-item" onClick={runMenuAction(handleCreateCombo)} role="menuitem">
              新建展开
            </button>
            <button
              className="menu-item"
              onClick={focusComboInput}
              disabled={!activeComboId}
              role="menuitem"
            >
              重命名当前展开
            </button>
            <button className="menu-item" onClick={runMenuAction(onOpenTree)} role="menuitem">
              展开树
            </button>
            <div className="menu-separator" />
            <button
              className="menu-item danger-text"
              onClick={runMenuAction(handleDeleteCombo)}
              disabled={combos.length <= 1}
              role="menuitem"
            >
              删除当前展开
            </button>
          </>
        )}

        {key === 'view' && (
          <>
            <button className="menu-item" onClick={runMenuAction(onOpenSettings)} role="menuitem">
              界面与卡图设置
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="menu-bar" ref={menuRef}>
        <div className="menu-brand">
          <strong>YGO Combo Sandbox</strong>
        </div>
        <div className="menu-tabs">
          {(Object.keys(MENU_LABELS) as MenuKey[]).map((key) => (
            <div className="menu-tab-wrap" key={key}>
              <button
                className={`menu-tab ${openMenu === key ? 'open' : ''}`}
                onClick={() => setOpenMenu(openMenu === key ? null : key)}
                onMouseEnter={() => openMenu && setOpenMenu(key)}
                aria-haspopup="menu"
                aria-expanded={openMenu === key}
              >
                {MENU_LABELS[key]}
              </button>
              {renderMenu(key)}
            </div>
          ))}
        </div>
        <span className="menu-title" title={filePath ?? '当前为临时沙盘'}>
          {title}
        </span>
      </div>

      {ydkTextOpen && (
        <div className="modal-backdrop" onClick={() => !busy && setYdkTextOpen(false)}>
          <div className="small-modal ydk-text-modal" role="dialog" aria-modal="true" aria-labelledby="ydk-text-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title" id="ydk-text-title">粘贴 YDK 文本</div>
            <p className="modal-hint">粘贴包含 #main、#extra 和 !side 的卡组内容。导入后将替换当前卡组。</p>
            <textarea autoFocus aria-label="YDK 文本内容" value={ydkText} onChange={(e) => setYdkText(e.target.value)} placeholder={'#main\n卡片密码\n#extra\n!side'} disabled={busy} />
            <div className="modal-actions">
              <button onClick={() => setYdkTextOpen(false)} disabled={busy}>取消</button>
              <button className="primary" onClick={() => void handleYdk(ydkText)} disabled={busy || !ydkText.trim()}>{busy ? '导入中…' : '解析并导入'}</button>
            </div>
          </div>
        </div>
      )}
      <div className="toolbar">
        <section className="tool-panel panel-cards">
          <div className="tool-panel-title">卡片库</div>
          <div className="tool-panel-body">
            <button className="primary" onClick={onOpenCardSearch}>检索卡片</button>
            <button onClick={onCreateCard}>自定义</button>
            <button onClick={createToken} title="创建后点击场地区域放置；右键取消拿起">衍生物</button>
          </div>
        </section>

        <section className="tool-panel panel-board">
          <div className="tool-panel-title">台面操作</div>
          <div className="tool-panel-body">
            <button className="accent" onClick={undo} disabled={undoStack.length === 0} title="Ctrl+Z">
              撤销
            </button>
            <button onClick={handleClearBoard}>清空台面</button>
          </div>
        </section>

        <section className="tool-panel panel-deck">
          <div className="tool-panel-title">卡组操作 · {deckCount}</div>
          <div className="tool-panel-body">
            <button onClick={shuffleDeck} disabled={deckCount < 2}>洗牌</button>
            <button onClick={() => drawCards(1)} disabled={!deckCount}>抽 1 张</button>
            <button onClick={() => drawCards(5)} disabled={!deckCount} title="不足五张时抽取剩余卡片">抽 5 张</button>
            <button onClick={restoreDeckOrder} disabled={deckCount < 2} title="按导入或加入卡组时的顺序排列当前主卡组中的卡，不移动其他区域的卡">恢复排序</button>
          </div>
        </section>

        <section className="tool-panel panel-snapshot">
          <div className="tool-panel-title">快照</div>
          <div className="tool-panel-body">
            <input
              ref={snapshotInputRef}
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
        </section>

        <section className="tool-panel panel-combo">
          <div className="tool-panel-title">展开路线</div>
          <div className="tool-panel-body">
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
              ref={comboInputRef}
              value={comboName}
              onChange={(e) => setComboName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateCombo()}
              placeholder="展开名称"
              aria-label="展开名称"
            />
            <button className="primary" onClick={handleCreateCombo}>新建</button>
            <button onClick={handleRenameCombo} disabled={!canRenameCombo}>
              重命名
            </button>
            <button onClick={onOpenTree}>展开树</button>
            <button className="danger" onClick={handleDeleteCombo} disabled={combos.length <= 1}>
              删除
            </button>
          </div>
        </section>

        <input
          ref={ydkRef}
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
      </div>
    </>
  );
}
