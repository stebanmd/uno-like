import type { Ack, Move, RoomView, Rules } from '@lastcard/shared';
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { clearRoomCode, clearSolo, getName, getPlayerId, getRoomCode, setName, setRoomCode } from './identity';
import { leaveRoom, socket } from './socket';
import { resumeSolo, startSolo } from './soloGame';

export interface Notice {
  id: number;
  text: string;
}
interface State {
  room: RoomView | null;
  notices: Notice[];
  offline: boolean;
}
type Action =
  | { type: 'room'; room: RoomView }
  | { type: 'notice'; text: string }
  | { type: 'dismiss'; id: number }
  | { type: 'reset' }
  | { type: 'offline'; offline: boolean };

let nextNoticeId = 1;

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'room':
      return { ...state, room: action.room };
    case 'notice':
      return { ...state, notices: [...state.notices, { id: nextNoticeId++, text: action.text }] };
    case 'dismiss':
      return { ...state, notices: state.notices.filter(n => n.id !== action.id) };
    case 'reset':
      return { ...state, room: null };
    case 'offline':
      return { ...state, offline: action.offline };
  }
}

function hello(name: string) {
  setName(name.trim());
  return { playerId: getPlayerId(), name: name.trim() };
}

function whileOnline(send: () => void) {
  if (socket.connected) send();
}

export function useRoom() {
  const [state, dispatch] = useReducer(reducer, { room: null, notices: [], offline: false });
  const solo = useRef<ReturnType<typeof startSolo> | null>(null);
  const dismissNotice = useCallback((id: number) => dispatch({ type: 'dismiss', id }), []);

  const soloCallbacks = useRef({
    onRoom: (room: RoomView) => dispatch({ type: 'room', room }),
    onNotice: (text: string) => dispatch({ type: 'notice', text }),
  });

  useLayoutEffect(() => {
    solo.current = resumeSolo(soloCallbacks.current);
    return () => {
      solo.current?.dispose();
      solo.current = null;
    };
  }, []);

  useEffect(() => {
    const onRoom = (room: RoomView) => {
      setRoomCode(room.code);
      dispatch({ type: 'room', room });
    };
    const onNotice = (text: string) => dispatch({ type: 'notice', text });
    const onDisconnect = (reason: string) => {
      if (reason !== 'io client disconnect') dispatch({ type: 'offline', offline: true });
    };
    const onConnect = () => {
      dispatch({ type: 'offline', offline: false });
      const code = getRoomCode();
      const name = getName();
      if (!code || !name) return;
      socket.emit('joinRoom', { playerId: getPlayerId(), name, code }, ack => {
        if (ack.ok) return;
        clearRoomCode();
        dispatch({ type: 'reset' });
      });
    };
    socket.on('room', onRoom);
    socket.on('notice', onNotice);
    socket.on('error', onNotice);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    if (socket.connected) onConnect();
    else if (!solo.current) socket.connect();
    return () => {
      socket.off('room', onRoom);
      socket.off('notice', onNotice);
      socket.off('error', onNotice);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  const report = (ack: Ack) => {
    if (!ack.ok) dispatch({ type: 'notice', text: ack.error });
  };

  const playSolo = (name: string, rules: Rules, opponents: number) => {
    socket.disconnect();
    clearRoomCode();
    dispatch({ type: 'offline', offline: false });
    solo.current = startSolo({
      name: hello(name).name,
      rules,
      opponents,
      ...soloCallbacks.current,
    });
  };

  const leave = () => {
    solo.current?.dispose();
    clearSolo();
    leaveRoom();
  };

  return {
    ...state,
    playSolo,
    leave,
    createRoom: (name: string, rules: Rules) => socket.emit('createRoom', { ...hello(name), rules }, report),
    joinRoom: (code: string, name: string) => socket.emit('joinRoom', { ...hello(name), code }, report),
    start: (bots = 0) => (solo.current ? solo.current.start(bots) : whileOnline(() => socket.emit('start', bots))),
    cancelStart: () => whileOnline(() => socket.emit('cancelStart')),
    resume: () => (solo.current ? solo.current.resume() : whileOnline(() => socket.emit('resume'))),
    move: (m: Move) => (solo.current ? solo.current.move(m) : whileOnline(() => socket.emit('move', m))),
    dismissNotice,
  };
}
