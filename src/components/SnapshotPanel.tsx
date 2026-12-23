import { useState } from 'react';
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
  const pruneNode = useSandbox((s) => s.pruneNode);
  const renameCombo = useSandbox((s) => s.renameCombo);
  const renameNode = useSandbox((s) => s.renameNode);
  const setNodeNote = useSandbox((s) => s.setNodeNote);
  const combo = combos.find((c) => c.id === activeComboId) ?? combos[0];
  const nodes = combo?.nodes ?? [];
  const currentNode = nodes.find((node) => node.id === combo?.currentNodeId);
  const previous = nodes.find((node) => node.id === currentNode?.parentId);
  const nextNodes = nodes.filter((node) => node.parentId === currentNode?.id);
  const comboName = useSandbox((s) => s.comboNameDraft);
  const setComboName = useSandbox((s) => s.setComboNameDraft);
  const [menu, setMenu] = useState<NodeMenuTarget | null>(null);

  const commitComboName = () => {
    if (!combo) return;
    if (comboName.trim()) renameCombo(combo.id, comboName);
    else setComboName(combo.name);
  };

  const handlePruneCurrent = () => {
    if (!combo || !currentNode) return;
    const message = currentNode.parentId
      ? `剪枝将删除当前节点「${currentNode.name || '未命名节点'}」及其所有后续分支，并返回上一步。确定继续？`
      : `当前节点是起点。剪枝将删除「${currentNode.name || '起点'}」及其所有后续节点，并清空当前盘面。确定继续？`;
    if (window.confirm(message)) pruneNode(combo.id, currentNode.id);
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
          onKeyDown={(e) => e.key === 'Enter' && commitComboName()}
          aria-label="展开名称"
          title="输入名称后按 Enter 重命名当前展开；也可在展开路线面板新建同名展开"
        />
        <span className="muted">（{nodes.length}）</span>
      </div>
      <div className="snapshot-navigation">
        <button disabled={!previous} onClick={() => previous && gotoNode(previous.id)}>◀ 上一步</button>
        {nextNodes.length <= 1 ? <button disabled={!nextNodes.length} onClick={() => nextNodes[0] && gotoNode(nextNodes[0].id)}>下一步 ▶</button> : (
          <select aria-label="选择下一步分支" value="" onChange={(e) => e.target.value && gotoNode(e.target.value)}>
            <option value="">选择下一步分支…</option>
            {nextNodes.map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
          </select>
        )}
      </div>
      <button className="snapshot-prune danger" onClick={handlePruneCurrent} disabled={!currentNode} title="删除当前节点及其所有后续分支">
        剪枝当前节点及后续
      </button>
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
