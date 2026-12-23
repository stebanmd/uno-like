import { Room, type RoomSnapshot } from '@lastcard/engine';
import { BOT_DELAY_MS, type Ack, type Move, type RoomView, type Rules } from '@lastcard/shared';
import { clearSolo, loadSolo, saveSolo } from './identity';

const YOU = 'you';
const SAVE_VERSION = 1;

interface SoloCallbacks {
  onRoom: (room: RoomView) => void;
  onNotice: (text: string) => void;
}
interface SoloOptions extends SoloCallbacks {
  name: string;
  rules: Rules;
  opponents: number;
}

function soloRoom({ onRoom, onNotice }: SoloCallbacks, rules?: Rules) {
  const room: Room = new Room('SOLO', {
    solo: true,
    turnMs: 0,
    botDelayMs: BOT_DELAY_MS,
    rules,
    onUpdate: () => {
      if (room.game) saveSolo(JSON.stringify({ version: SAVE_VERSION, ...room.snapshot() }));
      onRoom(structuredClone(room.viewFor(YOU)));
    },
    onNotice,
  });
  const report = (ack: Ack) => {
    if (!ack.ok) onNotice(ack.error);
  };
  return {
    room,
    report,
    controls: {
      start: (bots: number) => report(room.start(YOU, bots)),
      resume: () => report(room.resume(YOU)),
      move: (move: Move) => report(room.move(YOU, move)),
      dispose: () => room.dispose(),
    },
  };
}

export function startSolo({ name, rules, opponents, ...callbacks }: SoloOptions) {
  const { room, report, controls } = soloRoom(callbacks, rules);
  report(room.join(YOU, name));
  report(room.start(YOU, opponents));
  return controls;
}

export function resumeSolo(callbacks: SoloCallbacks) {
  const saved = loadSolo();
  if (!saved) return null;
  const { room, controls } = soloRoom(callbacks);
  try {
    const { version, ...snapshot } = JSON.parse(saved) as RoomSnapshot & { version: number };
    if (version !== SAVE_VERSION) throw new Error('Saved by another version of the game');
    room.restore(snapshot);
    return controls;
  } catch {
    room.dispose();
    clearSolo();
    return null;
  }
}
