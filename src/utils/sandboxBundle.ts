import type { CardInstance, SandboxFile } from '../types';

export interface SandboxBundle {
  file: SandboxFile;
  assets: Record<string, string>;
}

const isDataUrl = (value?: string): boolean => typeof value === 'string' && value.startsWith('data:image/');

function extensionFromDataUrl(value: string): string {
  const match = /^data:image\/([^;,]+)/.exec(value);
  if (!match) return 'png';
  if (match[1] === 'jpeg' || match[1] === 'jpg') return 'jpg';
  if (match[1] === 'webp' || match[1] === 'gif') return match[1];
  return 'png';
}

function assetBaseName(card: CardInstance): string {
  const safe = card.cardId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'card';
  return `card-${safe}`;
}

function mapAllCards(file: SandboxFile, map: (card: CardInstance) => CardInstance): SandboxFile {
  return {
    ...file,
    library: file.library.map(map),
    cards: (file.cards ?? []).map(map),
    combos: file.combos.map((combo) => ({
      ...combo,
      nodes: combo.nodes.map((node) => ({ ...node, cards: node.cards.map(map) })),
    })),
  };
}

export function createBundle(file: SandboxFile): SandboxBundle {
  const assets: Record<string, string> = {};

  const pack = (card: CardInstance): CardInstance => {
    if (isDataUrl(card.imageUrl)) {
      const name = `${assetBaseName(card)}.${extensionFromDataUrl(card.imageUrl)}`;
      assets[name] = card.imageUrl;
      return { ...card, imageUrl: '', customImageRef: name };
    }
    return { ...card, imageUrl: '' };
  };

  return {
    file: { ...mapAllCards(file, pack), version: '2.3.0' },
    assets,
  };
}

export function hydrateBundle(file: SandboxFile, assets: Record<string, string>): SandboxFile {
  const unpack = (card: CardInstance): CardInstance => {
    const bundled = card.customImageRef ? assets[card.customImageRef] : undefined;
    if (bundled) return { ...card, imageUrl: bundled };
    if (isDataUrl(card.imageUrl)) return card;
    return { ...card, imageUrl: '' };
  };

  return mapAllCards(file, unpack);
}
