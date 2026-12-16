type Voice = 'bass' | 'chord' | 'lead' | 'hat';
interface Note {
  voice: Voice;
  beat: number;
  length: number;
  midi: number;
}
interface Tune {
  bpm: number;
  beats: number;
  notes: Note[];
}
export interface ScheduledNote extends Note {
  time: number;
  duration: number;
}

const BEATS_PER_BAR = 4;
const HOLD = '_';
const REST = '.';
type Slot = number | typeof HOLD | typeof REST;

const BASS_ROOTS = [48, 45, 41, 43];
const CHORDS = [
  [60, 64, 67],
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
];
const LEAD: Slot[][] = [
  [76, 79, HOLD, 76, 74, 72, 74, 76],
  [72, HOLD, 69, HOLD, 72, 76, 74, REST],
  [72, HOLD, 69, 72, 77, HOLD, 76, 74],
  [74, HOLD, 71, 74, 79, HOLD, REST, REST],
  [76, 79, HOLD, 76, 74, 72, 74, 76],
  [81, HOLD, 79, 76, 79, HOLD, 76, 74],
  [77, 76, 74, 72, 74, HOLD, 72, 69],
  [71, HOLD, 74, HOLD, 79, HOLD, REST, REST],
];

function bassBar(bar: number): Note[] {
  const root = BASS_ROOTS[bar % BASS_ROOTS.length];
  const start = bar * BEATS_PER_BAR;
  return [
    { voice: 'bass', beat: start, length: 1, midi: root },
    { voice: 'bass', beat: start + 1.5, length: 0.5, midi: root },
    { voice: 'bass', beat: start + 2, length: 1, midi: root + 12 },
    { voice: 'bass', beat: start + 3, length: 1, midi: root + 7 },
  ];
}

function chordBar(bar: number): Note[] {
  const start = bar * BEATS_PER_BAR;
  return [1, 2.5].flatMap(offset =>
    CHORDS[bar % CHORDS.length].map(midi => ({ voice: 'chord' as const, beat: start + offset, length: 0.5, midi })),
  );
}

function hatBar(bar: number): Note[] {
  const start = bar * BEATS_PER_BAR;
  return [0.5, 1.5, 2.5, 3.5].map(offset => ({ voice: 'hat' as const, beat: start + offset, length: 0.25, midi: 0 }));
}

function leadBar(slots: Slot[], bar: number): Note[] {
  const notes: Note[] = [];
  slots.forEach((slot, i) => {
    const beat = bar * BEATS_PER_BAR + i / 2;
    if (typeof slot === 'number') notes.push({ voice: 'lead', beat, length: 0.5, midi: slot });
    else if (slot === HOLD) notes[notes.length - 1].length += 0.5;
  });
  return notes;
}

export const TUNE: Tune = {
  bpm: 110,
  beats: LEAD.length * BEATS_PER_BAR,
  notes: LEAD.flatMap((slots, bar) => [...bassBar(bar), ...chordBar(bar), ...hatBar(bar), ...leadBar(slots, bar)]).toSorted(
    (a, b) => a.beat - b.beat,
  ),
};

const secondsPerBeat = (tune: Tune): number => 60 / tune.bpm;

export const loopSeconds = (tune: Tune): number => tune.beats * secondsPerBeat(tune);

export function notesInWindow(tune: Tune, from: number, to: number): ScheduledNote[] {
  const spb = secondsPerBeat(tune);
  const loop = loopSeconds(tune);
  const found: ScheduledNote[] = [];
  for (let k = Math.floor(from / loop); k * loop < to; k++) {
    for (const note of tune.notes) {
      const time = k * loop + note.beat * spb;
      if (time >= from && time < to) found.push({ ...note, time, duration: note.length * spb });
    }
  }
  return found;
}

export const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
