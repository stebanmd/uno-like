import { useEffect, useState } from 'react';

export function useJumpInOpen(msLeft: number | null, topCardId: number): boolean {
  const [closedOn, setClosedOn] = useState<number | null>(null);
  useEffect(() => {
    if (msLeft === null) return;
    const timer = setTimeout(() => setClosedOn(topCardId), msLeft);
    return () => clearTimeout(timer);
  }, [msLeft, topCardId]);
  return msLeft !== null && closedOn !== topCardId;
}
