import type { Card as CardData, GameView } from '@lastcard/shared';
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
      {view.hand.map(card => {
        const playable = myTurn && view.playable.includes(card.id);
        return (
          <button
            key={card.id}
            className={playable ? styles.playable : undefined}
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
