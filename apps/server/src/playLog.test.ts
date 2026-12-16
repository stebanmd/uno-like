import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { roundLog } from './playLog';

const readLines = (file: string) =>
  readFileSync(file, 'utf8')
    .trim()
    .split('\n')
    .map(line => JSON.parse(line));

it('writes each round to its own file inside a folder for the day', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lastcard-logs-'));
  let now = new Date(2026, 11, 16, 14, 32, 5);
  const log = roundLog(dir, 'MLXH', () => now);
  log({ type: 'start', seats: [] });
  log({ type: 'move', seat: 0 });
  now = new Date(2026, 11, 16, 14, 40, 0);
  log({ type: 'start', seats: [] });

  const day = join(dir, '2026-12-16');
  expect(readdirSync(day).toSorted()).toEqual(['MLXH-143205.jsonl', 'MLXH-144000.jsonl']);
  const first = readLines(join(day, 'MLXH-143205.jsonl'));
  expect(first.map(e => e.type)).toEqual(['start', 'move']);
  expect(first[0].at).toBe(new Date(2026, 11, 16, 14, 32, 5).toISOString());
});

it('ignores events before the first round starts', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lastcard-logs-'));
  roundLog(dir, 'MLXH')({ type: 'move', seat: 0 });
  expect(readdirSync(dir)).toEqual([]);
});
