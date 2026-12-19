import type { Card as CardData } from '@lastcard/shared';
import { useEffectEvent, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Card } from '../../cards/Card';
import styles from './FlyingCard.module.css';
import { FLIGHT_MS } from '@lastcard/shared';

interface Props {
  card: CardData | null;
  from: DOMRect;
  to: DOMRect;
  delay?: number;
  tilt?: number;
  duration?: number;
  onDone: () => void;
}

const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export function FlyingCard({ card, from, to, delay = 0, tilt = 0, duration = FLIGHT_MS, onDone }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const finish = useEffectEvent(onDone);

  const width = Math.max(from.width, to.width);
  const height = (width * to.height) / to.width;
  const end = centre(to);

  useLayoutEffect(() => {
    const start = centre(from);
    const landing = centre(to);
    const size = Math.max(from.width, to.width);
    const animation = ref.current!.animate(
      [
        { transform: `translate(${start.x - landing.x}px, ${start.y - landing.y}px) scale(${from.width / size}) rotate(-14deg)` },
        { transform: `scale(${to.width / size}) rotate(${tilt}deg)` },
      ],
      { duration, delay, fill: 'both', easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    );
    animation.onfinish = () => finish();
    return () => animation.cancel();
  }, [from, to, delay, tilt, duration]);

  const place = { left: end.x - width / 2, top: end.y - height / 2, '--w': `${width}px` } as CSSProperties;
  return (
    <div ref={ref} className={styles.flying} style={place} aria-hidden="true" data-testid={card ? undefined : 'draw-flight'}>
      <Card card={card} />
    </div>
  );
}
