import { useEffect, useMemo, useState } from 'react';
import { YUGIOH_BOARD } from '../presets/yugioh';
import { cardsInZone, useSandbox } from '../store/useSandbox';
import type { CardInstance, SnapshotNode } from '../types';
import { useCardImage } from '../utils/useCardImage';
import { NodeMenu } from './NodeMenu';

const NODE_W = 150;
const NODE_H = 46;
const LEVEL_GAP = 205;
const ROW_GAP = 86;

const CARD_W = 68;
const CARD_H = 96;
const PREVIEW_SCALE = 0.75;
const PREVIEW_CARD_W = CARD_W * PREVIEW_SCALE;
const PREVIEW_CARD_H = CARD_H * PREVIEW_SCALE;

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

function PreviewCard({ card, left, top }: { card: CardInstance; left: number; top: number }) {
  const { url } = useCardImage(card);
  return (
    <div
      className={`preview-card ${card.defense ? 'defense' : ''} ${!card.faceUp ? 'face-down' : ''}`}
      style={{ left, top, width: PREVIEW_CARD_W, height: PREVIEW_CARD_H }}
      title={card.name}
    >
      {card.faceUp && url ? <img src={url} alt={card.name} /> : <span>{card.faceUp ? card.name : '里侧'}</span>}
      {card.state.counters > 0 && <b className="preview-counter">{card.state.counters}</b>}
    </div>
  );
}

interface SnapshotPreviewProps {
  node: SnapshotNode | null;
  note: string;
  onNoteChange: (note: string) => void;
}

function SnapshotPreview({ node, note, onNoteChange }: SnapshotPreviewProps) {
  const cards = node?.cards ?? [];
  const regions = YUGIOH_BOARD.regions;

  return (
    <div className="snapshot-preview">
      <div className="snapshot-preview-head">
        <strong>当前节点快照</strong>
        {node && <span className="muted">{node.name}</span>}
        <input
          className="preview-note-input"
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="节点备注（可直接修改）"
          aria-label="节点备注"
          disabled={!node}
        />
      </div>
      <div
        className="snapshot-preview-field"
        style={{
          width: YUGIOH_BOARD.width * PREVIEW_SCALE,
          height: YUGIOH_BOARD.height * PREVIEW_SCALE,
        }}
      >
        {regions.map((region) => (
          <div
            key={region.id}
            className="preview-region"
            style={{
              left: region.x * PREVIEW_SCALE,
              top: region.y * PREVIEW_SCALE,
              width: region.w * PREVIEW_SCALE,
              height: region.h * PREVIEW_SCALE,
            }}
          >
            {region.name}
          </div>
        ))}
        {cards.map((card) => {
          const region = regions.find((r) => r.id === card.zone);
          if (!region) return null;
          const siblings = cardsInZone(cards, card.zone);
          const index = siblings.findIndex((c) => c.instanceId === card.instanceId);
          const centerY = region.y + 20 + (region.h - 20) / 2;

          if (region.kind === 'hand') {
            const spacing = Math.min(CARD_W + 4, (region.w - 12) / Math.max(siblings.length, 1));
            return (
              <PreviewCard
                key={card.instanceId}
                card={card}
                left={(region.x + 6 + index * spacing) * PREVIEW_SCALE}
                top={(centerY - CARD_H / 2) * PREVIEW_SCALE}
              />
            );
          }

          if (region.kind === 'slot' || region.id === 'deck' || region.id === 'extraDeck') {
            if (index !== siblings.length - 1) return null;
            const left = (region.x + region.w / 2 - CARD_W / 2) * PREVIEW_SCALE;
            const top = (centerY - CARD_H / 2) * PREVIEW_SCALE;
            if (region.id === 'deck' || region.id === 'extraDeck') {
              return (
                <div
                  key={`back-${region.id}`}
                  className="preview-card face-down"
                  style={{ left, top, width: PREVIEW_CARD_W, height: PREVIEW_CARD_H }}
                >
                  <span>卡背</span>
                </div>
              );
            }
            return <PreviewCard key={card.instanceId} card={card} left={left} top={top} />;
          }

          return null;
        })}
      </div>
    </div>
  );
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
  const renameNode = useSandbox((s) => s.renameNode);
  const setNodeNote = useSandbox((s) => s.setNodeNote);
  const undoStack = useSandbox((s) => s.undoStack);
  const undo = useSandbox((s) => s.undo);
  const combo = combos.find((c) => c.id === activeComboId) ?? combos[0];
  const [selectedId, setSelectedId] = useState<string | null>(combo?.currentNodeId ?? null);
  const [branchName, setBranchName] = useState('');
  const [nodeMenu, setNodeMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const layout = useMemo(() => layoutTree(combo?.nodes ?? []), [combo?.nodes]);

  useEffect(() => {
    setSelectedId(combo?.currentNodeId ?? null);
    setBranchName('');
    setNodeMenu(null);
  }, [combo?.id, combo?.currentNodeId]);

  const selected = combo?.nodes.find((n) => n.id === selectedId) ?? null;
  const previewNode =
    selected ?? combo?.nodes.find((n) => n.id === combo.currentNodeId) ?? null;
  const menuNode = nodeMenu ? combo?.nodes.find((n) => n.id === nodeMenu.id) ?? null : null;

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

  const handleUndo = () => {
    undo();
    setSelectedId(null);
  };

  const closeNodeMenu = () => {
    if (menuNode && !menuNode.name.trim()) renameNode(menuNode.id, '未命名节点');
    setNodeMenu(null);
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tree-modal">
        <div className="modal-header">
          <div className="modal-title">展开树</div>
          <button onClick={onClose}>关闭</button>
        </div>

        <div className="tree-toolbar">
          <div className="tree-toolbar-group">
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
            <button className="primary" onClick={handleEnter} disabled={!selected}>进入沙盘</button>
          </div>
          <div className="tree-toolbar-group">
            <input
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="新分支名称（可选）"
              aria-label="新分支名称"
            />
            <button onClick={handleBranch} disabled={!selected}>从这里新建枝</button>
          </div>
          <div className="tree-toolbar-group">
            <button className="accent" onClick={handleUndo} disabled={undoStack.length === 0} title="Ctrl+Z">
              撤销
            </button>
            <button className="danger" onClick={handlePrune} disabled={!selected}>修剪该节点及后续</button>
          </div>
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
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setSelectedId(item.node.id);
                      setNodeMenu({ id: item.node.id, x: event.clientX, y: event.clientY });
                    }}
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
                    <text x={item.x} y={item.y + 4} textAnchor="middle">
                      {shortName(item.node.name)}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        <SnapshotPreview
          node={previewNode}
          note={previewNode?.note ?? ''}
          onNoteChange={(note) => {
            if (previewNode) setNodeNote(previewNode.id, note);
          }}
        />

        <div className="hint">
          单击节点可选择并预览快照，双击节点直接进入该盘面，右键节点可重命名或编辑备注。新建枝会从所选节点复制当前盘面。
        </div>
      </div>
      {nodeMenu && menuNode && (
        <NodeMenu
          x={nodeMenu.x}
          y={nodeMenu.y}
          name={menuNode.name}
          note={menuNode.note ?? ''}
          onNameChange={(name) => renameNode(menuNode.id, name)}
          onNoteChange={(note) => setNodeNote(menuNode.id, note)}
          onClose={closeNodeMenu}
        />
      )}
    </div>
  );
}
