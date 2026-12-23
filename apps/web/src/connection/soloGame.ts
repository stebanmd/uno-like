import { Room } from '@lastcard/engine';
import { BOT_DELAY_MS, type Ack, type Move, type RoomView, type Rules } from '@lastcard/shared';

const YOU = 'you';

interface SoloOptions {
  name: string;
  rules: Rules;
  opponents: number;
  onRoom: (room: RoomView) => void;
  onNotice: (text: string) => void;
}

export function startSolo({ name, rules, opponents, onRoom, onNotice }: SoloOptions) {
  const report = (ack: Ack) => {
    if (!ack.ok) onNotice(ack.error);
  };
  const room: Room = new Room('SOLO', {
    solo: true,
    turnMs: 0,
    botDelayMs: BOT_DELAY_MS,
    rules,
    onUpdate: () => onRoom(structuredClone(room.viewFor(YOU))),
    onNotice,
  });
  report(room.join(YOU, name));
  report(room.start(YOU, opponents));
  return {
    start: (bots: number) => report(room.start(YOU, bots)),
    resume: () => report(room.resume(YOU)),
    move: (move: Move) => report(room.move(YOU, move)),
    dispose: () => room.dispose(),
  };
}
