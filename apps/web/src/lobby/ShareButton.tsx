import { useEffect, useState } from 'react';
import { JOIN_PARAM } from '../connection/invite';
import { copyText } from './copyText';
import styles from './Lobby.module.css';

export const joinLink = (code: string) => `${location.origin}/?${JOIN_PARAM}=${code}`;

export function ShareButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const reset = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(reset);
  }, [copied]);

  const share = () =>
    copyText(joinLink(code)).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <button className={styles.share} onClick={share} aria-live="polite">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
      </svg>
      {copied ? 'Link copied' : 'Copy link'}
    </button>
  );
}
