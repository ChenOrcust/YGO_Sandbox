import { create } from 'zustand';
import { YUGIOH_BOARD } from '../presets/yugioh';
import type { Board, BoardTheme, CardInstance, Combo, DeckEntry, ImageSource, SandboxFile, SnapshotNode } from '../types';
import { lookupCards } from '../utils/cardLookup';
import { parseYdk } from '../utils/ydk';

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
const cloneCards = (cards: CardInstance[]): CardInstance[] => JSON.parse(JSON.stringify(cards));
const resetCardsToHome = (cards: CardInstance[]): CardInstance[] =>
  cards.map((card) => ({
    ...card,
    zone: card.homeZone ?? 'deck',
    stackIndex: card.homeIndex ?? card.stackIndex,
    rotation: 0,
    scale: 1,
    faceUp: true,
    defense: false,
    state: { effectUsed: false, counters: 0, custom: {} },
  }));

export interface ImportResult {
  main: number;
  extra: number;
  side: number;
  missing: string[];
}

export interface PendingCard {
  instanceId: string;
  passcode: string;
  name: string;
}

interface SandboxState {
  title: string;
  presetId: string;
  board: Board;
  library: CardInstance[];
  cards: CardInstance[];
  combos: Combo[];
  activeComboId: string | null;
  selectedId: string | null;
  activeZone: string | null;
  heldCardId: string | null;
  counterMode: boolean;
  filePath: string | null;
  snapshotName: string;
  comboNameDraft: string;
  undoStack: HistoryEntry[];
  imageSource: ImageSource;
  gameDirectory: string;
  gameName: string;
  boardTheme: BoardTheme;
  boardBackground: string;
  setFilePath: (filePath: string | null) => void;
  setTitle: (title: string) => void;
  setSnapshotName: (name: string) => void;
  setComboNameDraft: (name: string) => void;
  setImageSource: (source: ImageSource) => void;
  setGameDirectory: (directory: string) => void;
  setGameName: (name: string) => void;
  setBoardAppearance: (theme: BoardTheme, background: string) => void;
  undo: () => void;
  addCard: (init?: Partial<CardInstance>) => void;
  addCards: (templates: Partial<CardInstance>[], zone: string, count: number) => void;
  drawCards: (count: number) => void;
  shuffleDeck: () => void;
  restoreDeckOrder: () => void;
  createToken: () => void;
  toggleMarker: (id: string, marker: string) => void;
  selectCard: (id: string | null) => void;
  setActiveZone: (zone: string | null) => void;
  setHeldCard: (id: string | null) => void;
  setCounterMode: (on: boolean) => void;
  placeCard: (id: string, zone: string, stackIndex?: number) => void;
  moveCard: (id: string, zone: string, stackIndex?: number) => void;
  shiftStack: (id: string, direction: -1 | 1) => void;
  reorderCard: (id: string, targetId: string) => void;
  removeSelected: () => void;
  toggleFaceUp: (id: string) => void;
  toggleDefense: (id: string) => void;
  setCounter: (id: string, counters: number) => void;
  toggleEffectUsed: (id: string) => void;
  updateCardInfo: (
    id: string,
    info: { name?: string; imageUrl?: string; description?: string; customImageRef?: string },
  ) => void;
  addSnapshot: (name: string, note?: string) => void;
  gotoNode: (id: string) => void;
  createCombo: (name: string) => string;
  renameCombo: (id: string, name: string) => void;
  renameNode: (id: string, name: string) => void;
  setNodeNote: (id: string, note: string) => void;
  switchCombo: (id: string) => void;
  deleteCombo: (id: string) => void;
  branchFromNode: (comboId: string, nodeId: string, name?: string) => string | null;
  pruneNode: (comboId: string, nodeId: string) => void;
  importDeck: (text: string) => Promise<ImportResult>;
  toFile: () => SandboxFile;
  loadFile: (file: SandboxFile) => void;
  clearBoard: () => void;
  clearAll: () => void;
  reset: () => void;
}

type HistoryEntry = Pick<
  SandboxState,
  'title' | 'presetId' | 'board' | 'library' | 'cards' | 'combos' | 'activeComboId'
>;

const cloneHistory = (s: SandboxState): HistoryEntry => ({
  title: s.title,
  presetId: s.presetId,
  board: s.board,
  library: cloneCards(s.library),
  cards: cloneCards(s.cards),
  combos: JSON.parse(JSON.stringify(s.combos)),
  activeComboId: s.activeComboId,
});

const cardsInZone = (cards: CardInstance[], zone: string) =>
  cards.filter((c) => c.zone === zone).sort((a, b) => a.stackIndex - b.stackIndex);

const makeCombo = (name: string, cards: CardInstance[] = []): Combo => {
  const root: SnapshotNode = {
    id: uid('node'),
    parentId: null,
    name: '起点',
    note: '',
    cards: cloneCards(cards),
  };
  return {
    id: uid('combo'),
    name: name.trim() || '未命名展开',
    nodes: [root],
    currentNodeId: root.id,
  };
};

const getActiveCombo = (s: Pick<SandboxState, 'combos' | 'activeComboId'>) =>
  s.combos.find((c) => c.id === s.activeComboId) ?? s.combos[0];

const descendantIds = (nodes: SnapshotNode[], rootId: string): Set<string> => {
  const ids = new Set<string>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of nodes) {
      if (node.parentId && ids.has(node.parentId) && !ids.has(node.id)) {
        ids.add(node.id);
        changed = true;
      }
    }
  }
  return ids;
};

const makeCard = (init: Partial<CardInstance>, zone: string, index: number): CardInstance => ({
  instanceId: uid('inst'),
  cardId: init.cardId ?? uid('card'),
  name: init.name ?? '新卡片',
  imageUrl: init.imageUrl ?? '',
  fallbackText: init.fallbackText ?? init.name ?? '新卡片',
  description: init.description ?? '',
  zone,
  stackIndex: index,
  rotation: 0,
  scale: 1,
  faceUp: true,
  defense: false,
  homeZone: init.homeZone ?? zone,
  homeIndex: init.homeIndex ?? index,
  state: { effectUsed: false, counters: 0, custom: {} },
  ...init,
});

const initialCombo = makeCombo('默认展开');

export const useSandbox = create<SandboxState>()((rawSet, get) => {
  const set = ((partial:
    | SandboxState
    | Partial<SandboxState>
    | ((state: SandboxState) => SandboxState | Partial<SandboxState>)) => {
    const before = cloneHistory(get());
    rawSet(partial);
    const after = cloneHistory(get());
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      rawSet((s) => ({ undoStack: [...s.undoStack.slice(-49), before] }));
    }
  }) as typeof rawSet;

  return {
    title: '未命名沙盘',
    presetId: 'yugioh',
    board: YUGIOH_BOARD,
    library: [],
    cards: [],
    combos: [initialCombo],
    activeComboId: initialCombo.id,
    selectedId: null,
    activeZone: null,
    heldCardId: null,
    counterMode: false,
    filePath: null,
    snapshotName: '',
    comboNameDraft: initialCombo.name,
    undoStack: [],
    imageSource: 'remote',
    gameDirectory: '',
    gameName: 'ygopro2',
    boardTheme: 'annomotion-dark',
    boardBackground: '',

    setFilePath: (filePath) => set({ filePath }),
    setTitle: (title) => rawSet({ title }),
    setSnapshotName: (snapshotName) => set({ snapshotName }),
    setComboNameDraft: (comboNameDraft) => rawSet({ comboNameDraft }),
    setImageSource: (imageSource) => set({ imageSource }),
    setGameDirectory: (gameDirectory) => set({ gameDirectory }),
    setGameName: (gameName) => set({ gameName }),
    setBoardAppearance: (boardTheme, boardBackground) => rawSet({ boardTheme, boardBackground }),
    undo: () =>
      rawSet((s) => {
        const previous = s.undoStack[s.undoStack.length - 1];
        if (!previous) return s;
        const activeCombo = previous.combos.find((combo) => combo.id === previous.activeComboId);
        return {
          ...previous,
          undoStack: s.undoStack.slice(0, -1),
          selectedId: null,
          activeZone: null,
          heldCardId: null,
          counterMode: false,
          comboNameDraft: activeCombo?.name ?? previous.combos[0]?.name ?? '',
        };
      }),

    addCard: (init) =>
    set((s) => {
      const zone = init?.zone ?? 'deck';
      const siblings = cardsInZone(s.cards, zone);
      const nextStackIndex = siblings.reduce((max, c) => Math.max(max, c.stackIndex), -1) + 1;
      const card = makeCard(init ?? {}, zone, nextStackIndex);
      return {
        cards: [...s.cards, card],
        library: [...s.library, card],
        activeZone: zone,
      };
    }),

  addCards: (templates, zone, count) =>
    set((s) => {
      let index = cardsInZone(s.cards, zone).reduce((max, c) => Math.max(max, c.stackIndex), -1) + 1;
      const created: CardInstance[] = [];
      const knownIds = new Set(s.library.map((c) => c.cardId));
      const libraryAdditions: CardInstance[] = [];

      for (const template of templates) {
        for (let i = 0; i < count; i += 1) {
          const card = makeCard({ ...template, zone }, zone, index++);
          created.push(card);
          if (!knownIds.has(card.cardId)) {
            knownIds.add(card.cardId);
            libraryAdditions.push(card);
          }
        }
      }

      if (created.length === 0) return s;
      return {
        cards: [...s.cards, ...created],
        library: [...s.library, ...libraryAdditions],
        activeZone: zone,
      };
    }),

  drawCards: (count) => set((s) => {
    const drawn = cardsInZone(s.cards, 'deck').slice().reverse().slice(0, Math.max(0, count));
    const handStart = cardsInZone(s.cards, 'hand').reduce((max, c) => Math.max(max, c.stackIndex), -1) + 1;
    const positions = new Map(drawn.map((c, i) => [c.instanceId, handStart + i]));
    return { cards: s.cards.map((c) => positions.has(c.instanceId) ? { ...c, zone: 'hand', stackIndex: positions.get(c.instanceId)! } : c), heldCardId: null };
  }),

  shuffleDeck: () => set((s) => {
    const deck = cardsInZone(s.cards, 'deck');
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const positions = new Map(deck.map((c, i) => [c.instanceId, i]));
    return { cards: s.cards.map((c) => positions.has(c.instanceId) ? { ...c, stackIndex: positions.get(c.instanceId)! } : c) };
  }),

  restoreDeckOrder: () => set((s) => {
    const deck = cardsInZone(s.cards, 'deck').sort((a, b) => (a.homeIndex ?? a.stackIndex) - (b.homeIndex ?? b.stackIndex));
    const positions = new Map(deck.map((c, i) => [c.instanceId, i]));
    return { cards: s.cards.map((c) => positions.has(c.instanceId) ? { ...c, stackIndex: positions.get(c.instanceId)! } : c) };
  }),

  createToken: () => set((s) => {
    const index = cardsInZone(s.cards, 'hand').reduce((max, c) => Math.max(max, c.stackIndex), -1) + 1;
    const card = makeCard({ name: '衍生物', fallbackText: '衍生物' }, 'hand', index);
    return { cards: [...s.cards, card], library: [...s.library, card], heldCardId: card.instanceId, selectedId: card.instanceId, activeZone: null };
  }),

  toggleMarker: (id, marker) => set((s) => ({
    cards: s.cards.map((c) => {
      if (c.instanceId !== id) return c;
      const current = String(c.state.custom.markers ?? '').split(',').filter(Boolean);
      const markers = current.includes(marker) ? current.filter((m) => m !== marker) : [...current, marker];
      return { ...c, state: { ...c.state, custom: { ...c.state.custom, markers: markers.join(',') } } };
    }),
  })),

  selectCard: (id) =>
    set((s) => {
      const card = s.cards.find((c) => c.instanceId === id);
      return { selectedId: id, activeZone: card ? card.zone : s.activeZone };
    }),

  setActiveZone: (zone) => set({ activeZone: zone, selectedId: null }),

  setHeldCard: (id) => set({ heldCardId: id, selectedId: id }),

  setCounterMode: (on) => set({ counterMode: on, heldCardId: null }),

  placeCard: (id, zone, stackIndex) =>
    set((s) => {
      const card = s.cards.find((c) => c.instanceId === id);
      if (!card) return s;
      const siblings = cardsInZone(s.cards, zone)
        .filter((c) => c.instanceId !== id)
        .map((c, index) => ({ ...c, stackIndex: index }));
      const target = Math.min(Math.max(stackIndex ?? siblings.length, 0), siblings.length);
      const reordered = siblings.map((c, i) =>
        i >= target ? { ...c, stackIndex: i + 1 } : c,
      );
      return {
        cards: s.cards.map((c) => {
          if (c.instanceId === id) return { ...c, zone, stackIndex: target };
          return reordered.find((r) => r.instanceId === c.instanceId) ?? c;
        }),
        selectedId: id,
        heldCardId: null,
      };
    }),

  moveCard: (id, zone, stackIndex) =>
    set((s) => {
      const card = s.cards.find((c) => c.instanceId === id);
      if (!card) return s;
      const siblings = cardsInZone(s.cards, zone)
        .filter((c) => c.instanceId !== id)
        .map((c, index) => ({ ...c, stackIndex: index }));
      const target = Math.min(Math.max(stackIndex ?? siblings.length, 0), siblings.length);
      const reordered = siblings.map((c, i) =>
        i >= target ? { ...c, stackIndex: i + 1 } : c,
      );
      const isDeckZone = zone === 'deck' || zone === 'extraDeck' || zone === 'sideDeck';
      return {
        cards: s.cards.map((c) => {
          if (c.instanceId === id) {
            return {
              ...c,
              zone,
              stackIndex: target,
              ...(isDeckZone ? { homeZone: zone, homeIndex: target } : {}),
            };
          }
          return reordered.find((r) => r.instanceId === c.instanceId) ?? c;
        }),
      };
    }),

  shiftStack: (id, direction) =>
    set((s) => {
      const card = s.cards.find((c) => c.instanceId === id);
      if (!card) return s;
      const siblings = cardsInZone(s.cards, card.zone);
      const index = siblings.findIndex((c) => c.instanceId === id);
      const swapIndex = index + direction;
      if (swapIndex < 0 || swapIndex >= siblings.length) return s;
      const aIndex = card.stackIndex;
      const bIndex = siblings[swapIndex].stackIndex;
      return {
        cards: s.cards.map((c) => {
          if (c.instanceId === id) return { ...c, stackIndex: bIndex };
          if (c.instanceId === siblings[swapIndex].instanceId) return { ...c, stackIndex: aIndex };
          return c;
        }),
      };
    }),

  reorderCard: (id, targetId) =>
    set((s) => {
      const card = s.cards.find((c) => c.instanceId === id);
      if (!card || id === targetId) return s;
      const visual = cardsInZone(s.cards, card.zone).slice().reverse();
      const from = visual.findIndex((c) => c.instanceId === id);
      const target = visual.findIndex((c) => c.instanceId === targetId);
      if (from < 0 || target < 0) return s;

      const [dragged] = visual.splice(from, 1);
      visual.splice(target, 0, dragged);
      const stackIndexes = new Map(
        visual.map((item, index) => [item.instanceId, visual.length - 1 - index]),
      );
      return {
        cards: s.cards.map((c) => {
          const next = stackIndexes.get(c.instanceId);
          return next === undefined ? c : { ...c, stackIndex: next };
        }),
        selectedId: id,
      };
    }),

  removeSelected: () =>
    set((s) => ({
      cards: s.cards.filter((c) => c.instanceId !== s.selectedId),
      selectedId: null,
    })),

  toggleFaceUp: (id) =>
    set((s) => ({
      cards: s.cards.map((c) => (c.instanceId === id ? { ...c, faceUp: !c.faceUp } : c)),
    })),

  toggleDefense: (id) =>
    set((s) => ({
      cards: s.cards.map((c) => (c.instanceId === id ? { ...c, defense: !c.defense } : c)),
    })),

  setCounter: (id, counters) =>
    set((s) => ({
      cards: s.cards.map((c) =>
        c.instanceId === id ? { ...c, state: { ...c.state, counters } } : c,
      ),
    })),

  toggleEffectUsed: (id) =>
    set((s) => ({
      cards: s.cards.map((c) =>
        c.instanceId === id
          ? { ...c, state: { ...c.state, effectUsed: !c.state.effectUsed } }
          : c,
      ),
    })),

  updateCardInfo: (id, info) =>
    set((s) => ({
      cards: s.cards.map((c) => (c.instanceId === id ? { ...c, ...info } : c)),
      library: s.library.map((c) =>
        c.cardId === s.cards.find((x) => x.instanceId === id)?.cardId ? { ...c, ...info } : c,
      ),
    })),

  addSnapshot: (name, note = '') =>
    set((s) => {
      const combo = getActiveCombo(s);
      if (!combo) return s;
      const node: SnapshotNode = {
        id: uid('node'),
        parentId: combo.currentNodeId,
        name: name.trim() || `步骤 ${combo.nodes.length + 1}`,
        note,
        cards: cloneCards(s.cards),
      };
      return {
        combos: s.combos.map((c) =>
          c.id === combo.id ? { ...c, nodes: [...c.nodes, node], currentNodeId: node.id } : c,
        ),
        activeComboId: combo.id,
      };
    }),

  gotoNode: (id) =>
    set((s) => {
      const combo = getActiveCombo(s);
      const node = combo?.nodes.find((n) => n.id === id);
      if (!combo || !node) return s;
      return {
        cards: cloneCards(node.cards),
        combos: s.combos.map((c) => (c.id === combo.id ? { ...c, currentNodeId: id } : c)),
        selectedId: null,
      };
    }),

  createCombo: (name) => {
    const combo = makeCombo(name, get().cards);
    set((s) => ({
      combos: [...s.combos, combo],
      activeComboId: combo.id,
      comboNameDraft: combo.name,
    }));
    return combo.id;
  },

  renameCombo: (id, name) =>
    set((s) => {
      const nextName = name.trim();
      const combos = s.combos.map((c) =>
        c.id === id ? { ...c, name: nextName || c.name } : c,
      );
      const renamed = combos.find((c) => c.id === id);
      return { combos, comboNameDraft: renamed?.name ?? s.comboNameDraft };
    }),

  renameNode: (id, name) =>
    rawSet((s) => {
      const combo = getActiveCombo(s);
      if (!combo?.nodes.some((n) => n.id === id)) return s;
      return {
        combos: s.combos.map((c) =>
          c.id === combo.id
            ? { ...c, nodes: c.nodes.map((n) => (n.id === id ? { ...n, name } : n)) }
            : c,
        ),
      };
    }),

  setNodeNote: (id, note) =>
    rawSet((s) => {
      const combo = getActiveCombo(s);
      if (!combo?.nodes.some((n) => n.id === id)) return s;
      return {
        combos: s.combos.map((c) =>
          c.id === combo.id
            ? { ...c, nodes: c.nodes.map((n) => (n.id === id ? { ...n, note } : n)) }
            : c,
        ),
      };
    }),

  switchCombo: (id) =>
    set((s) => {
      const combo = s.combos.find((c) => c.id === id);
      if (!combo) return s;
      const node = combo.nodes.find((n) => n.id === combo.currentNodeId) ?? combo.nodes[0];
      return {
        activeComboId: id,
        cards: node ? cloneCards(node.cards) : [],
        selectedId: null,
        activeZone: null,
        heldCardId: null,
        comboNameDraft: combo.name,
      };
    }),

  deleteCombo: (id) =>
    set((s) => {
      const combo = s.combos.find((c) => c.id === id);
      if (!combo) return s;
      const remaining = s.combos.filter((c) => c.id !== id);
      const board = resetCardsToHome(s.cards);
      if (remaining.length === 0) {
        const replacement = makeCombo('默认展开', board);
        return {
          combos: [replacement],
          activeComboId: replacement.id,
          comboNameDraft: replacement.name,
          cards: board,
          selectedId: null,
          activeZone: null,
          heldCardId: null,
          counterMode: false,
        };
      }
      if (s.activeComboId !== id) return { combos: remaining };
      const next = remaining[0];
      return {
        combos: remaining,
        activeComboId: next.id,
        comboNameDraft: next.name,
        cards: board,
        selectedId: null,
        activeZone: null,
        heldCardId: null,
        counterMode: false,
      };
    }),

  branchFromNode: (comboId, nodeId, name) => {
    let createdId: string | null = null;
    set((s) => {
      const combo = s.combos.find((c) => c.id === comboId);
      const source = combo?.nodes.find((n) => n.id === nodeId);
      if (!combo || !source) return s;
      const branchCount = combo.nodes.filter((n) => n.parentId === nodeId).length + 1;
      const node: SnapshotNode = {
        id: uid('node'),
        parentId: nodeId,
        name: (name ?? '').trim() || `${source.name} · 分支 ${branchCount}`,
        note: '',
        cards: cloneCards(source.cards),
      };
      createdId = node.id;
      const isActive = combo.id === s.activeComboId;
      const combos = s.combos.map((c) =>
        c.id === combo.id
          ? { ...c, nodes: [...c.nodes, node], currentNodeId: isActive ? node.id : c.currentNodeId }
          : c,
      );
      return isActive ? { combos, cards: cloneCards(node.cards), selectedId: null } : { combos };
    });
    return createdId;
  },

  pruneNode: (comboId, nodeId) =>
    set((s) => {
      const combo = s.combos.find((c) => c.id === comboId);
      const target = combo?.nodes.find((n) => n.id === nodeId);
      if (!combo || !target) return s;
      const removed = descendantIds(combo.nodes, nodeId);
      const remaining = combo.nodes.filter((n) => !removed.has(n.id));
      let fallback = combo.currentNodeId;
      while (fallback && removed.has(fallback)) {
        fallback = combo.nodes.find((n) => n.id === fallback)?.parentId ?? null;
      }
      if (!fallback) fallback = remaining[0]?.id ?? null;
      const fallbackNode = remaining.find((n) => n.id === fallback);
      const combos = s.combos.map((c) =>
        c.id === combo.id ? { ...c, nodes: remaining, currentNodeId: fallback } : c,
      );
      if (combo.id !== s.activeComboId) return { combos };
      return {
        combos,
        cards: fallbackNode ? cloneCards(fallbackNode.cards) : [],
        selectedId: null,
        activeZone: null,
        heldCardId: null,
      };
    }),

  importDeck: async (text) => {
    const parsed = parseYdk(text);
    const entries: DeckEntry[] = [...parsed.main, ...parsed.extra, ...parsed.side];
    if (entries.length === 0) throw new Error('未找到有效的卡片密码，请检查 YDK 内容。');
    const previousCards = get().cards;
    const previousCombos = get().combos;
    const passcodes = entries.flatMap((e) => Array(e.count).fill(e.passcode));
    const infos = await lookupCards(passcodes, { gameDirectory: get().gameDirectory });
    if (get().cards !== previousCards || get().combos !== previousCombos) throw new Error('导入期间沙盘发生变化，请重新导入。');

    const newCards: CardInstance[] = [];
    const missing: string[] = [];
    let mainIndex = 0;
    let extraIndex = 0;
    let sideIndex = 0;
    const seenMissing = new Set<string>();

    for (const entry of entries) {
      const zone =
        entry.section === 'extra' ? 'extraDeck' : entry.section === 'side' ? 'sideDeck' : 'deck';
      const info = infos[entry.passcode];
      if (!info?.found && !seenMissing.has(entry.passcode)) {
        missing.push(entry.passcode);
        seenMissing.add(entry.passcode);
      }

      for (let i = 0; i < entry.count; i += 1) {
        const index =
          zone === 'extraDeck'
            ? extraIndex++
            : zone === 'sideDeck'
              ? sideIndex++
              : mainIndex++;
        const name = info?.found ? info.name : entry.passcode;
        const originalCardId = info?.originalCardId ?? entry.passcode;
        const idLabel =
          originalCardId === entry.passcode
            ? entry.passcode
            : `${entry.passcode} → ${originalCardId}`;
        newCards.push(
          makeCard(
            {
              cardId: entry.passcode,
              originalCardId,
              altArtId: info?.altArtId,
              name,
              imageUrl: info?.imageUrl ?? '',
              fallbackText: `${name} / ${idLabel}`,
              description: info?.description ?? '',
            },
            zone,
            index,
          ),
        );
      }
    }

    const combo = makeCombo('默认展开', newCards);
    set({
      cards: newCards,
      library: newCards,
      combos: [combo],
      activeComboId: combo.id,
      comboNameDraft: combo.name,
      filePath: null,
      snapshotName: '',
      selectedId: null,
      activeZone: null,
      heldCardId: null,
      counterMode: false,
    });
    return {
      main: parsed.main.reduce((sum, e) => sum + e.count, 0),
      extra: parsed.extra.reduce((sum, e) => sum + e.count, 0),
      side: parsed.side.reduce((sum, e) => sum + e.count, 0),
      missing,
    };
  },

  toFile: () => {
    const s = get();
    return {
      version: '2.3.0',
      title: s.title,
      presetId: s.presetId,
      board: s.board,
      library: s.library,
      cards: cloneCards(s.cards),
      combos: s.combos,
      activeComboId: s.activeComboId,
    };
  },

  loadFile: (file) =>
    rawSet(() => {
      const legacy = file as SandboxFile & {
        nodes?: SnapshotNode[];
        currentNodeId?: string | null;
      };
      const savedCombos = Array.isArray(file.combos) ? file.combos : [];
      let combos: Combo[];
      if (savedCombos.length > 0) {
        combos = savedCombos.map((combo) => ({
          ...combo,
          name: combo.name || '未命名展开',
          nodes: Array.isArray(combo.nodes) ? combo.nodes : [],
          currentNodeId:
            combo.nodes?.find((n) => n.id === combo.currentNodeId)?.id ??
            combo.nodes?.[0]?.id ??
            null,
        }));
      } else if (legacy.nodes && legacy.nodes.length > 0) {
        combos = [
          {
            id: uid('combo'),
            name: '默认展开',
            nodes: legacy.nodes,
            currentNodeId:
              legacy.nodes.find((n) => n.id === legacy.currentNodeId)?.id ??
              legacy.nodes[0].id,
          },
        ];
      } else {
        combos = [makeCombo('默认展开', [])];
      }
      const activeComboId =
        file.activeComboId && combos.some((c) => c.id === file.activeComboId)
          ? file.activeComboId
          : combos[0].id;
      const active = combos.find((c) => c.id === activeComboId) ?? combos[0];
      const node = active.nodes.find((n) => n.id === active.currentNodeId) ?? active.nodes[0];
      const boardCards = Array.isArray(file.cards)
        ? cloneCards(file.cards)
        : node
          ? cloneCards(node.cards)
          : [];
      const board =
        !file.presetId || file.presetId === 'yugioh'
          ? YUGIOH_BOARD
          : (file.board ?? YUGIOH_BOARD);
      return {
        title: file.title ?? '未命名沙盘',
        presetId: file.presetId ?? 'generic',
        board,
        library: file.library ?? [],
        combos,
        activeComboId,
        comboNameDraft: active?.name ?? combos[0]?.name ?? '',
        cards: boardCards,
        selectedId: null,
        activeZone: null,
        heldCardId: null,
      };
    }),

  clearBoard: () =>
    set((s) => ({
      cards: resetCardsToHome(s.cards),
      selectedId: null,
      activeZone: null,
      heldCardId: null,
      counterMode: false,
    })),

  clearAll: () => {
    const combo = makeCombo('默认展开', []);
    set({
      cards: [],
      library: [],
      combos: [combo],
      activeComboId: combo.id,
      comboNameDraft: combo.name,
      selectedId: null,
      activeZone: null,
      heldCardId: null,
      counterMode: false,
    });
  },

    reset: () => get().clearAll(),
  };
});

export { cardsInZone };
