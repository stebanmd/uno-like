import { COLORS, type Card, type CardKind, type Color } from '@lastcard/shared';

export type Rng = () => number;

export function createDeck(swapTwist = false, chaoticCards = false): Card[] {
  const deck: Card[] = [];
  const add = (kind: CardKind, color: Color | null, value: number | null = null) => deck.push({ id: deck.length, kind, color, value });
  for (const color of COLORS) {
    add('number', color, 0);
    for (let v = 1; v <= 9; v++) {
      add('number', color, v);
      add('number', color, v);
    }
    for (const kind of swapTwist ? (['skip', 'reverse', 'draw2', 'swap', 'twist'] as const) : (['skip', 'reverse', 'draw2'] as const)) {
      add(kind, color);
      add(kind, color);
    }
  }
  for (let i = 0; i < 4; i++) {
    add('wild', null);
    add('wild4', null);
  }
  if (chaoticCards) for (const kind of ['tnt', 'tnt', 'trap', 'trap', 'paint', 'paint'] as const) add(kind, null);
  return deck;
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
