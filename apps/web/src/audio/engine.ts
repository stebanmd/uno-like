import { FUSE_MS, JUMP_IN_MS } from '@lastcard/shared';
import { loadMuted } from '../connection/identity';
import { midiToHz, notesInWindow, TUNE, type ScheduledNote } from './tune';
import type { Sfx } from './turnSound';

const LOOKAHEAD_S = 0.12;
const PUMP_MS = 25;
const FADE_S = 1;
const MUSIC_LEVEL = 0.35;
// in step with the slowest `fall` in FloatingCards.module.css: the +2's 0.15s lag plus its 1.2s fall
const CARDS_FALL_S = 1.35;

interface Graph {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  sfx: GainNode;
  noise: AudioBuffer;
}

let graph: Graph | null = null;
let skipClip: AudioBuffer | null = null;
let defeat: AudioBuffer | null = null;
let trapSetClip: AudioBuffer | null = null;
let trapSnapClip: AudioBuffer | null = null;
let defeatPlaying: AudioBufferSourceNode | null = null;
let riserPlaying: GainNode | null = null;
let muted = loadMuted();
let musicWanted = false;
let pump: ReturnType<typeof setInterval> | undefined;
let pendingStop: ReturnType<typeof setTimeout> | undefined;
let musicStartedAt = 0;
let scheduledUntil = 0;

function buildGraph(): Graph {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ctx.destination);
  const soften = ctx.createBiquadFilter();
  soften.type = 'lowpass';
  soften.frequency.value = 3200;
  soften.connect(master);
  const music = ctx.createGain();
  music.gain.value = 0;
  music.connect(soften);
  const sfx = ctx.createGain();
  sfx.connect(master);
  const noise = ctx.createBuffer(1, ctx.sampleRate / 10, ctx.sampleRate);
  noise.getChannelData(0).forEach((_, i, data) => {
    data[i] = Math.random() * 2 - 1;
  });
  return { ctx, master, music, sfx, noise };
}

function envelope(g: Graph, dest: AudioNode, at: number, duration: number, peak: number, attack = 0.01): GainNode {
  const env = g.ctx.createGain();
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  env.connect(dest);
  return env;
}

function tone(g: Graph, dest: AudioNode, type: OscillatorType, hz: number, at: number, duration: number, peak: number): void {
  const osc = g.ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = hz;
  osc.connect(envelope(g, dest, at, duration, peak));
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

function hat(g: Graph, at: number): void {
  const src = g.ctx.createBufferSource();
  src.buffer = g.noise;
  const high = g.ctx.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 7000;
  src.connect(high);
  high.connect(envelope(g, g.music, at, 0.05, 0.25));
  src.start(at);
  src.stop(at + 0.07);
}

function playNote(g: Graph, note: ScheduledNote): void {
  const at = musicStartedAt + note.time;
  const hz = midiToHz(note.midi);
  if (note.voice === 'hat') hat(g, at);
  else if (note.voice === 'bass') tone(g, g.music, 'triangle', hz, at, note.duration * 0.9, 0.9);
  else if (note.voice === 'chord') tone(g, g.music, 'square', hz, at, 0.16, 0.07);
  else tone(g, g.music, 'square', hz, at, note.duration * 0.85, 0.16);
}

function scheduleAhead(g: Graph): void {
  const now = g.ctx.currentTime - musicStartedAt;
  const from = Math.max(scheduledUntil, now);
  scheduledUntil = now + LOOKAHEAD_S;
  for (const note of notesInWindow(TUNE, from, scheduledUntil)) playNote(g, note);
}

function startMusic(g: Graph): void {
  clearTimeout(pendingStop);
  const now = g.ctx.currentTime;
  g.music.gain.cancelScheduledValues(now);
  g.music.gain.setValueAtTime(g.music.gain.value, now);
  g.music.gain.setTargetAtTime(MUSIC_LEVEL, now, 0.1);
  if (pump !== undefined) return;
  musicStartedAt = now + 0.05;
  scheduledUntil = 0;
  pump = setInterval(() => scheduleAhead(g), PUMP_MS);
}

function stopMusic(g: Graph): void {
  if (pump === undefined) return;
  const now = g.ctx.currentTime;
  g.music.gain.cancelScheduledValues(now);
  g.music.gain.setValueAtTime(g.music.gain.value, now);
  g.music.gain.linearRampToValueAtTime(0, now + FADE_S);
  clearTimeout(pendingStop);
  pendingStop = setTimeout(() => {
    clearInterval(pump);
    pump = undefined;
  }, FADE_S * 1000);
}

async function loadSample(g: Graph, url: string): Promise<AudioBuffer | null> {
  try {
    const response = await fetch(url);
    return await g.ctx.decodeAudioData(await response.arrayBuffer());
  } catch {
    return null;
  }
}

function sample(g: Graph, buffer: AudioBuffer, at: number): AudioBufferSourceNode {
  const src = g.ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(g.sfx);
  src.start(at);
  return src;
}

function fanfare(g: Graph, at: number): void {
  [72, 76, 79].forEach((midi, i) => tone(g, g.sfx, 'triangle', midiToHz(midi), at + i * 0.12, 0.16, 0.3));
  [72, 76, 79, 84].forEach(midi => tone(g, g.sfx, 'triangle', midiToHz(midi), at + 0.4, 0.9, 0.18));
}

export function stopDefeat(): void {
  defeatPlaying?.stop();
  defeatPlaying = null;
}

function whistle(g: Graph, at: number): void {
  for (const [start, duration] of [
    [0, 0.12],
    [0.16, 0.34],
  ]) {
    const osc = g.ctx.createOscillator();
    osc.frequency.value = 2900;
    const trill = g.ctx.createOscillator();
    trill.frequency.value = 38;
    const depth = g.ctx.createGain();
    depth.gain.value = 140;
    trill.connect(depth);
    depth.connect(osc.frequency);
    osc.connect(envelope(g, g.sfx, at + start, duration, 0.22));
    for (const node of [osc, trill]) {
      node.start(at + start);
      node.stop(at + start + duration + 0.02);
    }
  }
}

function swoosh(g: Graph, at: number): void {
  for (const [start, from, to] of [
    [0, 380, 1140],
    [0.16, 1140, 380],
  ] as const) {
    const osc = g.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(from, at + start);
    osc.frequency.exponentialRampToValueAtTime(to, at + start + 0.15);
    osc.connect(envelope(g, g.sfx, at + start, 0.18, 0.25));
    osc.start(at + start);
    osc.stop(at + start + 0.2);
  }
}

function womp(g: Graph, at: number): void {
  for (const [start, from, to, length] of [
    [0, 440, 392, 0.2],
    [0.22, 370, 220, 0.5],
  ] as const) {
    const osc = g.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from, at + start);
    osc.frequency.exponentialRampToValueAtTime(to, at + start + length * 0.9);
    const muffle = g.ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 1200;
    osc.connect(muffle);
    muffle.connect(envelope(g, g.sfx, at + start, length, 0.18));
    osc.start(at + start);
    osc.stop(at + start + length + 0.05);
  }
}

function bell(g: Graph, at: number): void {
  for (const start of [0, 0.22])
    for (const [ratio, peak, length] of [
      [1, 0.2, 1.1],
      [2.76, 0.1, 0.7],
      [5.4, 0.06, 0.4],
      [8.9, 0.03, 0.25],
    ])
      tone(g, g.sfx, 'sine', 820 * ratio, at + start, length, peak);
}

function sparkle(g: Graph, at: number): void {
  [84, 88, 91, 96, 100].forEach((note, i) => tone(g, g.sfx, 'sine', midiToHz(note), at + i * 0.07, 0.35, 0.12));
  for (const note of [96, 100, 103]) tone(g, g.sfx, 'triangle', midiToHz(note), at + 0.4, 0.6, 0.06);
}

function sadTrombone(g: Graph, at: number): void {
  for (const [start, from, to, length] of [
    [0, 330, 311, 0.28],
    [0.3, 311, 294, 0.28],
    [0.6, 294, 277, 0.28],
    [0.9, 277, 200, 0.75],
  ]) {
    const osc = g.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from, at + start);
    osc.frequency.exponentialRampToValueAtTime(to, at + start + length * 0.9);
    const muffle = g.ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 1400;
    osc.connect(muffle);
    muffle.connect(envelope(g, g.sfx, at + start, length, 0.16));
    osc.start(at + start);
    osc.stop(at + start + length + 0.05);
  }
}

function alarm(g: Graph, at: number): void {
  for (const start of [0, 0.26]) {
    tone(g, g.sfx, 'square', 660, at + start, 0.11, 0.12);
    tone(g, g.sfx, 'square', 990, at + start + 0.12, 0.13, 0.12);
  }
}

function noiseThrough(g: Graph, filter: BiquadFilterType, hz: number, at: number, duration: number): BiquadFilterNode {
  const src = g.ctx.createBufferSource();
  src.buffer = g.noise;
  src.loop = true;
  const shape = g.ctx.createBiquadFilter();
  shape.type = filter;
  shape.frequency.setValueAtTime(hz, at);
  src.connect(shape);
  src.start(at);
  src.stop(at + duration + 0.02);
  return shape;
}

function cardsFall(g: Graph, at: number): void {
  const air = noiseThrough(g, 'bandpass', 2600, at, CARDS_FALL_S);
  air.frequency.exponentialRampToValueAtTime(500, at + CARDS_FALL_S);
  const rush = g.ctx.createGain();
  rush.gain.setValueAtTime(0.0001, at);
  rush.gain.exponentialRampToValueAtTime(0.12, at + CARDS_FALL_S * 0.6);
  rush.gain.linearRampToValueAtTime(0, at + CARDS_FALL_S);
  air.connect(rush);
  rush.connect(g.sfx);
}

function rushOfAir(g: Graph, at: number, duration: number, from: number, to: number, peak: number): StereoPannerNode {
  const air = noiseThrough(g, 'bandpass', from, at, duration);
  air.Q.value = 2.5;
  air.frequency.exponentialRampToValueAtTime(to, at + duration * 0.5);
  const level = g.ctx.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(peak, at + duration * 0.4);
  level.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  const pan = g.ctx.createStereoPanner();
  air.connect(level).connect(pan).connect(g.sfx);
  return pan;
}

function crossingWhooshes(g: Graph, at: number): void {
  for (const [start, from, to, side] of [
    [0, 500, 2600, -0.8],
    [0.08, 2600, 500, 0.8],
  ] as const) {
    const pan = rushOfAir(g, at + start, 0.45, from, to, 0.5).pan;
    pan.setValueAtTime(side, at + start);
    pan.linearRampToValueAtTime(-side, at + start + 0.45);
  }
  tone(g, g.sfx, 'sine', 784, at + 0.5, 0.18, 0.12);
  tone(g, g.sfx, 'sine', 1047, at + 0.58, 0.25, 0.12);
}

function spinningWhoosh(g: Graph, at: number): void {
  const pan = rushOfAir(g, at, 1.05, 400, 2200, 0.5);
  const wobble = g.ctx.createOscillator();
  wobble.frequency.setValueAtTime(2, at);
  wobble.frequency.linearRampToValueAtTime(6, at + 0.9);
  const depth = g.ctx.createGain();
  depth.gain.value = 0.9;
  wobble.connect(depth).connect(pan.pan);
  wobble.start(at);
  wobble.stop(at + 1.1);
}

function pop(g: Graph, at: number, peak: number): void {
  const pan = g.ctx.createStereoPanner();
  pan.pan.value = Math.random() * 2 - 1;
  pan.connect(g.sfx);
  noiseThrough(g, 'highpass', 1800 + Math.random() * 2400, at, 0.05).connect(envelope(g, pan, at, 0.05, peak, 0.001));
  const body = noiseThrough(g, 'bandpass', 900, at, 0.03);
  body.Q.value = 2;
  body.connect(envelope(g, pan, at, 0.03, peak * 0.6, 0.001));
}

function sweep(g: Graph, from: number, to: number, at: number, duration: number, peak: number): void {
  const osc = g.ctx.createOscillator();
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + duration);
  osc.connect(envelope(g, g.sfx, at, duration, peak));
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

function splat(g: Graph, at: number): void {
  const wet = noiseThrough(g, 'lowpass', 900, at, 0.22);
  wet.frequency.exponentialRampToValueAtTime(150, at + 0.22);
  wet.connect(envelope(g, g.sfx, at, 0.22, 0.8));
  sweep(g, 140, 50, at, 0.2, 0.6);
  [0.28, 0.42, 0.62].forEach((offset, i) => sweep(g, 600 + i * 120, 1400 + i * 150, at + offset, 0.07, 0.22));
}

function fuseAndBang(g: Graph, at: number): void {
  const fuse = FUSE_MS / 1000;
  const hiss = noiseThrough(g, 'highpass', 5000, at, fuse);
  hiss.frequency.linearRampToValueAtTime(7000, at + fuse);
  hiss.connect(envelope(g, g.sfx, at, fuse, 0.12, 0.001));
  const bang = at + fuse;
  const boom = noiseThrough(g, 'lowpass', 900, bang, 0.5);
  boom.frequency.exponentialRampToValueAtTime(120, bang + 0.5);
  boom.connect(envelope(g, g.sfx, bang, 0.5, 0.9, 0.001));
  const thump = g.ctx.createOscillator();
  thump.frequency.setValueAtTime(110, bang);
  thump.frequency.exponentialRampToValueAtTime(40, bang + 0.35);
  thump.connect(envelope(g, g.sfx, bang, 0.35, 0.6, 0.002));
  thump.start(bang);
  thump.stop(bang + 0.37);
  for (let i = 0; i < 10; i++) pop(g, bang + 0.12 + Math.random() * 0.6, 0.3 + Math.random() * 0.3);
}

function riser(g: Graph, at: number, duration: number): GainNode {
  const out = g.ctx.createGain();
  out.connect(g.sfx);
  tone(g, out, 'triangle', midiToHz(91), at, 0.12, 0.22);
  tone(g, out, 'triangle', midiToHz(96), at + 0.07, 0.2, 0.18);
  const rise = at + 0.1;
  const end = at + duration;
  const osc = g.ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(330, rise);
  osc.frequency.exponentialRampToValueAtTime(990, end);
  const wobble = g.ctx.createOscillator();
  wobble.frequency.setValueAtTime(6, rise);
  wobble.frequency.linearRampToValueAtTime(18, end);
  const depth = g.ctx.createGain();
  depth.gain.value = 0.5;
  const tremolo = g.ctx.createGain();
  tremolo.gain.value = 0.5;
  const level = g.ctx.createGain();
  level.gain.setValueAtTime(0.0001, rise);
  level.gain.exponentialRampToValueAtTime(0.07, rise + (end - rise) * 0.85);
  level.gain.linearRampToValueAtTime(0, end);
  const muffle = g.ctx.createBiquadFilter();
  muffle.type = 'lowpass';
  muffle.frequency.value = 1800;
  wobble.connect(depth);
  depth.connect(tremolo.gain);
  osc.connect(muffle);
  muffle.connect(tremolo);
  tremolo.connect(level);
  level.connect(out);
  for (const node of [osc, wobble]) {
    node.start(rise);
    node.stop(end + 0.02);
  }
  return out;
}

export function stopJumpIn(): void {
  riserPlaying?.disconnect();
  riserPlaying = null;
}

export function unlockAudio(): void {
  if (graph) {
    if (graph.ctx.state !== 'running') void graph.ctx.resume();
    return;
  }
  graph = buildGraph();
  if (musicWanted) startMusic(graph);
  void loadSample(graph, '/sounds/no.mp3').then(buffer => {
    skipClip = buffer;
  });
  void loadSample(graph, '/sounds/defeat.mp3').then(buffer => {
    defeat = buffer;
  });
  void loadSample(graph, '/sounds/trap-set.mp3').then(buffer => {
    trapSetClip = buffer;
  });
  void loadSample(graph, '/sounds/trap-snap.mp3').then(buffer => {
    trapSnapClip = buffer;
  });
}

export function setMusicOn(on: boolean): void {
  musicWanted = on;
  if (!graph) return;
  if (on) startMusic(graph);
  else stopMusic(graph);
}

export function playSfx(kind: Sfx, delayMs = 0, durationMs = JUMP_IN_MS): void {
  if (!graph || graph.ctx.state !== 'running') return;
  const at = graph.ctx.currentTime + 0.01 + delayMs / 1000;
  if (kind === 'whistle') return whistle(graph, at);
  if (kind === 'victory') return fanfare(graph, at);
  if (kind === 'defeat') {
    stopDefeat();
    if (defeat) defeatPlaying = sample(graph, defeat, at);
    return;
  }
  if (kind === 'jumpIn') {
    stopJumpIn();
    riserPlaying = riser(graph, at, durationMs / 1000);
    return;
  }
  if (kind === 'lastCard') return alarm(graph, at);
  if (kind === 'reverse') return swoosh(graph, at);
  if (kind === 'cancel') return womp(graph, at);
  if (kind === 'cardsFall') return cardsFall(graph, at);
  if (kind === 'challenge') return bell(graph, at);
  if (kind === 'challengeWon') return sparkle(graph, at);
  if (kind === 'challengeLost') return sadTrombone(graph, at);
  if (kind === 'swap') return crossingWhooshes(graph, at);
  if (kind === 'twist') return spinningWhoosh(graph, at);
  if (kind === 'tnt') return fuseAndBang(graph, at);
  if (kind === 'paint') return splat(graph, at);
  if (kind === 'trapSet' || kind === 'trapSnap') {
    const clip = kind === 'trapSet' ? trapSetClip : trapSnapClip;
    if (clip) sample(graph, clip, at);
    return;
  }
  if (kind === 'skip') {
    if (skipClip) sample(graph, skipClip, at);
    return;
  }
  if (kind === 'tick') {
    tone(graph, graph.sfx, 'sine', 1200, at, 0.06, 0.15);
    return;
  }
  tone(graph, graph.sfx, 'triangle', 880, at, 0.18, 0.3);
  tone(graph, graph.sfx, 'triangle', 1320, at + 0.11, 0.24, 0.3);
}

export function setMuted(next: boolean): void {
  muted = next;
  if (graph) graph.master.gain.setTargetAtTime(muted ? 0 : 1, graph.ctx.currentTime, 0.02);
}
