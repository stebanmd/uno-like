import { MAX_SEATS, MIN_SEATS, type RoomView } from '@lastcard/shared';
import { HOUSE_RULES } from './rules';
import { leaveRoom } from './socket';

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
    <main className="screen lobby">
      <p className="label">Room code</p>
      <p className="code" data-testid="room-code">
        {room.code}
      </p>
      <p className="hint">Friends on the same network open this page and enter the code.</p>
      <ul className="seats" aria-label="Players">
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
      <section className="houseRules" aria-label="House rules">
        <p className="label">House rules</p>
        <ul>
          {HOUSE_RULES.map(rule => (
            <li key={rule.key} data-on={room.rules[rule.key]}>
              <span>
                <strong>{rule.name}</strong>
                <span className="hint">{rule.description}</span>
              </span>
              <span className="ruleState">{room.rules[rule.key] ? 'On' : 'Off'}</span>
            </li>
          ))}
        </ul>
      </section>
      {isHost ? (
        <div className="row">
          <button disabled={seatCount >= MAX_SEATS} onClick={onAddBot}>
            Add bot
          </button>
          <button className="primary" disabled={seatCount < MIN_SEATS} onClick={onStart}>
            Start game
          </button>
        </div>
      ) : (
        <p className="hint">Waiting for the host to start…</p>
      )}
      <p className="hint">
        {seatCount} of {MIN_SEATS}–{MAX_SEATS} seats
      </p>
      <button onClick={leaveRoom}>Leave</button>
    </main>
  );
}
