import type { SnapshotNode } from '../types';

export function snapshotRoute(nodes: SnapshotNode[], selectedId: string | null): SnapshotNode[] {
  const result: SnapshotNode[] = [];
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const seen = new Set<string>();
  let node = selectedId ? byId.get(selectedId) : undefined;
  while (node && !seen.has(node.id)) {
    seen.add(node.id);
    result.unshift(node);
    node = node.parentId ? byId.get(node.parentId) : undefined;
  }
  return result;
}
