import type { Board, Region, RegionKind } from '../types';

const cell = (
  id: string,
  name: string,
  x: number,
  y: number,
  kind: RegionKind = 'slot',
  color = '#2f3855',
): Region => ({ id, name, x, y, w: 100, h: 122, color, kind });

export const YUGIOH_BOARD: Board = {
  id: 'ygo-standard',
  name: '游戏王标准场地',
  width: 1100,
  height: 720,
  regions: [
    cell('extraMonster', '额外怪兽区1', 340, 18, 'slot', '#3b3557'),
    cell('extraMonster2', '额外怪兽区2', 580, 18, 'slot', '#3b3557'),
    { id: 'banished', name: '除外', x: 809, y: 29, w: 122, h: 100, color: '#4a3b52', kind: 'list' },
    cell('field', '场地魔法', 100, 148, 'slot', '#2c4a3c'),
    ...Array.from({ length: 5 }, (_, i) =>
      cell(`monster${i + 1}`, `怪兽区${i + 1}`, 220 + i * 120, 148),
    ),
    { id: 'gy', name: '墓地', x: 820, y: 148, w: 100, h: 122, color: '#3a3f4a', kind: 'list' },
    cell('extraDeck', '额外卡组', 100, 296, 'list', '#4a4050'),
    ...Array.from({ length: 5 }, (_, i) =>
      cell(`spell${i + 1}`, `魔陷区${i + 1}`, 220 + i * 120, 296, 'slot', '#2d3a45'),
    ),
    { id: 'deck', name: '卡组', x: 820, y: 296, w: 100, h: 122, color: '#3d4a5c', kind: 'list' },
    { id: 'hand', name: '手牌', x: 175, y: 480, w: 750, h: 116, color: '#2c3350', kind: 'hand' },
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
