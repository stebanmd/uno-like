import type { Card as CardData } from '@lastcard/shared';
import { useEffectEvent, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Card } from './Card';
import styles from './Table.module.css';
import { FLIGHT_MS } from './timing';

interface Props {
  card: CardData | null;
  from: DOMRect;
  to: DOMRect;
  delay?: number;
  onDone: () => void;
}

const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export function FlyingCard({ card, from, to, delay = 0, onDone }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const finish = useEffectEvent(onDone);

  useLayoutEffect(() => {
    const start = centre(from);
    const end = centre(to);
    const scale = from.width / to.width;
    const animation = ref.current!.animate(
      [{ transform: `translate(${start.x - end.x}px, ${start.y - end.y}px) scale(${scale}) rotate(-14deg)` }, { transform: 'none' }],
      { duration: FLIGHT_MS, delay, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    );
    animation.onfinish = () => finish();
    return () => animation.cancel();
  }, [from, to, delay]);

  const place = { left: to.left, top: to.top, '--w': `${to.width}px` } as CSSProperties;
  return (
    <div ref={ref} className={styles.flying} style={place} aria-hidden="true" data-testid={card ? undefined : 'draw-flight'}>
      <Card card={card} />
    </div>
  );
}
