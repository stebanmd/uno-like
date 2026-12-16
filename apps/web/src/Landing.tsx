import type { Card as CardData } from '@lastcard/shared';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Card } from './Card';
import { getName } from './identity';
import styles from './Landing.module.css';

interface Props {
  onSolo: (name: string) => void;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
}

type Tab = 'play' | 'join';

const FLOATING: CardData[] = [
  { id: -1, kind: 'number', color: 'red', value: 7 },
  { id: -2, kind: 'reverse', color: 'blue', value: null },
  { id: -3, kind: 'draw2', color: 'green', value: null },
  { id: -4, kind: 'skip', color: 'yellow', value: null },
];

export function Landing({ onSolo, onCreate, onJoin }: Props) {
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
      <h1 className={styles.title}>Last Card</h1>
      <div className={styles.panel}>
        <div className={styles.tabs} role="tablist" aria-label="Game mode" onKeyDown={switchTabWithArrows}>
          <button {...tabProps('play')}>Play</button>
          <button {...tabProps('join')}>Join</button>
        </div>
        <label className="field">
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
            <label className="field">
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
              Join room
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
