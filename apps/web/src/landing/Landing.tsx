import type { Card as CardData } from '@lastcard/shared';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Card } from '../cards/Card';
import { getName } from '../connection/identity';
import styles from './Landing.module.css';

interface Props {
  onSolo: (name: string) => void;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
  onStats: () => void;
  onHowToPlay: () => void;
}

type Tab = 'play' | 'join';

const FLOATING: CardData[] = [
  { id: -1, kind: 'number', color: 'red', value: 7 },
  { id: -2, kind: 'reverse', color: 'blue', value: null },
  { id: -3, kind: 'draw2', color: 'green', value: null },
  { id: -4, kind: 'skip', color: 'yellow', value: null },
];

const LAST_STROKE =
  'M98 14 C84 38 58 72 34 88 C22 96 10 96 12 90 C14 84 28 84 44 88 C60 92 80 91 93 84 M123 64 C117 56 98 60 94 76 C90 90 105 92 114 82 C118 77 122 70 125 61 C122 72 117 84 118 88 C119 92 126 90 130 84 C136 78 140 68 142 62 C150 72 154 86 140 90 C133 92 130 88 134 86 C144 88 154 86 160 80 C166 72 170 46 174 30 L166 84 C166 93 178 91 190 82';
const T_BAR = 'M154 50 C166 46 178 44 192 44';

function ScriptLast() {
  return (
    <svg className={styles.script} viewBox="0 0 200 90" role="img" aria-label="Last">
      <path d={LAST_STROKE} />
      <path d={T_BAR} />
    </svg>
  );
}

export function Landing({ onSolo, onCreate, onJoin, onStats, onHowToPlay }: Props) {
  const [name, setName] = useState(getName);
  const [code, setCode] = useState('');
  const [tab, setTab] = useState<Tab>('play');
  const hasName = name.trim().length > 0;

  const join = (e: FormEvent) => {
    e.preventDefault();
    onJoin(code, name);
  };
  const switchTabWithArrows = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = tab === 'play' ? 'join' : 'play';
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  const tabProps = (id: Tab) => ({
    role: 'tab',
    id: `tab-${id}`,
    'aria-selected': tab === id,
    'aria-controls': tab === id ? `panel-${id}` : undefined,
    tabIndex: tab === id ? 0 : -1,
    onClick: () => setTab(id),
  });

  return (
    <main className={styles.landing}>
      <div className={styles.floating} aria-hidden="true">
        {FLOATING.map(card => (
          <div key={card.id} className={styles.float}>
            <Card card={card} />
          </div>
        ))}
      </div>
      <h1 className={styles.title}>
        <ScriptLast />
        <span className={styles.card}>
          <span>C</span>
          <span>a</span>
          <span>r</span>
          <span>d</span>
        </span>
      </h1>
      <div className={styles.panel}>
        <div className={styles.tabs} role="tablist" aria-label="Game mode" onKeyDown={switchTabWithArrows}>
          <button {...tabProps('play')}>Play</button>
          <button {...tabProps('join')}>Join</button>
        </div>
        <label className={styles.field}>
          Your name
          <input value={name} onChange={e => setName(e.target.value)} maxLength={20} autoComplete="nickname" />
        </label>
        {tab === 'play' ? (
          <div role="tabpanel" id="panel-play" aria-labelledby="tab-play" className={styles.tabPanel}>
            <button className="primary" disabled={!hasName} onClick={() => onSolo(name)}>
              <span aria-hidden="true">▶ </span>Play solo
            </button>
            <button disabled={!hasName} onClick={() => onCreate(name)}>
              <span aria-hidden="true">＋ </span>Create a room
            </button>
          </div>
        ) : (
          <form role="tabpanel" id="panel-join" aria-labelledby="tab-join" className={styles.tabPanel} onSubmit={join}>
            <label className={styles.field}>
              Room code
              <input
                className={styles.code}
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase().replace(/\s/g, ''))}
                maxLength={4}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <button className="primary" disabled={!hasName || code.length !== 4}>
              <span aria-hidden="true">→ </span>Join room
            </button>
          </form>
        )}
        <button onClick={onHowToPlay}>
          <span aria-hidden="true">？ </span>How to play
        </button>
      </div>
      <button className={styles.statsButton} aria-label="Your record" onClick={onStats}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 21V5h6v16M3 21v-10h6M15 21v-7h6v7M2 21h20" />
        </svg>
      </button>
    </main>
  );
}
