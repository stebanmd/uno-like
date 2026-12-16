import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export type PlayEvent = { type: string } & Record<string, unknown>;
export type PlayLogger = (event: PlayEvent) => void;

export function roundLog(dir: string, code: string, now = () => new Date()): PlayLogger {
  let file: string | null = null;
  return event => {
    const at = now();
    try {
      const iso = at.toISOString();
      if (event.type === 'start') {
        const day = join(dir, iso.slice(0, 10));
        mkdirSync(day, { recursive: true });
        file = join(day, `${code}-${iso.slice(11, 19).replaceAll(':', '')}.jsonl`);
      }
      if (file) appendFileSync(file, `${JSON.stringify({ at: iso, ...event })}\n`);
    } catch (error) {
      console.error(`Could not write the play log for room ${code}:`, error);
    }
  };
}
