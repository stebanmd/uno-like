import type { SeatView } from '@lastcard/shared';
import type { CSSProperties, ReactNode, Ref } from 'react';
import { Card } from '../cards/Card';
import { cardsFallen } from '../landing/FloatingCards';
import styles from './OpponentSeat.module.css';

function fanStyle(index: number, count: number): CSSProperties {
  const step = count > 1 ? Math.min(10, 70 / (count - 1)) : 0;
  return { '--a': `${(index - (count - 1) / 2) * step}deg`, '--i': index } as CSSProperties;
}

function CardFan({ count, showCount }: { count: number; showCount?: boolean }) {
  return (
    <div
      className={styles.cardFan}
      data-fallen={cardsFallen.untilReload || undefined}
      role="img"
      aria-label={`${count} ${count === 1 ? 'card' : 'cards'}`}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} style={fanStyle(i, count)}>
          <Card card={null} />
        </span>
      ))}
      {showCount && (
        <b className={styles.count} aria-hidden data-testid="seat-count">
          {count}
        </b>
      )}
    </div>
  );
}

interface Props {
  seat: SeatView;
  host: boolean;
  count: number;
  active: boolean;
  showCount?: boolean;
  timer?: ReactNode;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
  onPick?: () => void;
  children?: ReactNode;
}

export function OpponentSeat({ seat, host, count, active, showCount, timer, style, ref, onPick, children }: Props) {
  return (
    <div ref={ref} className={styles.seat} data-active={active} data-offline={!seat.connected} data-pickable={!!onPick} style={style}>
      <span className={styles.seatName}>
        {seat.bot || seat.takenOver ? '🤖 ' : ''}
        {host ? '👑 ' : ''}
        {seat.name}
      </span>
      <CardFan count={count} showCount={showCount} />
      {timer}
      {onPick && <button className={styles.pick} aria-label={`Swap hands with ${seat.name}`} onClick={onPick} />}
      {children}
    </div>
  );
}
