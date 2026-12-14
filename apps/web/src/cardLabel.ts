import type { Card } from '@lastcard/shared';

const KIND_LABELS = { skip: 'skip', reverse: 'reverse', draw2: 'draw two', wild: 'wild', wild4: 'wild draw four' };

export function cardLabel(card: Card): string {
  if (card.kind === 'number') return `${card.color} ${card.value}`;
  const kind = KIND_LABELS[card.kind];
  return card.color ? `${card.color} ${kind}` : kind;
}
