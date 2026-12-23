import { clearRoomCode, clearSolo, getRoomCode } from './identity';

export const JOIN_PARAM = 'join';
export const cleanCode = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
export const invitedCode = () => cleanCode(new URLSearchParams(location.search).get(JOIN_PARAM) ?? '');

export function forgetRoomWhenInvitedElsewhere(): void {
  const invite = invitedCode();
  if (invite.length !== 4) return;
  clearSolo();
  if (invite !== getRoomCode()) clearRoomCode();
}
