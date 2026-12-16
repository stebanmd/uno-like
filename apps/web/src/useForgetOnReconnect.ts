import { useEffect, type RefObject } from 'react';
import { socket } from './socket';

export function useForgetOnReconnect<T>(previous: RefObject<T | null>): void {
  useEffect(() => {
    const forget = () => {
      previous.current = null;
    };
    socket.on('connect', forget);
    return () => {
      socket.off('connect', forget);
    };
  }, [previous]);
}
