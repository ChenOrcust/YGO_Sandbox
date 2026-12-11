import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSandbox } from '../store/useSandbox';
import type { CardInstance } from '../types';
import { searchCards, type CardSearchResult, type CardSearchSource } from '../utils/cardSearch';
import { useCardImage } from '../utils/useCardImage';

type DeckZone = 'deck' | 'sideDeck';

interface CardSearchModalProps {
  onClose: () => void;
}

function SearchResultRow({
  result,
  selected,
  onSelect,
  onContext,
}: {
  result: CardSearchResult;
  selected: boolean;
  onSelect: () => void;
  onContext: (x: number, y: number) => void;
}) {
  const tempCard: CardInstance = useMemo(
    () => ({
      instanceId: `search-${result.cardId}`,
      cardId: result.cardId,
      originalCardId: result.originalCardId ?? result.cardId,
      altArtId: result.altArtId,
      name: result.name,
      description: result.description,
      imageUrl: result.imageUrl,
      fallbackText: result.name,
      zone: 'deck',
      stackIndex: 0,
      rotation: 0,
      scale: 1,
      faceUp: true,
      defense: false,
      homeZone: 'deck',
      homeIndex: 0,
      state: { effectUsed: false, counters: 0, custom: {} },
    }),
    [result],
  );
  const imageUrl = useCardImage(tempCard).url;

  return (
    <button
      className={`search-result ${selected ? 'selected' : ''}`}
      onClick={onSelect}
      onContextMenu={(e) => {
        e.preventDefault();
        onContext(e.clientX, e.clientY);
      }}
    >
      <span className="search-thumb">
        {imageUrl ? <img src={imageUrl} alt="" /> : <span className="search-thumb-fallback">无图</span>}
      </span>
      <span className="search-info">
        <span className="search-name">{result.name}</span>
        <span className="search-meta">卡密 {result.cardId}</span>
        <span className="search-desc">{result.description || '暂无效果文本'}</span>
      </span>
    </button>
  );
}

export function CardSearchModal({ onClose }: CardSearchModalProps) {
  const gameDirectory = useSandbox((s) => s.gameDirectory);
  const addCards = useSandbox((s) => s.addCards);

  const [query, setQuery] = useState('');
  const [source, setSource] = useState<CardSearchSource>('ygocdb');
  const [results, setResults] = useState<CardSearchResult[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [context, setContext] = useState<{ cardId: string; x: number; y: number } | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const runSearch = useCallback(async () => {
    if (!query.trim()) return;
    setBusy(true);
    setMessage('');
    setContext(null);
    const outcome = await searchCards(query, source, gameDirectory);
    setResults(outcome.results);
    setSelectedIds(new Set());
    setBusy(false);
    setMessage(
      outcome.results.length > 0
        ? `找到 ${outcome.results.length} 张卡${outcome.error ? `（${outcome.error}）` : ''}`
        : (outcome.error ?? '没有找到匹配的卡片'),
    );
  }, [query, source, gameDirectory]);

  const toggleSelected = (cardId: string) => {
    setContext(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  };

  const addResults = (cards: CardSearchResult[], zone: DeckZone) => {
    if (cards.length === 0) return;
    addCards(
      cards.map((card) => ({
        cardId: card.cardId,
        originalCardId: card.originalCardId ?? card.cardId,
        altArtId: card.altArtId,
        name: card.name,
        description: card.description,
        imageUrl: card.imageUrl,
        customImageRef: undefined,
      })),
      zone,
      1,
    );
    const zoneName = zone === 'deck' ? '主卡组' : '副卡组';
    setMessage(`已加入 ${cards.length} 张到${zoneName}`);
    setContext(null);
    setSelectedIds(new Set());
  };

  const addSelected = (zone: DeckZone) => {
    addResults(results.filter((card) => selectedIds.has(card.cardId)), zone);
  };

  const addSingle = (cardId: string, zone: DeckZone) => {
    const card = results.find((item) => item.cardId === cardId);
    if (card) addResults([card], zone);
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="search-modal" onClick={() => setContext(null)}>
        <div className="modal-header">
          <div className="modal-title">卡片检索</div>
          <button onClick={onClose}>关闭</button>
        </div>

        <div className="search-toolbar">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void runSearch()}
            placeholder="搜索卡名 / 关键字 / 卡密"
            aria-label="搜索关键词"
          />
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as CardSearchSource)}
            title="卡池来源"
            aria-label="卡池来源"
          >
            <option value="ygocdb">中文卡池（百鸽）</option>
            <option value="ygoprodeck">英文卡池（YGOPRODeck）</option>
            <option value="ygopro">本地 YGOPRO 卡池</option>
          </select>
          <button className="primary" onClick={() => void runSearch()} disabled={busy || !query.trim()}>
            {busy ? '搜索中…' : '搜索'}
          </button>
        </div>

        <div className="search-hint">
          默认从完整中文卡池检索；关键词按完整短语匹配，不会命中只包含单个字的卡。也可切换英文卡池或本地 YGOPRO 卡池。点击结果可多选，右键单张结果可直接加入主卡组或副卡组；弹窗不会关闭，可继续检索和加入。
        </div>

        <div className="search-results">
          {results.length === 0 ? (
            <div className="empty muted">输入关键词后搜索卡片。</div>
          ) : (
            results.map((result) => (
              <SearchResultRow
                key={result.cardId}
                result={result}
                selected={selectedIds.has(result.cardId)}
                onSelect={() => toggleSelected(result.cardId)}
                onContext={(x, y) => setContext({ cardId: result.cardId, x, y })}
              />
            ))
          )}
        </div>

        <div className="search-footer">
          <span className="muted">已选 {selectedIds.size} 张</span>
          {message && <span className="muted">{message}</span>}
          <button className="primary" onClick={() => addSelected('deck')} disabled={selectedIds.size === 0}>
            加入主卡组
          </button>
          <button className="accent" onClick={() => addSelected('sideDeck')} disabled={selectedIds.size === 0}>
            加入副卡组
          </button>
        </div>

        {context && (
          <div
            className="search-context-menu"
            style={{ left: context.x, top: context.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => addSingle(context.cardId, 'deck')}>加入主卡组</button>
            <button onClick={() => addSingle(context.cardId, 'sideDeck')}>加入副卡组</button>
            <button onClick={() => setContext(null)}>取消</button>
          </div>
        )}
      </div>
    </div>
  );
}
