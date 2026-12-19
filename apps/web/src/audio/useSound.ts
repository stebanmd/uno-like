import type { RoomView } from '@lastcard/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadMuted, saveMuted } from '../connection/identity';
import { useForgetOnReconnect } from '../connection/useForgetOnReconnect';
import { playSfx, setMusicOn, setMuted, stopDefeat, stopJumpIn } from './engine';
import { turnSound } from './turnSound';

const isVisible = () => document.visibilityState === 'visible';

export function useSound(room: RoomView | null) {
  const [muted, setMutedState] = useState(loadMuted);
  const [visible, setVisible] = useState(isVisible);
  const previous = useRef<RoomView | null>(null);
  const playing = room?.phase === 'playing';
  useForgetOnReconnect(previous);

  useEffect(() => {
    const onChange = () => setVisible(isVisible());
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  useEffect(() => setMusicOn(playing && visible), [playing, visible]);

  useEffect(() => {
    const cues = room ? turnSound(previous.current, room) : [];
    if (room?.phase !== 'finished') stopDefeat();
    if (room?.jumpInMsLeft == null) stopJumpIn();
    cues.forEach(cue => playSfx(cue.sfx, cue.delayMs, cue.durationMs));
    previous.current = room;
  }, [room]);

  useEffect(() => {
    setMuted(muted);
    saveMuted(muted);
  }, [muted]);

  const toggleMuted = useCallback(() => setMutedState(m => !m), []);
  return { muted, toggleMuted };
}
