export interface CardState {
  effectUsed: boolean;
  counters: number;
  custom: Record<string, string | number | boolean>;
}

export interface CardInstance {
  instanceId: string;
  cardId: string;
  originalCardId?: string;
  altArtId?: string;
  name: string;
  imageUrl: string;
  customImageRef?: string;
  fallbackText: string;
  description: string;
  zone: string;
  stackIndex: number;
  rotation: number;
  scale: number;
  faceUp: boolean;
  defense: boolean;
  homeZone?: string;
  homeIndex?: number;
  state: CardState;
}

export interface SnapshotNode {
  id: string;
  parentId: string | null;
  name: string;
  note: string;
  cards: CardInstance[];
}

export interface Combo {
  id: string;
  name: string;
  nodes: SnapshotNode[];
  currentNodeId: string | null;
}

export interface SandboxFile {
  version: string;
  title: string;
  presetId: string;
  board: Board;
  library: CardInstance[];
  cards?: CardInstance[];
  combos: Combo[];
  activeComboId: string | null;
}

export type RegionKind = 'list' | 'slot' | 'hand';

export interface Region {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  kind: RegionKind;
}

export interface Board {
  id: string;
  name: string;
  width: number;
  height: number;
  regions: Region[];
}

export interface DeckEntry {
  passcode: string;
  count: number;
  section: 'main' | 'extra' | 'side';
}

export type ImageSource = 'local' | 'remote';
export type BoardTheme = 'classic' | 'arcane' | 'tech' | 'kenney-scifi' | 'vinish-fantasy' | 'annomotion-dark' | 'custom';

export interface AppSettings {
  imageSource: ImageSource;
  gameDirectory: string;
  gameName: string;
  boardTheme?: BoardTheme;
  boardBackground?: string;
}
