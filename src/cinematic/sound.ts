import { filmTime } from "./film";
import { master } from "./master";
import { sceneStart } from "./timeline";

/** Seconds repeated at the end of every loop, as in scripts/media/prepare-sound.mjs. */
const OVERLAP = 0.2;
const CAMP = sceneStart("camp");
/** The film ends here; at the camp the clock goes on with the scrolling, one second per screen. */
const FILM_SECONDS = filmTime(CAMP);
const END = FILM_SECONDS + 1.6;

/** Loops and how loud they are at some seconds of the film. */
export const LOOPS: Record<string, [at: number, gain: number][]> = {
  music: [[0, 0.5], [1.4, 0.5], [2.4, 0.34], [5.6, 0.34], [6.6, 0.14], [8.6, 0.14], [10, 0.55], [END - 0.8, 0.45], [END, 0]],
  wind: [[0, 0.6], [5.5, 0.7], [7.5, 0.15], [8.6, 0], [13.6, 0], [15, 0.5], [END - 0.8, 0.45], [END, 0]],
  birds: [[0, 0.6], [2, 0.4], [6, 0], [14.5, 0], [17, 0.6], [END - 0.8, 0.6], [END, 0]],
  lake: [[13.8, 0], [15.5, 0.7], [FILM_SECONDS, 0.4], [END - 0.8, 0.35], [END, 0]],
  flags: [[16.5, 0], [FILM_SECONDS, 0.5], [END - 0.8, 0.5], [END, 0]],
};

export interface Shot {
  sound: string;
  /** Second of the film. */
  at: number;
  gain: number;
  /** Part of the file that is played. */
  from?: number;
  length?: number;
}

/** Every hoof on the ground: second in the filmed gallop, and in the film where that part passes faster. */
const HOOVES: [heard: number, shown?: number][] = [
  [1.38], [1.47], [1.63], [1.85], [1.99], [2.32], [2.45], [2.57], [2.67], [2.83], [2.97], [3.06], [3.16], [3.44], [3.51],
  [3.61], [3.75], [3.87], [3.95], [4.04], [4.11], [4.46], [4.54], [4.62], [4.77], [4.88], [4.95], [5.02], [5.29], [5.43],
  [5.54], [5.86, 5.76], [6.06, 5.89], [6.32, 6.02], [6.54, 6.13],
];
/** The sound of a hoof begins a little before its loudest moment. */
const ATTACK = 0.03;

export const SHOTS: Shot[] = [
  ...HOOVES.map(([heard, shown = heard], i) => ({
    sound: "hooves",
    at: shown - ATTACK,
    gain: 1,
    from: heard - ATTACK,
    length: Math.min(0.45, (HOOVES[i + 1]?.[0] ?? Infinity) - heard),
  })),
  { sound: "breath", at: 5.95, gain: 0.35, length: 1.6 },
  { sound: "heart", at: 6.5, gain: 0.55, length: 1.9 },
  // No arrow is seen: it is heard flying into the eye, and where it hits the paint runs out.
  { sound: "bow", at: 6.95, gain: 0.8 },
  { sound: "arrow", at: 7.3, gain: 0.7 },
  { sound: "hit", at: 7.95, gain: 0.8 },
  { sound: "paint", at: 8.35, gain: 0.5 },
  { sound: "paper", at: 9.7, gain: 0.5 },
  { sound: "neigh", at: 17.4, gain: 0.3 },
];

export function gainAt(points: [number, number][], clock: number): number {
  const next = points.findIndex(([at]) => at > clock);
  if (next === 0) return points[0][1];
  if (next === -1) return points[points.length - 1][1];
  const [[x0, y0], [x1, y1]] = [points[next - 1], points[next]];
  return y0 + ((y1 - y0) * (clock - x0)) / (x1 - x0);
}

export const soundClock = (position: number) => filmTime(position) + Math.max(0, position - CAMP);

/** A longer step is a jump to another place, not movement through the scenes. */
const LONGEST_STEP = 0.6;
export const shotsBetween = (before: number, now: number) =>
  now > before && now - before < LONGEST_STEP ? SHOTS.filter(({ at }) => at > before && at <= now) : [];

/** What plays while the sound is on. It follows the picture, so it needs no clock of its own. */
function open() {
  const context = new AudioContext();
  const out = context.createGain();
  const limiter = context.createDynamicsCompressor();
  out.gain.value = 0;
  out.connect(limiter).connect(context.destination);

  const buffers = new Map<string, AudioBuffer>();
  const loops = new Map<string, GainNode>();
  let clock = soundClock(master.position);

  const play = (sound: string, gain: number) => {
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffers.get(sound)!;
    level.gain.value = gain;
    source.connect(level).connect(out);
    return { source, level };
  };
  const shoot = ({ sound, gain, from = 0, length }: Shot) => {
    if (!buffers.has(sound)) return;
    const { source, level } = play(sound, gain);
    const now = context.currentTime;
    if (length) {
      level.gain.setValueAtTime(gain, now + length);
      level.gain.linearRampToValueAtTime(0, now + length + 0.04);
    }
    source.start(now, from, length && length + 0.04);
  };
  const startLoop = (sound: string) => {
    const { source, level } = play(sound, gainAt(LOOPS[sound], clock));
    source.loop = true;
    source.loopStart = OVERLAP / 2;
    source.loopEnd = source.buffer!.duration - OVERLAP / 2;
    source.start();
    loops.set(sound, level);
  };

  for (const sound of new Set([...Object.keys(LOOPS), ...SHOTS.map((shot) => shot.sound)])) {
    fetch(`/media/sound/${sound}.mp3`)
      .then((response) => response.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => {
        buffers.set(sound, buffer);
        if (sound in LOOPS) startLoop(sound);
      })
      // A sound that cannot be loaded stays silent; the others go on.
      .catch(() => {});
  }

  const unsubscribe = master.subscribe((position) => {
    const next = soundClock(position);
    if (!wanted) return void (clock = next);
    shotsBetween(clock, next).forEach(shoot);
    clock = next;
    loops.forEach((level, sound) => level.gain.setTargetAtTime(gainAt(LOOPS[sound], clock), context.currentTime, 0.15));
  });
  let sleep: ReturnType<typeof setTimeout>;
  /** Fades, then rests, so a silent page uses no power. */
  const update = () => {
    clearTimeout(sleep);
    const audible = wanted && !document.hidden;
    if (audible) void context.resume();
    else sleep = setTimeout(() => void context.suspend(), 700);
    out.gain.setTargetAtTime(audible ? 1 : 0, context.currentTime, 0.2);
  };
  document.addEventListener("visibilitychange", update);

  return {
    update,
    close() {
      clearTimeout(sleep);
      unsubscribe();
      document.removeEventListener("visibilitychange", update);
      void context.close();
    },
  };
}

let wanted = false;
/** The visitor has used the sound button, so the film no longer switches the sound on. */
let decided = false;
let player: ReturnType<typeof open> | null = null;
const listeners = new Set<() => void>();

function set(next: boolean) {
  wanted = next;
  if (next) player ??= open();
  player?.update();
  listeners.forEach((listener) => listener());
}

/** Browsers allow sound only from a click, so both ways to switch it on are called from one. */
export const sound = {
  get on() {
    return wanted;
  },
  toggle() {
    decided = true;
    set(!wanted);
  },
  startWithFilm() {
    if (!decided) set(true);
  },
  close() {
    player?.close();
    player = null;
    wanted = false;
    decided = false;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
