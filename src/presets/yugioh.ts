import type { Board, Region, RegionKind } from '../types';

const cell = (
  id: string,
  name: string,
  x: number,
  y: number,
  kind: RegionKind = 'slot',
  color = '#232b4f',
): Region => ({ id, name, x, y, w: 100, h: 122, color, kind });

export const YUGIOH_BOARD: Board = {
  id: 'ygo-standard',
  name: '游戏王标准场地',
  width: 1100,
  height: 720,
  regions: [
    cell('extraMonster', '额外怪兽区1', 340, 0, 'slot', '#322c54'),
    cell('extraMonster2', '额外怪兽区2', 580, 0, 'slot', '#322c54'),
    { id: 'banished', name: '除外', x: 820, y: 0, w: 100, h: 122, color: '#493453', kind: 'list' },
    cell('field', '场地魔法', 100, 148, 'slot', '#1e4a43'),
    ...Array.from({ length: 5 }, (_, i) =>
      cell(`monster${i + 1}`, `怪兽区${i + 1}`, 220 + i * 120, 148),
    ),
    { id: 'gy', name: '墓地', x: 820, y: 148, w: 100, h: 122, color: '#1f294a', kind: 'list' },
    cell('extraDeck', '额外卡组', 100, 296, 'list', '#3d2d54'),
    cell('sideDeck', '副卡组', 100, 444, 'list', '#2c3b5e'),
    ...Array.from({ length: 5 }, (_, i) =>
      cell(`spell${i + 1}`, `魔陷区${i + 1}`, 220 + i * 120, 296, 'slot', '#1b3555'),
    ),
    { id: 'deck', name: '主卡组', x: 820, y: 296, w: 100, h: 122, color: '#233c5c', kind: 'list' },
    { id: 'hand', name: '手牌', x: 220, y: 444, w: 700, h: 122, color: '#20294d', kind: 'hand' },
  ],
};

export const YUGIOH_PRESET = {
  id: 'yugioh',
  name: '游戏王',
  board: YUGIOH_BOARD,
  cardNameApi: 'https://ygocdb.com/api/v0/cardset',
  cardInfoApi: 'https://db.ygoprodeck.com/api/v7/cardinfo.php',
  cardImageUrl: (passcode: string) => `https://images.ygoprodeck.com/images/cards/${passcode}.jpg`,
};
