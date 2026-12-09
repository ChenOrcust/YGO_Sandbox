import { useEffect, useRef, useState } from 'react';
import { Group, Image as KonvaImage, Layer, Rect, Stage, Text } from 'react-konva';
import { cardsInZone, useSandbox } from '../store/useSandbox';
import type { CardInstance, Region } from '../types';
import { useCardImage } from '../utils/useCardImage';

const CARD_W = 68;
const CARD_H = 96;
const CARD_BACK = './card-back.jpg';
const BACK_RATIO = 400 / 580;

const THEME = {
  stage: '#101426',
  region: '#232b4f',
  regionBorder: '#53649b',
  regionActive: '#f2d78c',
  label: '#9aa8cf',
  card: '#fdfaf2',
  cardText: '#20243a',
  cardBorder: '#7b86ab',
  cardSelected: '#f2d78c',
  shadow: '#050817',
  effect: '#4fd1a5',
  counter: '#ff6b7f',
};

const BACK_ZONES = new Set(['deck', 'extraDeck']);

function useImage(src: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    setImg(null);
    if (!src) return;
    let cancelled = false;
    const image = new window.Image();
    image.onload = () => {
      if (!cancelled) setImg(image);
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);
  return img;
}

function CardView({
  card,
  cx,
  cy,
  selected,
  held,
  onPick,
  onContext,
}: {
  card: CardInstance;
  cx: number;
  cy: number;
  selected: boolean;
  held: boolean;
  onPick: () => void;
  onContext: (x: number, y: number) => void;
}) {
  const { url: cardImageUrl } = useCardImage(card);
  const img = useImage(cardImageUrl);
  const backImg = useImage(CARD_BACK);
  const showBack = !card.faceUp;

  return (
    <Group
      name="card"
      x={cx}
      y={cy}
      offsetX={CARD_W / 2}
      offsetY={CARD_H / 2}
      rotation={card.defense ? 90 : 0}
      opacity={held ? 0.5 : 1}
      onClick={(e) => {
        e.cancelBubble = true;
        onPick();
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onPick();
      }}
      onContextMenu={(e) => {
        e.cancelBubble = true;
        e.evt.preventDefault();
        onContext(cx, cy);
      }}
    >
      <Rect
        width={CARD_W}
        height={CARD_H}
        fill={THEME.card}
        stroke={selected || held ? THEME.cardSelected : THEME.cardBorder}
        strokeWidth={selected || held ? 3 : 1}
        cornerRadius={5}
        shadowColor={THEME.shadow}
        shadowBlur={6}
        shadowOffsetY={2}
      />
      {showBack && backImg ? (
        <KonvaImage image={backImg} width={CARD_W - 6} height={CARD_H - 6} x={3} y={3} />
      ) : img ? (
        <KonvaImage image={img} width={CARD_W - 6} height={CARD_H - 6} x={3} y={3} />
      ) : (
        <Text x={5} y={12} width={CARD_W - 10} text={card.name} fontSize={11} fill={THEME.cardText} align="center" />
      )}
      {card.state.effectUsed && (
        <Text x={4} y={CARD_H - 34} text="已发动" fontSize={9} fill={THEME.effect} />
      )}
      {card.state.counters > 0 && (
        <Text x={4} y={CARD_H - 20} text={`指示物 ${card.state.counters}`} fontSize={9} fill={THEME.counter} />
      )}
    </Group>
  );
}

function ZoneBackMark({ region }: { region: Region }) {
  const img = useImage(CARD_BACK);
  if (!img) return null;

  const availW = region.w - 16;
  const availH = region.h - 28;
  let w = availW;
  let h = w / BACK_RATIO;
  if (h > availH) {
    h = availH;
    w = h * BACK_RATIO;
  }

  return (
    <KonvaImage
      image={img}
      x={region.x + (region.w - w) / 2}
      y={region.y + 20 + (region.h - 20 - h) / 2}
      width={w}
      height={h}
      opacity={0.95}
      listening={false}
    />
  );
}

function RegionView({
  region,
  cards,
  selectedId,
  heldCardId,
  onRegionClick,
  onCardPick,
  onCardContext,
}: {
  region: Region;
  cards: CardInstance[];
  selectedId: string | null;
  heldCardId: string | null;
  onRegionClick: (zone: string) => void;
  onCardPick: (id: string) => void;
  onCardContext: (id: string, x: number, y: number) => void;
}) {
  const activeZone = useSandbox((s) => s.activeZone);
  const isActive = region.id === activeZone;
  const isHand = region.kind === 'hand';
  const isList = region.kind === 'list';
  const totalCounters = cards.reduce((sum, c) => sum + c.state.counters, 0);

  const spacing = isHand ? Math.min(CARD_W + 4, (region.w - 12) / Math.max(cards.length, 1)) : CARD_W + 6;
  const perRow = Math.max(1, Math.floor((region.w - 12) / (CARD_W + 6)));

  // slot 格子：只显示 stackIndex 最大的一张；list：显示卡背标识；hand：直接铺开
  const topCard = cards.reduce<CardInstance | null>(
    (top, card) => (!top || card.stackIndex > top.stackIndex ? card : top),
    null,
  );
  const displayCards = isHand ? cards.slice(-20) : !isList && topCard ? [topCard] : [];

  const handleCardPick = (card: CardInstance) => {
    if (heldCardId) onRegionClick(region.id);
    else onCardPick(card.instanceId);
  };

  return (
    <Group onClick={() => onRegionClick(region.id)} onTap={() => onRegionClick(region.id)}>
      <Rect
        x={region.x}
        y={region.y}
        width={region.w}
        height={region.h}
        fill={region.color ?? THEME.region}
        stroke={isActive ? THEME.regionActive : THEME.regionBorder}
        strokeWidth={isActive ? 2.5 : 1}
        cornerRadius={6}
        opacity={0.9}
        shadowColor={THEME.shadow}
        shadowBlur={isActive ? 10 : 4}
        shadowOpacity={isActive ? 0.6 : 0.35}
      />
      <Text
        x={region.x + 6}
        y={region.y + 4}
        text={`${region.name} (${cards.length})${totalCounters > 0 ? ` · 指示物 ${totalCounters}` : ''}`}
        fontSize={10}
        fill={THEME.label}
        listening={false}
      />
      {BACK_ZONES.has(region.id) && <ZoneBackMark region={region} />}
      {displayCards.map((card) => {
        if (isHand) {
          const i = displayCards.indexOf(card);
          return (
            <CardView
              key={card.instanceId}
              card={card}
              cx={region.x + 6 + CARD_W / 2 + i * spacing}
              cy={region.y + 20 + (region.h - 20) / 2}
              selected={card.instanceId === selectedId}
              held={card.instanceId === heldCardId}
              onPick={() => handleCardPick(card)}
              onContext={(cx, cy) => onCardContext(card.instanceId, cx, cy)}
            />
          );
        }
        return (
          <CardView
            key={card.instanceId}
            card={card}
            cx={region.x + region.w / 2}
            cy={region.y + 20 + (region.h - 20) / 2}
            selected={card.instanceId === selectedId}
            held={card.instanceId === heldCardId}
            onPick={() => handleCardPick(card)}
            onContext={(cx, cy) => onCardContext(card.instanceId, cx, cy)}
          />
        );
      })}
    </Group>
  );
}

export interface CanvasProps {
  onCounterCard: (id: string) => void;
  onCardContext: (id: string, x: number, y: number) => void;
}

export function Canvas({ onCounterCard, onCardContext }: CanvasProps) {
  const cards = useSandbox((s) => s.cards);
  const selectedId = useSandbox((s) => s.selectedId);
  const heldCardId = useSandbox((s) => s.heldCardId);
  const counterMode = useSandbox((s) => s.counterMode);
  const board = useSandbox((s) => s.board);
  const setActiveZone = useSandbox((s) => s.setActiveZone);
  const setHeldCard = useSandbox((s) => s.setHeldCard);
  const placeCard = useSandbox((s) => s.placeCard);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const update = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return;
      setScale(Math.max(0.25, Math.min(width / board.width, height / board.height)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [board.width, board.height]);

  const heldCard = cards.find((c) => c.instanceId === heldCardId);

  const handleRegionClick = (zone: string) => {
    if (heldCardId) {
      placeCard(heldCardId, zone);
    } else {
      setActiveZone(zone);
    }
  };

  const handleCardPick = (id: string) => {
    if (counterMode) {
      onCounterCard(id);
      return;
    }
    setHeldCard(id);
  };

  const handleCardContext = (id: string, x: number, y: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    onCardContext(
      id,
      (rect?.left ?? 0) + x * scale,
      (rect?.top ?? 0) + y * scale,
    );
  };

  return (
    <div ref={wrapRef} className="canvas-stage-wrap">
      <Stage
        width={board.width * scale}
        height={board.height * scale}
        scaleX={scale}
        scaleY={scale}
        onMouseMove={(e) => {
          const p = e.target.getStage()?.getPointerPosition();
          if (p) setPointer({ x: p.x / scale, y: p.y / scale });
        }}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage()) {
            setHeldCard(null);
          }
        }}
        onContextMenu={(e) => {
          e.evt.preventDefault();
          const target = e.target;
          const hitCard =
            target.name() === 'card' ||
            target.getAncestors?.().some((node) => node.name() === 'card');
          if (hitCard) return;
          setHeldCard(null);
          setActiveZone(null);
        }}
      >
        <Layer>
          <Rect x={0} y={0} width={board.width} height={board.height} fill={THEME.stage} />
          {board.regions.map((region) => (
            <RegionView
              key={region.id}
              region={region}
              cards={cardsInZone(cards, region.id)}
              selectedId={selectedId}
              heldCardId={heldCardId}
              onRegionClick={handleRegionClick}
              onCardPick={handleCardPick}
              onCardContext={handleCardContext}
            />
          ))}
          {heldCard && (
            <Group
              x={pointer.x - CARD_W / 2}
              y={pointer.y - CARD_H / 2}
              listening={false}
              opacity={0.85}
            >
              <Rect
                width={CARD_W}
                height={CARD_H}
                fill={THEME.card}
                stroke={THEME.cardSelected}
                strokeWidth={3}
                cornerRadius={5}
                shadowColor={THEME.shadow}
                shadowBlur={12}
                shadowOffsetY={3}
              />
              <Text x={5} y={40} width={CARD_W - 10} text={heldCard.name} fontSize={11} fill={THEME.cardText} align="center" />
            </Group>
          )}
        </Layer>
      </Stage>
    </div>
  );
}
