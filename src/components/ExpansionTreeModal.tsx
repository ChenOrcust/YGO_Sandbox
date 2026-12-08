import { useEffect, useMemo, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { SnapshotNode } from '../types';

const NODE_W = 150;
const NODE_H = 46;
const LEVEL_GAP = 205;
const ROW_GAP = 86;

interface PositionedNode {
  node: SnapshotNode;
  x: number;
  y: number;
  depth: number;
}

function layoutTree(nodes: SnapshotNode[]) {
  const children = new Map<string | null, SnapshotNode[]>();
  nodes.forEach((node) => {
    const key = node.parentId;
    const list = children.get(key) ?? [];
    list.push(node);
    children.set(key, list);
  });

  const positions = new Map<string, PositionedNode>();
  let row = 0;

  const place = (node: SnapshotNode, depth: number, guard: Set<string>): number => {
    if (positions.has(node.id) || guard.has(node.id)) return 0;
    guard.add(node.id);
    const kids = children.get(node.id) ?? [];
    const childRows = kids
      .map((child) => place(child, depth + 1, guard))
      .filter((value) => value > 0);
    const y = childRows.length > 0
      ? (childRows[0] + childRows[childRows.length - 1]) / 2
      : row++ * ROW_GAP + 50;
    positions.set(node.id, { node, x: depth * LEVEL_GAP + 90, y, depth });
    return y;
  };

  (children.get(null) ?? []).forEach((node) => place(node, 0, new Set()));
  nodes.forEach((node) => {
    if (!positions.has(node.id)) place(node, 0, new Set());
  });

  const list = Array.from(positions.values());
  const maxDepth = list.reduce((max, item) => Math.max(max, item.depth), 0);
  return {
    list,
    positions,
    width: Math.max(700, maxDepth * LEVEL_GAP + 240),
    height: Math.max(320, row * ROW_GAP + 110),
  };
}

function shortName(name: string, max = 12) {
  return name.length > max ? `${name.slice(0, max)}…` : name;
}

export interface ExpansionTreeModalProps {
  onClose: () => void;
}

export function ExpansionTreeModal({ onClose }: ExpansionTreeModalProps) {
  const combos = useSandbox((s) => s.combos);
  const activeComboId = useSandbox((s) => s.activeComboId);
  const switchCombo = useSandbox((s) => s.switchCombo);
  const gotoNode = useSandbox((s) => s.gotoNode);
  const branchFromNode = useSandbox((s) => s.branchFromNode);
  const pruneNode = useSandbox((s) => s.pruneNode);
  const combo = combos.find((c) => c.id === activeComboId) ?? combos[0];
  const [selectedId, setSelectedId] = useState<string | null>(combo?.currentNodeId ?? null);
  const [branchName, setBranchName] = useState('');
  const layout = useMemo(() => layoutTree(combo?.nodes ?? []), [combo?.nodes]);

  useEffect(() => {
    setSelectedId(combo?.currentNodeId ?? null);
    setBranchName('');
  }, [combo?.id, combo?.currentNodeId]);

  const selected = combo?.nodes.find((n) => n.id === selectedId) ?? null;

  const handleEnter = () => {
    if (!selectedId) return;
    gotoNode(selectedId);
    onClose();
  };

  const handleBranch = () => {
    if (!combo || !selectedId) return;
    const nodeId = branchFromNode(combo.id, selectedId, branchName);
    if (nodeId) {
      setSelectedId(nodeId);
      setBranchName('');
    }
  };

  const handlePrune = () => {
    if (!combo || !selectedId) return;
    if (!window.confirm(`删除「${selected?.name ?? '该节点'}」及其后续所有分支？`)) return;
    pruneNode(combo.id, selectedId);
    setSelectedId(null);
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tree-modal">
        <div className="modal-header">
          <div className="modal-title">展开树</div>
          <button onClick={onClose}>关闭</button>
        </div>

        <div className="tree-toolbar">
          <select
            value={combo?.id ?? ''}
            onChange={(e) => switchCombo(e.target.value)}
            aria-label="选择展开"
          >
            {combos.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <input
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            placeholder="新分支名称（可选）"
            aria-label="新分支名称"
          />
          <button onClick={handleBranch} disabled={!selected}>从这里新建枝</button>
          <button className="primary" onClick={handleEnter} disabled={!selected}>进入沙盘</button>
          <button className="danger" onClick={handlePrune} disabled={!selected}>修剪该节点及后续</button>
        </div>

        <div className="tree-canvas">
          {layout.list.length === 0 ? (
            <div className="muted empty">当前展开还没有节点。</div>
          ) : (
            <svg width={layout.width} height={layout.height} role="img" aria-label="展开树">
              {layout.list.map((item) => {
                if (!item.node.parentId) return null;
                const parent = layout.positions.get(item.node.parentId);
                if (!parent) return null;
                const x1 = parent.x + NODE_W / 2;
                const y1 = parent.y;
                const x2 = item.x - NODE_W / 2;
                const y2 = item.y;
                const mid = (x1 + x2) / 2;
                return (
                  <path
                    key={`line-${item.node.id}`}
                    d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`}
                    className="tree-link"
                  />
                );
              })}
              {layout.list.map((item) => {
                const isCurrent = item.node.id === combo?.currentNodeId;
                const isSelected = item.node.id === selectedId;
                return (
                  <g
                    key={item.node.id}
                    className={`tree-node ${isCurrent ? 'current' : ''} ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedId(item.node.id)}
                    onDoubleClick={() => {
                      setSelectedId(item.node.id);
                      gotoNode(item.node.id);
                      onClose();
                    }}
                  >
                    <rect
                      x={item.x - NODE_W / 2}
                      y={item.y - NODE_H / 2}
                      width={NODE_W}
                      height={NODE_H}
                      rx={7}
                    />
                    <text x={item.x} y={item.y - 5} textAnchor="middle">
                      {shortName(item.node.name)}
                    </text>
                    <text className="tree-node-sub" x={item.x} y={item.y + 12} textAnchor="middle">
                      {isCurrent ? '当前盘面' : `${item.node.cards.length} 张卡`}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
        <div className="hint">
          单击节点进行选择，双击节点直接进入该盘面。新建枝会从所选节点复制当前盘面，之后可继续摆卡并记录快照。
        </div>
      </div>
    </div>
  );
}
