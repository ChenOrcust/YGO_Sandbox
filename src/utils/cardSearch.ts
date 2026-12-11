import { YUGIOH_PRESET } from '../presets/yugioh';

export type CardSearchSource = 'ygocdb' | 'ygoprodeck' | 'ygopro';

export interface CardSearchResult {
  cardId: string;
  name: string;
  description: string;
  imageUrl: string;
  originalCardId?: string;
  altArtId?: string;
}

export interface SearchOutcome {
  results: CardSearchResult[];
  error?: string;
}

interface YgoProSearchCard {
  id?: number | string;
  name?: string;
  type?: string;
  humanType?: string;
  desc?: string;
}

interface YgoCdbSearchCard {
  id?: number | string;
  artid?: number | string;
  cn_name?: string;
  sc_name?: string;
  md_name?: string;
  en_name?: string;
  text?: {
    types?: string;
    desc?: string;
    pdesc?: string;
  };
}

const MAX_RESULTS = 100;
const MAX_PAGES = 6;

const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/[\s\-_'’·・]/g, '');

function matchesQuery(card: CardSearchResult, query: string): boolean {
  const needle = normalize(query);
  if (!needle) return false;
  if (/^\d+$/.test(needle)) return card.cardId === needle;
  const haystack = normalize(`${card.name} ${card.description}`);
  return haystack.includes(needle);
}

function fromYgoPro(card: YgoProSearchCard): CardSearchResult | null {
  const cardId = String(card.id ?? '').trim();
  const name = card.name?.trim();
  if (!cardId || !name) return null;
  return {
    cardId,
    name,
    description: [card.humanType ?? card.type, card.desc].filter(Boolean).join('\n'),
    imageUrl: '',
    originalCardId: cardId,
  };
}

function fromYgoCdb(card: YgoCdbSearchCard): CardSearchResult | null {
  const cardId = String(card.id ?? '').trim();
  const name = (card.cn_name ?? card.sc_name ?? card.md_name ?? card.en_name ?? '').trim();
  if (!cardId || !name) return null;
  return {
    cardId,
    name,
    description: [card.text?.types, card.text?.desc, card.text?.pdesc]
      .filter(Boolean)
      .join('\n'),
    imageUrl: '',
    originalCardId: cardId,
    altArtId: card.artid ? String(card.artid) : undefined,
  };
}

async function fetchJson(url: string, options?: RequestInit) {
  if (!window.sandboxAPI?.fetchUrl) throw new Error('当前环境不支持远程检索');
  const res = await window.sandboxAPI.fetchUrl(url, options);
  if (!res.ok || !res.text) throw new Error(res.error ?? '远程检索失败');
  return JSON.parse(res.text) as unknown;
}

async function searchYgoCdb(query: string): Promise<CardSearchResult[]> {
  const collected: CardSearchResult[] = [];
  let start = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const url = `https://ygocdb.com/api/v0/?search=${encodeURIComponent(query)}&start=${start}`;
    const parsed = (await fetchJson(url)) as {
      result?: YgoCdbSearchCard[];
      next?: number;
    };
    const rows = Array.isArray(parsed.result) ? parsed.result : [];
    collected.push(
      ...rows.map(fromYgoCdb).filter((card): card is CardSearchResult => Boolean(card)),
    );

    const next = Number(parsed.next ?? 0);
    if (!next || next <= start || collected.length >= MAX_RESULTS * 2) break;
    start = next;
  }

  return collected.filter((card) => matchesQuery(card, query)).slice(0, MAX_RESULTS);
}

async function searchYgoProDeck(query: string): Promise<CardSearchResult[]> {
  const trimmed = query.trim();
  const param = /^\d+$/.test(trimmed) ? 'id' : 'fname';
  const url = `${YUGIOH_PRESET.cardInfoApi}?${param}=${encodeURIComponent(trimmed)}`;
  const parsed = (await fetchJson(url)) as { data?: YgoProSearchCard[] | YgoProSearchCard };
  const data = Array.isArray(parsed.data) ? parsed.data : parsed.data ? [parsed.data] : [];
  return data
    .map(fromYgoPro)
    .filter((card): card is CardSearchResult => card !== null && matchesQuery(card, query))
    .slice(0, MAX_RESULTS);
}

async function searchYgoproDirectory(query: string, directory: string): Promise<CardSearchResult[]> {
  if (!directory.trim()) throw new Error('请先在「视图 → 卡图设置」中设置游戏目录');
  if (!window.sandboxAPI?.searchLocalCardPool) {
    throw new Error('当前环境不支持本地卡池检索');
  }
  const res = await window.sandboxAPI.searchLocalCardPool({
    directory,
    keyword: query.trim(),
    limit: MAX_RESULTS,
  });
  if (!res.ok) throw new Error(res.error ?? '本地卡池检索失败');
  const rows = res.results ?? [];
  return rows
    .map((row) => ({
      cardId: String(row.id),
      name: row.name,
      description: row.desc,
      imageUrl: '',
      originalCardId: String(row.id),
    }))
    .filter((card) => matchesQuery(card, query))
    .slice(0, MAX_RESULTS);
}

export async function searchCards(
  query: string,
  source: CardSearchSource,
  gameDirectory: string,
): Promise<SearchOutcome> {
  const trimmed = query.trim();
  if (!trimmed) return { results: [] };

  if (source === 'ygopro') {
    try {
      const results = await searchYgoproDirectory(trimmed, gameDirectory);
      return { results, error: results.length === 0 ? '本地卡池没有找到匹配结果' : undefined };
    } catch (err) {
      return { results: [], error: String(err) };
    }
  }

  const remoteSources: CardSearchSource[] =
    source === 'ygocdb' ? ['ygocdb', 'ygoprodeck'] : ['ygoprodeck', 'ygocdb'];
  let lastError = '';

  for (const remote of remoteSources) {
    try {
      const results = remote === 'ygocdb'
        ? await searchYgoCdb(trimmed)
        : await searchYgoProDeck(trimmed);
      if (results.length > 0) return { results };
      lastError = '卡池中没有找到完整匹配的结果';
    } catch (err) {
      lastError = String(err);
    }
  }

  return { results: [], error: lastError || '没有找到匹配的卡片' };
}
