import { YUGIOH_PRESET } from '../presets/yugioh';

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

export async function lookupCards(passcodes: string[]): Promise<Record<string, CardInfo>> {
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

  if (!res.ok || !res.text) return result;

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
        imageUrl: YUGIOH_PRESET.cardImageUrl(p),
        description: [types, desc].filter(Boolean).join('\n'),
        found: true,
        originalCardId,
        altArtId,
      };
    }
  } catch {
    // 查询失败时保留卡密占位，不阻塞导入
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
