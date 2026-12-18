import type { RoomView } from '@lastcard/shared';
import { useEffect, useState } from 'react';
import { Table } from '../table/Table';
import { scheduleTaps, type Tap } from './taps';

const FIRST_STEP_MS = 2500;
const STEP_MS = 5000;
const LAST_STEP_MS = 4000;

const ignoreMove = () => {};
const NO_TAPS: Tap[] = [];
const actions = { move: ignoreMove, start: ignoreMove, resume: ignoreMove };

function Run({ steps, taps = NO_TAPS, onEnd }: { steps: RoomView[]; taps?: Tap[]; onEnd: () => void }) {
  const [step, setStep] = useState(0);
  const room = steps[step];
  const [muted, setMuted] = useState(false);
  const last = step === steps.length - 1;
  useEffect(() => {
    const tapped = taps.some(tap => tap.step === step);
    const wait = last ? LAST_STEP_MS : step === 0 && !tapped ? FIRST_STEP_MS : STEP_MS;
    const timer = setTimeout(last ? onEnd : () => setStep(step + 1), wait);
    const cancelTaps = scheduleTaps(taps, step);
    return () => {
      clearTimeout(timer);
      cancelTaps();
    };
  }, [step, last, taps, onEnd]);
  return <Table room={room} actions={actions} muted={muted} onToggleMute={() => setMuted(!muted)} onLeave={ignoreMove} />;
}

export function ExampleLoop({ steps, taps }: { steps: RoomView[]; taps?: Tap[] }) {
  const [run, setRun] = useState(0);
  return <Run key={run} steps={steps} taps={taps} onEnd={() => setRun(run + 1)} />;
}
