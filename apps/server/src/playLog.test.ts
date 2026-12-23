import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pruneLogs, roundLog } from './playLog';

const readLines = (file: string) =>
  readFileSync(file, 'utf8')
    .trim()
    .split('\n')
    .map(line => JSON.parse(line));

it('writes each round to its own file inside a folder for the day', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lastcard-logs-'));
  let now = new Date('2026-12-17T01:32:05Z');
  const log = roundLog(dir, 'MLXH', () => now);
  log({ type: 'start', seats: [] });
  log({ type: 'move', seat: 0 });
  now = new Date('2026-12-17T01:40:00Z');
  log({ type: 'start', seats: [] });

  const day = join(dir, '2026-12-17');
  expect(readdirSync(day).toSorted()).toEqual(['013205_MLXH.jsonl', '014000_MLXH.jsonl']);
  const first = readLines(join(day, '013205_MLXH.jsonl'));
  expect(first.map(e => e.type)).toEqual(['start', 'move']);
  expect(first[0].at).toBe('2026-12-17T01:32:05.000Z');
});

it('ignores events before the first round starts', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lastcard-logs-'));
  roundLog(dir, 'MLXH')({ type: 'move', seat: 0 });
  expect(readdirSync(dir)).toEqual([]);
});

it('deletes round logs older than the days kept, and nothing it did not write', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lastcard-logs-'));
  const add = (day: string, file: string) => {
    mkdirSync(join(dir, day), { recursive: true });
    writeFileSync(join(dir, day, file), '');
  };
  add('2026-11-22', '013205_MLXH.jsonl');
  add('2026-11-21', '013205_MLXH.jsonl');
  add('2026-11-20', '013205_MLXH.jsonl');
  add('2026-11-20', 'notes.txt');
  add('photos', '013205_MLXH.jsonl');

  pruneLogs(dir, 30, new Date('2026-12-22T12:00:00Z'));

  expect(readdirSync(dir).toSorted()).toEqual(['2026-11-20', '2026-11-22', 'photos']);
  expect(readdirSync(join(dir, '2026-11-20'))).toEqual(['notes.txt']);
});

it('has nothing to delete before the first log exists', () => {
  expect(() => pruneLogs(join(tmpdir(), 'lastcard-no-such-folder'), 30)).not.toThrow();
});
