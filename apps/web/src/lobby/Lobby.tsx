import { MAX_SEATS, MIN_SEATS, type RoomView } from '@lastcard/shared';
import { HOUSE_RULES } from '../setup/rules';
import styles from './Lobby.module.css';
import { leaveRoom } from '../connection/socket';

interface Props {
  room: RoomView;
  onAddBot: () => void;
  onRemoveBot: (name: string) => void;
  onStart: () => void;
}

export function Lobby({ room, onAddBot, onRemoveBot, onStart }: Props) {
  const isHost = room.you === room.hostSeat;
  const seatCount = room.seats.length;

  return (
    <main className={styles.screen}>
      <p className={styles.label}>Room code</p>
      <p className={styles.code} data-testid="room-code">
        {room.code}
      </p>
      <p className={styles.hint}>Friends on the same network open this page and enter the code.</p>
      <ul className={styles.seats} aria-label="Players">
        {room.seats.map((seat, i) => (
          <li key={i}>
            <span>
              {seat.bot ? '🤖 ' : ''}
              {seat.name}
              {i === room.hostSeat ? ' · host' : ''}
              {i === room.you ? ' · you' : ''}
            </span>
            {isHost && seat.bot && (
              <button className="icon" aria-label={`Remove ${seat.name}`} onClick={() => onRemoveBot(seat.name)}>
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
      <section className={styles.houseRules} aria-label="House rules">
        <p className={styles.label}>House rules</p>
        <ul>
          {HOUSE_RULES.map(rule => (
            <li key={rule.key} data-on={room.rules[rule.key]}>
              <span>
                <strong>{rule.name}</strong>
                <span className={styles.hint}>{rule.description}</span>
              </span>
              <span className={styles.ruleState}>{room.rules[rule.key] ? 'On' : 'Off'}</span>
            </li>
          ))}
        </ul>
      </section>
      {isHost ? (
        <div className={styles.row}>
          <button disabled={seatCount >= MAX_SEATS} onClick={onAddBot}>
            Add bot
          </button>
          <button className="primary" disabled={seatCount < MIN_SEATS} onClick={onStart}>
            Start game
          </button>
        </div>
      ) : (
        <p className={styles.hint}>Waiting for the host to start…</p>
      )}
      <p className={styles.hint}>
        {seatCount} of {MIN_SEATS}–{MAX_SEATS} seats
      </p>
      <button onClick={leaveRoom}>Leave</button>
    </main>
  );
}
