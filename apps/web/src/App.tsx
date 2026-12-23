import type { Rules } from '@lastcard/shared';
import { useState } from 'react';
import { useSound } from './audio/useSound';
import { clearData, loadNoticeSeen, saveNoticeSeen } from './connection/identity';
import { Landing } from './landing/Landing';
import { Lobby } from './lobby/Lobby';
import { PrivacyNotice } from './privacy/PrivacyNotice';
import { PrivacyScreen } from './privacy/PrivacyScreen';
import { useShortcuts } from './keyboard/useShortcuts';
import { loadRules, saveRules } from './setup/rules';
import { Setup } from './setup/Setup';
import { loadRivals, loadStats, useRecordRounds } from './stats';
import { StatsScreen } from './StatsScreen';
import { Table } from './table/Table';
import { Toasts } from './Toasts';
import { HowToPlay } from './tutorial/HowToPlay';
import { useRoom } from './connection/useRoom';

const eraseData = () => {
  clearData();
  location.reload();
};

export function App() {
  const r = useRoom();
  const sound = useSound(r.room);
  const [showStats, setShowStats] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [noticeSeen, setNoticeSeen] = useState(loadNoticeSeen);
  useRecordRounds(r.room);
  useShortcuts();
  const [setup, setSetup] = useState<{ mode: 'solo' | 'room'; name: string } | null>(null);
  const confirmSetup = (rules: Rules, opponents: number) => {
    saveRules(rules);
    if (setup!.mode === 'solo') r.playSolo(setup!.name, rules, opponents);
    else r.createRoom(setup!.name, rules);
    setSetup(null);
  };
  const acceptNotice = () => {
    saveNoticeSeen();
    setNoticeSeen(true);
  };
  let screen;
  if (!r.room && showHowToPlay) screen = <HowToPlay onBack={() => setShowHowToPlay(false)} />;
  else if (!r.room && showPrivacy) screen = <PrivacyScreen onBack={() => setShowPrivacy(false)} onClear={eraseData} />;
  else if (!r.room && showStats) screen = <StatsScreen stats={loadStats()} rivals={loadRivals()} onBack={() => setShowStats(false)} />;
  else if (!r.room && setup)
    screen = <Setup mode={setup.mode} initialRules={loadRules()} onConfirm={confirmSetup} onBack={() => setSetup(null)} />;
  else if (!r.room)
    screen = (
      <Landing
        onSolo={name => setSetup({ mode: 'solo', name })}
        onCreate={name => setSetup({ mode: 'room', name })}
        onJoin={r.joinRoom}
        onStats={() => setShowStats(true)}
        onHowToPlay={() => setShowHowToPlay(true)}
        onPrivacy={() => setShowPrivacy(true)}
      />
    );
  else if (r.room.phase === 'lobby') screen = <Lobby room={r.room} onStart={r.start} onCancelStart={r.cancelStart} />;
  else screen = <Table room={r.room} actions={r} muted={sound.muted} onToggleMute={sound.toggleMuted} onLeave={r.leave} />;
  return (
    <>
      {screen}
      {!r.room && !showHowToPlay && !showPrivacy && !showStats && !setup && !noticeSeen && (
        <PrivacyNotice onDetails={() => setShowPrivacy(true)} onAccept={acceptNotice} />
      )}
      <Toasts notices={r.notices} offline={r.offline} onDismiss={r.dismissNotice} />
    </>
  );
}
