import type { Card, Color } from '@lastcard/shared';

export const colorName = (color: Color) => color[0].toUpperCase() + color.slice(1);

const KIND_LABELS = { skip: 'skip', reverse: 'reverse', draw2: 'draw two', wild: 'wild', wild4: 'wild draw four' };

export function cardLabel(card: Card): string {
  if (card.kind === 'number') return `${card.color} ${card.value}`;
  const kind = KIND_LABELS[card.kind];
  return card.color ? `${card.color} ${kind}` : kind;
}
