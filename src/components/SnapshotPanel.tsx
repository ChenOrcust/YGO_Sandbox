import { useSandbox } from '../store/useSandbox';
import type { SnapshotNode } from '../types';

function indentOf(parentId: string | null, nodes: SnapshotNode[]): number {
  let level = 0;
  let cursor = parentId;
  while (cursor) {
    level += 1;
    cursor = nodes.find((n) => n.id === cursor)?.parentId ?? null;
  }
  return level;
}

export function SnapshotPanel() {
  const combos = useSandbox((s) => s.combos);
  const activeComboId = useSandbox((s) => s.activeComboId);
  const gotoNode = useSandbox((s) => s.gotoNode);
  const combo = combos.find((c) => c.id === activeComboId) ?? combos[0];
  const nodes = combo?.nodes ?? [];

  return (
    <aside className="snapshots">
      <div className="snapshots-title">
        {combo?.name ?? '未选择展开'}（{nodes.length}）
      </div>
      {nodes.length === 0 ? (
        <div className="muted empty">这个展开还没有节点。摆好卡后点「记录快照」。</div>
      ) : (
        <ul className="node-list">
          {nodes.map((node) => (
            <li key={node.id}>
              <button
                className={`node-item ${node.id === combo?.currentNodeId ? 'active' : ''}`}
                style={{ marginLeft: indentOf(node.parentId, nodes) * 14 }}
                onClick={() => gotoNode(node.id)}
                title={node.note}
              >
                {node.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="hint">
        点击节点即可进入该盘面。从该节点继续摆卡并「记录快照」，就会派生一条新分支。
      </div>
    </aside>
  );
}
