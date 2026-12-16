import { useState } from 'react';
import { useSound } from './audio/useSound';
import { Landing } from './Landing';
import { Lobby } from './Lobby';
import { loadStats, useRecordRounds } from './stats';
import { StatsScreen } from './StatsScreen';
import { Table } from './Table';
import { Toasts } from './Toasts';
import { useRoom } from './useRoom';

export function App() {
  const r = useRoom();
  const sound = useSound(r.room);
  const [showStats, setShowStats] = useState(false);
  useRecordRounds(r.room);
  let screen;
  if (!r.room && showStats) screen = <StatsScreen stats={loadStats()} onBack={() => setShowStats(false)} />;
  else if (!r.room) screen = <Landing onSolo={r.playSolo} onCreate={r.createRoom} onJoin={r.joinRoom} onStats={() => setShowStats(true)} />;
  else if (r.room.phase === 'lobby') screen = <Lobby room={r.room} onAddBot={r.addBot} onRemoveBot={r.removeBot} onStart={r.start} />;
  else screen = <Table room={r.room} actions={r} muted={sound.muted} onToggleMute={sound.toggleMuted} />;
  return (
    <>
      {screen}
      <Toasts notices={r.notices} onDismiss={r.dismissNotice} />
    </>
  );
}
