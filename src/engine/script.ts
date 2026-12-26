// Story scripts are plain async functions that receive this API. Branching is just
// `const pick = await s.choose([...])` and an if/switch, which keeps every chapter easy
// to read and extend.
import { useGame, game, catXform } from '../store/game';
import { audio } from './audio';
import { TASK_GOAL, TASK_BY_ID } from '../data/tasks';
import { ITEMS } from '../data/items';
import { SPAWNS } from '../data/scenes';
import type { Beat, CatEmote, Choice, DialogueLine, MinigameKind, NarratorMood, SceneId, Screen, Speaker } from './types';

/** Test hook: auto-advance dialogue and pick choices from a queue. */
type Auto = { choices: number[]; log: string[] } | undefined;
const auto = (): Auto => (window as unknown as { __auto?: Auto }).__auto;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface Script {
  (s: ScriptAPI): Promise<void>;
}

export const api = {
  async say(speaker: Speaker, text: string, opts: Partial<DialogueLine> = {}) {
    const line: DialogueLine = { speaker, text, ...opts };
    const a = auto();
    if (a) {
      a.log.push(`${opts.name || speaker}: ${text}${opts.translation ? ` (${opts.translation})` : ''}`);
      useGame.setState({ line });
      await sleep(0);
      return;
    }
    await new Promise<void>((resolve) => useGame.setState({ line, choices: null, lineResolve: resolve }));
    useGame.setState({ lineResolve: null });
  },
  /** Narrator line. */
  n(text: string, mood: NarratorMood = 'calm', shout = false) {
    return api.say('narrator', text, { mood, shout });
  },
  /** The cat "talks": we show the actual words it means (it still meows out loud).
   *  The second arg is kept for call compatibility but no longer shown on screen. */
  async cat(words?: string, _meow = 'Meow!', emote: CatEmote = 'meow') {
    const text = words ?? '…';
    api.emote(emote);
    audio.meow(1 + Math.random() * 0.2, Math.min(0.9, 0.3 + text.length * 0.02));
    await api.say('cat', text);
  },
  /** A stage direction for the cat, e.g. "*paws at the pineapple*". */
  async act(text: string, emote: CatEmote = 'paw') {
    api.emote(emote);
    await api.say('cat', text, { action: true });
  },
  async choose(options: (string | Choice)[]): Promise<number> {
    const choices = options.map((o) => (typeof o === 'string' ? { text: o } : o));
    const a = auto();
    if (a) {
      const i = Math.min(a.choices.length ? a.choices.shift()! : 0, choices.length - 1);
      a.log.push(`> ${choices[i].text}`);
      return i;
    }
    const i = await new Promise<number>((resolve) => useGame.setState({ choices, choiceResolve: resolve }));
    useGame.setState({ choices: null, choiceResolve: null });
    audio.click();
    return i;
  },
  wait(ms: number) {
    return auto() ? sleep(0) : sleep(ms);
  },
  emote(e: CatEmote, ms = 0) {
    useGame.setState({ catEmote: e });
    if (ms) setTimeout(() => game().catEmote === e && useGame.setState({ catEmote: 'idle' }), ms);
  },
  bubble(text: string | null, ms = 0) {
    useGame.setState({ catBubble: text });
    if (ms && text) setTimeout(() => game().catBubble === text && useGame.setState({ catBubble: null }), ms);
  },
  walk(x: number, z: number, speed = 2.2): Promise<void> {
    if (auto()) {
      catXform.x = x;
      catXform.z = z;
      return sleep(0);
    }
    return new Promise((resolve) => {
      const prev = game().walkResolve;
      if (prev) prev();
      useGame.setState({ walkTarget: [x, z], walkResolve: resolve, walkSpeed: speed });
    });
  },
  /** Point the camera at a named shot (scene-specific), or back to normal with null. */
  shot(name: string | null) {
    useGame.setState({ shot: name });
  },
  stage(k: string, v: number | string | boolean) {
    game().setStage(k, v);
  },
  flag(k: string, v: number | string | boolean = true) {
    game().setFlag(k, v);
  },
  has(k: string) {
    return !!game().progress.flags[k];
  },
  /** Count a cat thing toward the goal. Repeats still count (the counter keeps climbing). */
  task(id: string) {
    const g = game();
    if (!TASK_BY_ID[id]) return false;
    const p0 = g.progress;
    const isNew = !p0.tasks.includes(id);
    // total deeds, never below the number of unique things found, +1 for this one
    const raw = Math.max(p0.deeds ?? 0, p0.tasks.length) + 1;
    g.setProgress((p) => ({ ...p, tasks: isNew ? [...p.tasks, id] : p.tasks, deeds: raw }));
    audio.task();
    g.toast({ text: `${TASK_BY_ID[id].name}`, icon: '✔', kind: 'task' });
    if (raw === TASK_GOAL) setTimeout(() => g.toast({ text: `That is ${TASK_GOAL}! The mysterious door is unlocked!`, icon: '🚪', kind: 'info' }), 900);
    // raw (uncapped) so each milestone fires once as the total climbs
    pendingMilestone = raw;
    g.save();
    return true;
  },
  give(id: string, quiet = false) {
    const g = game();
    if (g.progress.items.includes(id)) return;
    g.setProgress((p) => ({ ...p, items: [...p.items, id] }));
    if (!quiet) {
      audio.sparkle();
      g.toast({ text: `Got: ${ITEMS[id]?.name || id}`, icon: ITEMS[id]?.icon || '🎁', kind: 'item' });
    }
    g.save();
  },
  beat(b: Beat) {
    game().setBeat(b);
  },
  /** Mark Chapter 1 finished. */
  complete() {
    game().setProgress((p) => ({ ...p, chapter1Complete: true }));
    game().save();
  },
  /** Mark Chapter 2 finished. */
  complete2() {
    game().setProgress((p) => ({ ...p, chapter2Complete: true }));
    game().save();
  },
  /** Mark Chapter 3 finished. */
  complete3() {
    game().setProgress((p) => ({ ...p, chapter3Complete: true }));
    game().save();
  },
  /** Persist progress now. */
  save() {
    game().save();
  },
  /** Replace progress (used rarely by story). */
  setProgress(fn: (p: import('./types').Progress) => import('./types').Progress) {
    game().setProgress(fn);
  },
  sfx(name: keyof typeof audio & string, ...args: number[]) {
    const fn = (audio as unknown as Record<string, (...a: number[]) => void>)[name];
    if (typeof fn === 'function') fn.apply(audio, args);
  },
  shake(amount = 1) {
    useGame.setState({ shake: amount });
    setTimeout(() => useGame.setState({ shake: 0 }), 450);
  },
  confetti() {
    useGame.setState({ confetti: game().confetti + 1 });
  },
  async goto(scene: SceneId, from?: SceneId) {
    const g = game();
    const a = auto();
    if (!a) {
      useGame.setState({ iris: 'closing' });
      audio.swoosh();
      await sleep(520);
    }
    const spawn = (from && SPAWNS[scene][from]) || SPAWNS[scene].default;
    catXform.x = spawn[0];
    catXform.z = spawn[1];
    catXform.rot = spawn[2] ?? 0;
    catXform.y = 0;
    useGame.setState({ walkTarget: null, shot: null, hover: null });
    g.setScene(scene);
    g.save();
    if (!a) {
      useGame.setState({ iris: 'opening' });
      await sleep(520);
      useGame.setState({ iris: 'open' });
    }
  },
  objective(text: string) {
    useGame.setState({ objective: text });
  },
  /** Turn the cat to face a point. */
  face(x: number, z: number) {
    catXform.rot = Math.atan2(x - catXform.x, z - catXform.z);
  },
  /** Hop up onto (or down from) something: y is the height to stand at. */
  async perch(y: number, x?: number, z?: number) {
    audio.boing();
    if (x !== undefined && z !== undefined) {
      catXform.x = x;
      catXform.z = z;
    }
    catXform.y = y;
    await api.wait(250);
  },
  /** Run a quick tap minigame; resolves true when enough targets were hit in time. */
  minigame(kind: MinigameKind, needed: number, seconds: number): Promise<boolean> {
    if (auto()) return Promise.resolve(true);
    return new Promise((resolve) => {
      useGame.setState({ minigame: { kind, hits: 0, needed, timeLeft: seconds, pos: [catXform.x + 1, catXform.z + 0.5] }, minigameResolve: resolve });
    });
  },
  /** Change screens (complete, coming soon, menu). */
  screen(sc: Screen) {
    game().setScreen(sc);
  },
};

export type ScriptAPI = typeof api;

let pendingMilestone = 0;
let milestoneScript: ((n: number) => Script | null) | null = null;
/** The story registers a function that returns a narrator reaction for task counts. */
export function setMilestoneHandler(fn: (n: number) => Script | null) {
  milestoneScript = fn;
}

/** Run a story script. Ignored if another script is already running. */
export async function run(script: Script, force = false) {
  const g = game();
  if (g.busy && !force) return false;
  useGame.setState({ busy: true, hover: null });
  try {
    await script(api);
    // narrator reacts to task milestones once the interaction is over
    while (pendingMilestone && milestoneScript) {
      const n = pendingMilestone;
      pendingMilestone = 0;
      const m = milestoneScript(n);
      if (m) await m(api);
    }
  } catch (e) {
    console.error('script error', e);
  } finally {
    pendingMilestone = 0;
    useGame.setState({ busy: false, line: null, choices: null, catBubble: null, lineResolve: null, choiceResolve: null });
    if (game().catEmote !== 'sleep') useGame.setState({ catEmote: 'idle' });
    game().save();
  }
  return true;
}

/** Advance the current line (tap / space / enter). */
export function advance() {
  const r = game().lineResolve;
  if (r) r();
}
