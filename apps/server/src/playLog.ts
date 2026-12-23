import { appendFileSync, existsSync, mkdirSync, readdirSync, rmdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { PlayLogger } from '@lastcard/engine';

export function roundLog(dir: string, code: string, now = () => new Date()): PlayLogger {
  let file: string | null = null;
  return event => {
    const at = now();
    try {
      const iso = at.toISOString();
      if (event.type === 'start') {
        const day = join(dir, iso.slice(0, 10));
        mkdirSync(day, { recursive: true });
        file = join(day, `${iso.slice(11, 19).replaceAll(':', '')}_${code}.jsonl`);
      }
      if (file) appendFileSync(file, `${JSON.stringify({ at: iso, ...event })}\n`);
    } catch (error) {
      console.error(`Could not write the play log for room ${code}:`, error);
    }
  };
}

const DAY_MS = 86_400_000;
const DAY_FOLDER = /^\d{4}-\d{2}-\d{2}$/;
const ROUND_FILE = /^\d{6}_[A-Z]{4}\.jsonl$/;

export function pruneLogs(dir: string, keepDays: number, now = new Date()): void {
  const oldestKept = new Date(now.getTime() - keepDays * DAY_MS).toISOString().slice(0, 10);
  try {
    if (!existsSync(dir)) return;
    for (const day of readdirSync(dir, { withFileTypes: true })) {
      if (!day.isDirectory() || !DAY_FOLDER.test(day.name) || day.name >= oldestKept) continue;
      const folder = join(dir, day.name);
      for (const file of readdirSync(folder)) if (ROUND_FILE.test(file)) rmSync(join(folder, file));
      if (readdirSync(folder).length === 0) rmdirSync(folder);
    }
  } catch (error) {
    console.error('Could not delete old play logs:', error);
  }
}
