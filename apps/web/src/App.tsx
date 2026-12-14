import { Landing } from './Landing';
import { Lobby } from './Lobby';
import { Table } from './Table';
import { Toasts } from './Toasts';
import { useRoom } from './useRoom';

export function App() {
  const r = useRoom();
  let screen;
  if (!r.room) screen = <Landing onSolo={r.playSolo} onCreate={r.createRoom} onJoin={r.joinRoom} />;
  else if (r.room.phase === 'lobby') screen = <Lobby room={r.room} onAddBot={r.addBot} onRemoveBot={r.removeBot} onStart={r.start} />;
  else screen = <Table room={r.room} actions={r} />;
  return (
    <>
      {screen}
      <Toasts notices={r.notices} onDismiss={r.dismissNotice} />
    </>
  );
}
