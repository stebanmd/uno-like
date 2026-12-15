import type { Card as CardData } from '@lastcard/shared';
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Card } from './Card';
import styles from './Table.module.css';

const FLIGHT_MS = 350;

interface Props { card: CardData; from: DOMRect; to: DOMRect; onDone: () => void }

const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export function FlyingCard({ card, from, to, onDone }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const start = centre(from);
    const end = centre(to);
    const scale = Math.min(1, from.width / to.width);
    const animation = ref.current!.animate(
      [
        { transform: `translate(${start.x - end.x}px, ${start.y - end.y}px) scale(${scale}) rotate(-14deg)` },
        { transform: 'none' },
      ],
      { duration: FLIGHT_MS, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    );
    animation.onfinish = onDone;
    return () => animation.cancel();
  }, []);

  const place = { left: to.left, top: to.top, '--w': `${to.width}px` } as CSSProperties;
  return (
    <div ref={ref} className={styles.flying} style={place} aria-hidden="true">
      <Card card={card} />
    </div>
  );
}
