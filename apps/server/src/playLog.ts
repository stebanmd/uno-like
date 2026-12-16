import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export type PlayEvent = { type: string } & Record<string, unknown>;
export type PlayLogger = (event: PlayEvent) => void;

const pad = (n: number) => String(n).padStart(2, '0');

export function roundLog(dir: string, code: string, now = () => new Date()): PlayLogger {
  let file: string | null = null;
  return event => {
    const at = now();
    try {
      if (event.type === 'start') {
        const day = join(dir, `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`);
        mkdirSync(day, { recursive: true });
        file = join(day, `${code}-${pad(at.getHours())}${pad(at.getMinutes())}${pad(at.getSeconds())}.jsonl`);
      }
      if (file) appendFileSync(file, `${JSON.stringify({ at: at.toISOString(), ...event })}\n`);
    } catch (error) {
      console.error(`Could not write the play log for room ${code}:`, error);
    }
  };
}
