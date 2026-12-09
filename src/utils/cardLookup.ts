import { YUGIOH_PRESET } from '../presets/yugioh';
import type { AppSettings, CardInstance } from '../types';

export interface CardInfo {
  name: string;
  imageUrl: string;
  description: string;
  found: boolean;
  originalCardId: string;
  altArtId?: string;
}

interface YgocdbEntry {
  id?: number | string;
  altart?: number | string;
  text?: { name?: string; types?: string; desc?: string };
}

export async function lookupCards(
  passcodes: string[],
  settings?: Pick<AppSettings, 'gameDirectory'>,
): Promise<Record<string, CardInfo>> {
  const unique = [...new Set(passcodes)];
  const result: Record<string, CardInfo> = {};
  for (const p of unique) {
    result[p] = {
      name: p,
      imageUrl: '',
      description: '',
      found: false,
      originalCardId: p,
    };
  }

  if (unique.length === 0 || !window.sandboxAPI) return result;

  const res = await window.sandboxAPI.fetchUrl(YUGIOH_PRESET.cardNameApi, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids: unique.map(Number) }),
  });

  if (res.ok && res.text) {
    try {
      const parsed = JSON.parse(res.text) as Record<string, YgocdbEntry>;
      for (const p of unique) {
        const entry = parsed[p];
        const text = entry?.text;
        if (!text?.name) continue;

        const originalCardId = String(entry?.id ?? p);
        const altArtId =
          entry?.altart != null
            ? String(entry.altart)
            : originalCardId !== p
              ? p
              : undefined;
        const types = text.types?.trim() ?? '';
        const desc = text.desc?.trim() ?? '';
        result[p] = {
          name: text.name,
          imageUrl: '',
          description: [types, desc].filter(Boolean).join('\n'),
          found: true,
          originalCardId,
          altArtId,
        };
      }
    } catch {
      // 查询失败时继续尝试本地先行卡资料
    }
  }

  if (settings?.gameDirectory.trim() && window.sandboxAPI?.readExpansionCards) {
    try {
      const local = await window.sandboxAPI.readExpansionCards({
        directory: settings.gameDirectory,
      });
      if (local.ok && local.cards) {
        for (const p of unique) {
          if (result[p]?.found) continue;
          const card = local.cards[p];
          if (!card?.name) continue;
          result[p] = {
            name: card.name,
            imageUrl: '',
            description: [card.types?.trim(), card.desc?.trim()].filter(Boolean).join('\n') || '',
            found: true,
            originalCardId: p,
          };
        }
      }
    } catch {
      // 本地先行卡资料不可用时保持卡密占位
    }
  }

  return result;
}

interface YgoProImage {
  image_url?: string;
  image_url_small?: string;
}

interface YgoProCard {
  name?: string;
  card_images?: YgoProImage[];
  images?: YgoProImage[];
}

const normalImageCache = new Map<string, string | null>();
const localImageCache = new Map<string, string>();

async function fetchCardBy(query: string): Promise<YgoProCard | null> {
  if (!window.sandboxAPI) return null;
  const res = await window.sandboxAPI.fetchUrl(`${YUGIOH_PRESET.cardInfoApi}?${query}`);
  if (!res.ok || !res.text) return null;
  try {
    const parsed = JSON.parse(res.text) as { data?: YgoProCard[] };
    return parsed.data?.[0] ?? null;
  } catch {
    return null;
  }
}

function pickImage(card: YgoProCard | null): string | null {
  const image = card?.card_images?.[0] ?? card?.images?.[0];
  return image?.image_url ?? image?.image_url_small ?? null;
}

export async function findNormalCardImage(cardId: string, originalCardId?: string): Promise<string | null> {
  if (!/^\d+$/.test(cardId)) return null;
  const sourceId = originalCardId && /^\d+$/.test(originalCardId) ? originalCardId : cardId;
  const cacheKey = `${sourceId}|${cardId}`;
  if (normalImageCache.has(cacheKey)) return normalImageCache.get(cacheKey) ?? null;

  const defaultUrl = YUGIOH_PRESET.cardImageUrl(cardId);
  const byId = await fetchCardBy(`id=${encodeURIComponent(sourceId)}`);
  const englishName = byId?.name?.trim();
  let fallback = pickImage(byId);
  if (fallback === defaultUrl) fallback = null;

  if (englishName) {
    const byName = await fetchCardBy(`name=${encodeURIComponent(englishName)}`);
    const named = pickImage(byName);
    if (named && named !== defaultUrl) fallback = named;
  }

  const result = fallback && fallback !== defaultUrl ? fallback : null;
  normalImageCache.set(cacheKey, result);
  return result;
}

export async function resolveCardImage(
  card: CardInstance | null | undefined,
  settings: Pick<AppSettings, 'imageSource' | 'gameDirectory'>,
): Promise<string> {
  if (!card) return '';
  if (card.imageUrl?.startsWith('data:')) return card.imageUrl;

  if (settings.imageSource === 'local') {
    if (!settings.gameDirectory.trim() || !window.sandboxAPI?.readLocalCardImage) return '';
    const key = [settings.gameDirectory, card.cardId, card.originalCardId ?? '', card.altArtId ?? ''].join('|');
    if (localImageCache.has(key)) return localImageCache.get(key) ?? '';
    const result = await window.sandboxAPI.readLocalCardImage({
      directory: settings.gameDirectory,
      cardId: card.cardId,
      originalCardId: card.originalCardId,
      altArtId: card.altArtId,
    });
    const url = result.ok ? result.dataUrl ?? '' : '';
    localImageCache.set(key, url);
    return url;
  }

  return card.imageUrl || YUGIOH_PRESET.cardImageUrl(card.cardId);
}
