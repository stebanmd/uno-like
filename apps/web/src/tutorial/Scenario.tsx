import type { RoomView } from '@lastcard/shared';
import { useEffect, useState } from 'react';
import { useSound } from '../audio/useSound';
import { Table } from '../table/Table';
import { scheduleTaps, type Tap } from './taps';

interface Props {
  steps: RoomView[];
  taps?: Tap[];
}

const ignoreMove = () => {};
const NO_TAPS: Tap[] = [];

function ScenarioRun({ steps, taps = NO_TAPS, onRestart }: Props & { onRestart: () => void }) {
  const [step, setStep] = useState(0);
  const room = steps[step];
  const sound = useSound(room);
  const last = step === steps.length - 1;
  useEffect(() => scheduleTaps(taps, step), [taps, step]);
  return (
    <>
      <Table
        room={room}
        actions={{ move: ignoreMove, start: ignoreMove, resume: ignoreMove }}
        muted={sound.muted}
        onToggleMute={sound.toggleMuted}
        onLeave={ignoreMove}
      />
      <div style={{ position: 'fixed', top: 8, left: 60, zIndex: 30, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span>
          Step {step + 1} of {steps.length}
        </span>
        <button className="primary" disabled={last} onClick={() => setStep(step + 1)}>
          Next
        </button>
        <button onClick={onRestart}>Restart</button>
      </div>
    </>
  );
}

export function Scenario({ steps, taps }: Props) {
  const [run, setRun] = useState(0);
  return <ScenarioRun key={run} steps={steps} taps={taps} onRestart={() => setRun(run + 1)} />;
}
