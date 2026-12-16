import { MAX_SEATS, MIN_SEATS, type RoomView } from '@lastcard/shared';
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
      <ul className="seats">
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
