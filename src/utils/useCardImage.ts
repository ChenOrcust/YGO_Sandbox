import { useEffect, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { CardInstance } from '../types';
import { findNormalCardImage, resolveCardImage } from './cardLookup';

export interface CardImageState {
  url: string;
  failed: boolean;
}

export function useCardImage(card: CardInstance | null | undefined): CardImageState {
  const imageSource = useSandbox((s) => s.imageSource);
  const gameDirectory = useSandbox((s) => s.gameDirectory);
  const cardId = card?.cardId ?? '';
  const originalCardId = card?.originalCardId ?? '';
  const altArtId = card?.altArtId ?? '';
  const source = card?.imageUrl ?? '';
  const [state, setState] = useState<CardImageState>({ url: source, failed: false });

  useEffect(() => {
    let cancelled = false;
    setState({ url: '', failed: false });
    if (!card) return;

    const load = (url: string) =>
      new Promise<boolean>((resolve) => {
        const image = new window.Image();
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = url;
      });

    void (async () => {
      const primary = await resolveCardImage(card, { imageSource, gameDirectory });
      if (cancelled) return;
      if (!primary) {
        setState({ url: '', failed: true });
        return;
      }
      if (await load(primary)) {
        if (!cancelled) setState({ url: primary, failed: false });
        return;
      }

      if (imageSource === 'remote' && !primary.startsWith('data:')) {
        const fallback = await findNormalCardImage(cardId, originalCardId);
        if (cancelled) return;
        if (fallback && fallback !== primary && (await load(fallback))) {
          if (!cancelled) setState({ url: fallback, failed: false });
          return;
        }
      }

      if (!cancelled) setState({ url: '', failed: true });
    })();

    return () => {
      cancelled = true;
    };
  }, [cardId, originalCardId, altArtId, source, imageSource, gameDirectory]);

  return state;
}
