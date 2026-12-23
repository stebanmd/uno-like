const PLAYER_ID = 'lc.playerId';
const NAME = 'lc.name';
const ROOM = 'lc.room';

export function newPlayerId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export function getPlayerId(): string {
  let id = localStorage.getItem(PLAYER_ID);
  if (!id) {
    id = newPlayerId();
    localStorage.setItem(PLAYER_ID, id);
  }
  return id;
}

export const getName = (): string => localStorage.getItem(NAME) ?? '';
export const setName = (name: string): void => localStorage.setItem(NAME, name);
export const getRoomCode = (): string | null => localStorage.getItem(ROOM);
export const setRoomCode = (code: string): void => localStorage.setItem(ROOM, code);
export const clearRoomCode = (): void => localStorage.removeItem(ROOM);

const MUTED = 'lc.muted';
export const loadMuted = (): boolean => localStorage.getItem(MUTED) === '1';
export const saveMuted = (muted: boolean): void => (muted ? localStorage.setItem(MUTED, '1') : localStorage.removeItem(MUTED));

const SOLO = 'lc.solo';
export const loadSolo = (): string | null => sessionStorage.getItem(SOLO);
export const saveSolo = (saved: string): void => sessionStorage.setItem(SOLO, saved);
export const clearSolo = (): void => sessionStorage.removeItem(SOLO);

const NOTICE = 'lc.notice';
export const loadNoticeSeen = (): boolean => localStorage.getItem(NOTICE) === '1';
export const saveNoticeSeen = (): void => localStorage.setItem(NOTICE, '1');

export function clearData(): void {
  localStorage.clear();
  sessionStorage.clear();
}

const HIDE_KEYS = 'lc.hideKeys';
export const loadKeysHidden = (): boolean => localStorage.getItem(HIDE_KEYS) === '1';
export const saveKeysHidden = (hidden: boolean): void =>
  hidden ? localStorage.setItem(HIDE_KEYS, '1') : localStorage.removeItem(HIDE_KEYS);
