import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { getName } from '../connection/identity';
import { FloatingCards } from './FloatingCards';
import { Logo } from './Logo';
import styles from './Landing.module.css';

interface Props {
  onSolo: (name: string) => void;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
  onStats: () => void;
  onHowToPlay: () => void;
}

type Tab = 'play' | 'join';

export const JOIN_PARAM = 'join';
const cleanCode = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
const invitedCode = () => cleanCode(new URLSearchParams(location.search).get(JOIN_PARAM) ?? '');

export function Landing({ onSolo, onCreate, onJoin, onStats, onHowToPlay }: Props) {
  const [name, setName] = useState(getName);
  const [code, setCode] = useState(invitedCode);
  const [tab, setTab] = useState<Tab>(code ? 'join' : 'play');

  useEffect(() => {
    const url = new URL(location.href);
    if (!url.searchParams.has(JOIN_PARAM)) return;
    url.searchParams.delete(JOIN_PARAM);
    history.replaceState(null, '', url);
  }, []);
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
      <FloatingCards />
      <Logo />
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
            <hr className={styles.divider} />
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
                onChange={e => setCode(cleanCode(e.target.value))}
                maxLength={4}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <hr className={styles.divider} />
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
