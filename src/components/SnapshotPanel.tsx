import { useEffect, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import { NodeMenu } from './NodeMenu';

interface NodeMenuTarget {
  id: string;
  x: number;
  y: number;
}

export function SnapshotPanel() {
  const combos = useSandbox((s) => s.combos);
  const activeComboId = useSandbox((s) => s.activeComboId);
  const gotoNode = useSandbox((s) => s.gotoNode);
  const renameCombo = useSandbox((s) => s.renameCombo);
  const renameNode = useSandbox((s) => s.renameNode);
  const setNodeNote = useSandbox((s) => s.setNodeNote);
  const combo = combos.find((c) => c.id === activeComboId) ?? combos[0];
  const nodes = combo?.nodes ?? [];
  const [comboName, setComboName] = useState(combo?.name ?? '');
  const [menu, setMenu] = useState<NodeMenuTarget | null>(null);

  useEffect(() => {
    setComboName(combo?.name ?? '');
    setMenu(null);
  }, [combo?.id, combo?.name]);

  const commitComboName = () => {
    if (!combo) return;
    if (comboName.trim()) renameCombo(combo.id, comboName);
    else setComboName(combo.name);
  };

  const menuNode = menu ? nodes.find((n) => n.id === menu.id) ?? null : null;
  const closeMenu = () => {
    if (menuNode && !menuNode.name.trim()) renameNode(menuNode.id, '未命名节点');
    setMenu(null);
  };

  return (
    <aside className="snapshots">
      <div className="snapshots-title">
        <input
          className="combo-name-input"
          value={comboName}
          onChange={(e) => setComboName(e.target.value)}
          onBlur={commitComboName}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          aria-label="展开名称"
          title="点击可修改展开名称"
        />
        <span className="muted">（{nodes.length}）</span>
      </div>
      {nodes.length === 0 ? (
        <div className="muted empty">这个展开还没有节点。摆好卡后点「记录快照」。</div>
      ) : (
        <ul className="node-list">
          {nodes.map((node) => (
            <li
              key={node.id}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu({ id: node.id, x: e.clientX, y: e.clientY });
              }}
              title={node.note || '右键可重命名或添加备注'}
            >
              <button
                className={`node-item ${node.id === combo?.currentNodeId ? 'active' : ''}`}
                onClick={() => gotoNode(node.id)}
              >
                {node.name || '未命名节点'}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="hint">
        点击节点进入该盘面；右键节点可重命名或添加备注。
      </div>
      {menu && menuNode && (
        <NodeMenu
          x={menu.x}
          y={menu.y}
          name={menuNode.name}
          note={menuNode.note ?? ''}
          onNameChange={(name) => renameNode(menuNode.id, name)}
          onNoteChange={(note) => setNodeNote(menuNode.id, note)}
          onClose={closeMenu}
        />
      )}
    </aside>
  );
}
