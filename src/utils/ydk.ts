import type { DeckEntry } from '../types';

export interface ParsedDeck {
  main: DeckEntry[];
  extra: DeckEntry[];
  side: DeckEntry[];
}

export function parseYdk(text: string): ParsedDeck {
  const counts = {
    main: new Map<string, number>(),
    extra: new Map<string, number>(),
    side: new Map<string, number>(),
  };
  let section: keyof typeof counts = 'main';

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#main')) {
      section = 'main';
      continue;
    }
    if (line.startsWith('#extra')) {
      section = 'extra';
      continue;
    }
    if (line.startsWith('!side')) {
      section = 'side';
      continue;
    }
    if (line.startsWith('#')) continue;
    if (!/^\d+$/.test(line)) continue;
    const bucket = counts[section];
    bucket.set(line, (bucket.get(line) ?? 0) + 1);
  }

  const toEntries = (key: keyof typeof counts): DeckEntry[] =>
    [...counts[key].entries()].map(([passcode, count]) => ({ passcode, count, section: key }));

  return {
    main: toEntries('main'),
    extra: toEntries('extra'),
    side: toEntries('side'),
  };
}
