import { COLORS, type Card as CardData, type GameView } from '@lastcard/shared';
import type { Ref } from 'react';
import { Card } from '../cards/Card';
import { cardLabel } from '../cards/cardLabel';
import styles from './Hand.module.css';

interface Props {
  view: GameView;
  myTurn: boolean;
  onPlay: (card: CardData, from: DOMRect) => void;
  ref?: Ref<HTMLDivElement>;
}

const SPECIAL_ORDER: CardData['kind'][] = ['number', 'skip', 'reverse', 'draw2', 'swap', 'twist', 'tnt', 'trap', 'paint', 'wild', 'wild4'];

const colorRank = (card: CardData) => (card.color ? COLORS.indexOf(card.color) : COLORS.length);

function handOrder(a: CardData, b: CardData) {
  return colorRank(a) - colorRank(b) || SPECIAL_ORDER.indexOf(a.kind) - SPECIAL_ORDER.indexOf(b.kind) || (a.value ?? 0) - (b.value ?? 0);
}

export function Hand({ view, myTurn, onPlay, ref }: Props) {
  return (
    <div
      ref={ref}
      className={styles.hand}
      data-my-turn={myTurn}
      data-testid="hand"
      onWheel={e => {
        e.currentTarget.scrollLeft += e.deltaY;
      }}
    >
      {view.hand.toSorted(handOrder).map(card => {
        const playable = myTurn && view.playable.includes(card.id);
        const raised = playable || view.jumpIn.includes(card.id);
        return (
          <button
            key={card.id}
            className={raised ? styles.playable : undefined}
            disabled={!playable}
            aria-label={cardLabel(card)}
            onClick={e => onPlay(card, e.currentTarget.getBoundingClientRect())}
          >
            <Card card={card} />
          </button>
        );
      })}
    </div>
  );
}
