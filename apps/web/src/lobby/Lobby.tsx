import { MAX_SEATS, MIN_SEATS, type RoomView } from '@lastcard/shared';
import { useState } from 'react';
import { FloatingCards } from '../landing/FloatingCards';
import { LeaveButton } from '../table/LeaveButton';
import { HouseRulesHelp } from '../setup/HouseRulesHelp';
import { NoRulesTile, RuleTile } from '../setup/RuleTile';
import { HOUSE_RULES } from '../setup/rules';
import { CountdownCancelled, StartCountdown } from './StartCountdown';
import { ShareButton } from './ShareButton';
import { StartModal } from './StartModal';
import styles from './Lobby.module.css';
import { leaveRoom } from '../connection/socket';

interface Props {
  room: RoomView;
  onStart: (bots: number) => void;
  onCancelStart: () => void;
}

export function Lobby({ room, onStart, onCancelStart }: Props) {
  const isHost = room.you === room.hostSeat;
  const seatCount = room.seats.length;
  const activeRules = HOUSE_RULES.filter(rule => room.rules[rule.key]);
  const counting = room.startMsLeft !== null;
  const [wasCounting, setWasCounting] = useState(counting);
  const [cancelled, setCancelled] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [wantedBots, setWantedBots] = useState(0);
  const minBots = Math.max(0, MIN_SEATS - seatCount);
  const maxBots = MAX_SEATS - seatCount;
  const bots = Math.min(Math.max(wantedBots, minBots), maxBots);
  const chooseBots = () => {
    setWantedBots(minBots);
    setChoosing(true);
  };
  const start = () => {
    setChoosing(false);
    onStart(bots);
  };
  if (counting !== wasCounting) {
    setWasCounting(counting);
    setCancelled(!counting && !isHost);
  }

  return (
    <main className={styles.screen}>
      <FloatingCards />
      <LeaveButton onClick={leaveRoom} stuck confirmShortcut />
      <HouseRulesHelp stuck />
      <div className={styles.codeHeader}>
        <p className={styles.label}>Room code</p>
        <p className={styles.label}>
          {seatCount} of {MIN_SEATS}–{MAX_SEATS} seats
        </p>
      </div>
      <div className={styles.codeRow}>
        <p className={styles.code} data-testid="room-code">
          {room.code}
        </p>
        <ShareButton code={room.code} />
      </div>
      <p className={styles.hint}>Send the link to your friends, or have them open this page and enter the code.</p>
      <ul className={styles.seats} aria-label="Players">
        {room.seats.map((seat, i) => (
          <li key={i}>{[seat.name, i === room.hostSeat && 'host', i === room.you && 'you'].filter(Boolean).join(' · ')}</li>
        ))}
      </ul>
      <section className={styles.houseRules} aria-label="House rules">
        <p className={styles.label}>House rules</p>
        {activeRules.length > 0 ? (
          <ul>
            {activeRules.map(rule => (
              <li key={rule.key}>
                <RuleTile rule={rule} on />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <ul>
              <li>
                <NoRulesTile />
              </li>
            </ul>
            <p className={styles.hint}>The game runs with the base rules.</p>
          </>
        )}
      </section>
      {isHost ? (
        <div className={styles.actions}>
          <button className="primary" onClick={chooseBots}>
            Start game
          </button>
        </div>
      ) : (
        <p className={styles.hint}>Waiting for the host to start…</p>
      )}
      {choosing && (
        <StartModal
          people={room.seats.map(seat => seat.name)}
          bots={bots}
          minBots={minBots}
          maxBots={maxBots}
          onBotsChange={setWantedBots}
          onStart={start}
          onClose={() => setChoosing(false)}
        />
      )}
      {cancelled && <CountdownCancelled onDone={() => setCancelled(false)} />}
      {room.startMsLeft !== null && <StartCountdown msLeft={room.startMsLeft} onCancel={isHost ? onCancelStart : undefined} />}
    </main>
  );
}
