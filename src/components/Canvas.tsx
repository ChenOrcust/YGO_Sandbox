import { useEffect, useRef, useState } from 'react';
import { Group, Image as KonvaImage, Layer, Rect, Stage, Text } from 'react-konva';
import { cardsInZone, useSandbox } from '../store/useSandbox';
import type { CardInstance, Region } from '../types';
import { useCardImage } from '../utils/useCardImage';
import { MARKERS } from '../utils/markers';
import arcaneMat from '../assets/boards/arcane-mat.png';
import techMat from '../assets/boards/tech-mat.png';
import ironMat from '../assets/boards/iron-mat.png';

const CARD_W = 68;
const CARD_H = 96;
const CARD_BACK = './card-back.jpg';
const BACK_RATIO = 400 / 580;

const THEME = {
  stage: '#102320',
  region: '#1d3935',
  regionBorder: '#607e70',
  regionActive: '#f2d78c',
  label: '#a9c1ae',
  card: '#fdfaf2',
  cardText: '#20243a',
  cardBorder: '#7b86ab',
  cardSelected: '#f2d78c',
  shadow: '#030c0a',
  effect: '#4fd1a5',
  counter: '#ff6b7f',
};

const BACK_ZONES = new Set(['deck', 'extraDeck']);

function MarkerImage({ url, index, color }: { url: string; index: number; color?: string }) {
  const image = useImage(url);
  const x = 3 + (index % 3) * 21;
  const y = 3 + Math.floor(index / 3) * 21;
  return image ? <Group listening={false}><Rect x={x} y={y} width={20} height={20} cornerRadius={10} fill={color ?? '#283f42'} stroke="#e8d5a5" strokeWidth={1} /><KonvaImage image={image} x={x + 3} y={y + 3} width={14} height={14} /></Group> : null;
}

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
        if (e.evt.button !== 0) return;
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
      {String(card.state.custom.markers ?? '').split(',').filter(Boolean).map((id, index) => {
        const marker = MARKERS.find((item) => item.id === id);
        return marker ? <MarkerImage key={id} url={marker.url} color={marker.color} index={index} /> : null;
      })}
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
  const boardTheme = useSandbox((s) => s.boardTheme);
  const isTech = boardTheme === 'tech' || boardTheme === 'kenney-scifi';
  const isArcane = boardTheme === 'arcane' || boardTheme === 'vinish-fantasy' || boardTheme === 'annomotion-dark';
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
    <Group onClick={(e) => { if (e.evt.button === 0) onRegionClick(region.id); }} onTap={() => onRegionClick(region.id)}>
      <Rect
        x={region.x}
        y={region.y}
        width={region.w}
        height={region.h}
        fill={boardTheme === 'classic' ? (region.color ?? THEME.region) : isTech ? '#0c2537' : boardTheme === 'annomotion-dark' ? '#25282b' : '#27251e'}
        stroke={isActive ? THEME.regionActive : isTech ? '#509cb4' : boardTheme === 'annomotion-dark' ? '#93969a' : isArcane ? '#aa9060' : THEME.regionBorder}
        strokeWidth={isActive ? 2.5 : 1}
        cornerRadius={6}
        opacity={boardTheme === 'classic' ? 0.9 : 0.72}
        shadowColor={THEME.shadow}
        shadowBlur={isActive ? 10 : 4}
        shadowOpacity={isActive ? 0.6 : 0.35}
      />
      <Text
        x={region.x + 6}
        y={region.y + 4}
        text={`${region.name} (${cards.length})${totalCounters > 0 ? ` · 指示物 ${totalCounters}` : ''}`}
        fontSize={10}
        fill={boardTheme === 'annomotion-dark' ? '#d1d2d2' : isArcane ? '#e0cba5' : isTech ? '#a8d7df' : THEME.label}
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
  const boardTheme = useSandbox((s) => s.boardTheme);
  const isTech = boardTheme === 'tech' || boardTheme === 'kenney-scifi';
  const isArcane = boardTheme === 'arcane' || boardTheme === 'vinish-fantasy' || boardTheme === 'annomotion-dark';
  const boardBackground = useSandbox((s) => s.boardBackground);
  const backgroundImage = useImage(boardTheme === 'custom' ? boardBackground : null);
  const themedImage = useImage(boardTheme === 'annomotion-dark' ? ironMat : isArcane ? arcaneMat : isTech ? techMat : null);
  const setActiveZone = useSandbox((s) => s.setActiveZone);
  const setHeldCard = useSandbox((s) => s.setHeldCard);
  const placeCard = useSandbox((s) => s.placeCard);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const padding = 18;
  const minX = board.regions.length ? Math.min(...board.regions.map((r) => r.x)) - padding : 0;
  const minY = board.regions.length ? Math.min(...board.regions.map((r) => r.y)) - padding : 0;
  const maxX = board.regions.length ? Math.max(...board.regions.map((r) => r.x + r.w)) + padding : board.width;
  const maxY = board.regions.length ? Math.max(...board.regions.map((r) => r.y + r.h)) + padding : board.height;
  const contentWidth = Math.max(1, maxX - minX);
  const contentHeight = Math.max(1, maxY - minY);
  const imageRatio = backgroundImage ? Math.max(contentWidth / backgroundImage.width, contentHeight / backgroundImage.height) : 1;

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const update = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return;
      setScale(Math.min(width / contentWidth, height / contentHeight));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [contentWidth, contentHeight]);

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
    if (heldCardId) { setHeldCard(null); return; }
    const rect = wrapRef.current?.querySelector('.konvajs-content')?.getBoundingClientRect();
    onCardContext(
      id,
      (rect?.left ?? 0) + (x - minX) * scale,
      (rect?.top ?? 0) + (y - minY) * scale,
    );
  };

  return (
    <div ref={wrapRef} className="canvas-stage-wrap">
      <Stage
        width={contentWidth * scale}
        height={contentHeight * scale}
        scaleX={scale}
        scaleY={scale}
        onMouseMove={(e) => {
          const p = e.target.getStage()?.getPointerPosition();
          if (p) setPointer({ x: p.x / scale + minX, y: p.y / scale + minY });
        }}
        onMouseDown={(e) => {
          if (e.evt.button === 0 && e.target === e.target.getStage()) {
            setHeldCard(null);
          }
        }}
        onContextMenu={(e) => {
          e.evt.preventDefault();
          if (heldCardId) { setHeldCard(null); return; }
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
          <Rect x={0} y={0} width={contentWidth} height={contentHeight} fill={isTech ? '#081923' : isArcane ? '#191a17' : THEME.stage} />
          {themedImage && <KonvaImage image={themedImage} width={contentWidth} height={contentHeight} listening={false} />}
          {backgroundImage && boardTheme === 'custom' && <>
            <KonvaImage image={backgroundImage} x={(contentWidth - backgroundImage.width * imageRatio) / 2} y={(contentHeight - backgroundImage.height * imageRatio) / 2} width={backgroundImage.width * imageRatio} height={backgroundImage.height * imageRatio} listening={false} />
            <Rect width={contentWidth} height={contentHeight} fill="#081414" opacity={0.4} listening={false} />
          </>}
          <Group x={-minX} y={-minY}>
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
          </Group>
        </Layer>
      </Stage>
    </div>
  );
}
