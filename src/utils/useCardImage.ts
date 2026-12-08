import { useEffect, useState } from 'react';
import type { CardInstance } from '../types';
import { findNormalCardImage } from './cardLookup';

export interface CardImageState {
  url: string;
  failed: boolean;
}

export function useCardImage(card: CardInstance | null | undefined): CardImageState {
  const source = card?.imageUrl ?? '';
  const cardId = card?.cardId ?? '';
  const originalCardId = card?.originalCardId ?? '';
  const [state, setState] = useState<CardImageState>({ url: source, failed: false });

  useEffect(() => {
    setState({ url: source, failed: false });
    if (!source) return;

    let cancelled = false;
    const image = new window.Image();

    image.onerror = () => {
      if (cancelled) return;
      findNormalCardImage(cardId, originalCardId).then((fallback) => {
        if (cancelled) return;
        if (!fallback) {
          setState({ url: '', failed: true });
          return;
        }
        setState({ url: fallback, failed: false });
        const fallbackImage = new window.Image();
        fallbackImage.onerror = () => {
          if (!cancelled) setState({ url: '', failed: true });
        };
        fallbackImage.src = fallback;
      });
    };

    image.src = source;
    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [source, cardId, originalCardId]);

  return state;
}
