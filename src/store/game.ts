// Central game state (zustand). Progress + settings persist in localStorage.
import { create } from 'zustand';
import type { Beat, CatEmote, Choice, DialogueLine, Minigame, Progress, SceneId, Screen, Settings } from '../engine/types';
import { TASK_GOAL } from '../data/tasks';

export const SAVE_KEY = 'pcph-save-v1';
export const SETTINGS_KEY = 'pcph-settings-v1';

export const freshProgress = (): Progress => ({
  version: 1,
  started: false,
  beat: 'intro',
  scene: 'living',
  tasks: [],
  deeds: 0,
  items: [],
  flags: {},
  chapter1Complete: false,
});

const defaultSettings: Settings = { music: 0.5, sfx: 0.8, textSpeed: 'normal', quality: 'high', reduceMotion: false, hints: true };

function safeRead<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function safeWrite(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage full or blocked: the game still works, it just won't remember */
  }
}

/** Mutable cat transform, updated every frame by the Cat component (kept out of React state). */
export const catXform = { x: 0, y: 0, z: 0, rot: 0, moving: false, speed: 0 };

/** Continuous walk input from WASD / arrow keys and the on-screen mobile joystick.
 *  x = left(-1)…right(+1), z = up/forward(-1)…down(+1), in world axes (the camera has no yaw).
 *  When active, it drives the cat directly and overrides tap-to-walk. */
export const moveInput = { x: 0, z: 0, keyx: 0, keyz: 0, joyx: 0, joyz: 0 };

/** Player camera control for free-roam: `yaw` orbits the camera around the look target,
 *  `spin` (-1/0/+1) is set while a rotate button or Q/E key is held. Reset per scene. */
export const cameraCtl = { yaw: 0, spin: 0 };

export interface Toast {
  id: number;
  text: string;
  icon?: string;
  kind?: 'task' | 'item' | 'info';
}

export type Overlay = 'inventory' | 'tasks' | 'catmenu' | 'pause' | null;

interface State {
  screen: Screen;
  settings: Settings;
  progress: Progress;
  hasSave: boolean;

  // script / dialogue
  busy: boolean;
  line: DialogueLine | null;
  choices: Choice[] | null;
  lineResolve: (() => void) | null;
  choiceResolve: ((i: number) => void) | null;

  // presentation
  catEmote: CatEmote;
  catBubble: string | null;
  walkTarget: [number, number] | null;
  walkResolve: (() => void) | null;
  walkSpeed: number;
  shot: string | null;
  iris: 'open' | 'closing' | 'closed' | 'opening';
  shake: number;
  confetti: number;
  overlay: Overlay;
  toasts: Toast[];
  minigame: Minigame | null;
  minigameResolve: ((ok: boolean) => void) | null;
  hover: string | null;
  objective: string;
  /** Props that only exist during a cutscene (keyed by name). */
  stage: Record<string, number | string | boolean>;

  setScreen: (s: Screen) => void;
  setSettings: (p: Partial<Settings>) => void;
  setProgress: (fn: (p: Progress) => Progress) => void;
  save: () => void;
  newGame: () => void;
  resetAll: () => void;
  hasTask: (id: string) => boolean;
  taskCount: () => number;
  setFlag: (k: string, v: number | string | boolean) => void;
  flag: (k: string) => number | string | boolean | undefined;
  setBeat: (b: Beat) => void;
  setScene: (s: SceneId) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dropToast: (id: number) => void;
  setStage: (k: string, v: number | string | boolean) => void;
}

let toastId = 1;

export const useGame = create<State>()((set, get) => {
  const saved = safeRead<Progress>(SAVE_KEY);
  const settings = { ...defaultSettings, ...(safeRead<Partial<Settings>>(SETTINGS_KEY) || {}) };
  return {
    screen: 'menu',
    settings,
    progress: saved && saved.version === 1 ? { ...freshProgress(), ...saved } : freshProgress(),
    hasSave: !!(saved && saved.started),

    busy: false,
    line: null,
    choices: null,
    lineResolve: null,
    choiceResolve: null,

    catEmote: 'idle',
    catBubble: null,
    walkTarget: null,
    walkResolve: null,
    walkSpeed: 2.2,
    shot: null,
    iris: 'open',
    shake: 0,
    confetti: 0,
    overlay: null,
    toasts: [],
    minigame: null,
    minigameResolve: null,
    hover: null,
    objective: '',
    stage: {},

    setScreen: (screen) => set({ screen }),
    setSettings: (p) => {
      const s = { ...get().settings, ...p };
      safeWrite(SETTINGS_KEY, s);
      set({ settings: s });
    },
    setProgress: (fn) => set({ progress: fn(get().progress) }),
    save: () => {
      const p = { ...get().progress, catPos: [catXform.x, catXform.z] as [number, number], savedAt: Date.now() };
      if (!p.started) return;
      safeWrite(SAVE_KEY, p);
      set({ progress: p, hasSave: true });
    },
    newGame: () => {
      const p = { ...freshProgress(), started: true };
      safeWrite(SAVE_KEY, p);
      set({ progress: p, hasSave: true, stage: {}, catEmote: 'idle', catBubble: null, shot: null, overlay: null, minigame: null, line: null, choices: null });
    },
    resetAll: () => {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch {
        /* ignore */
      }
      set({ progress: freshProgress(), hasSave: false });
    },
    hasTask: (id) => get().progress.tasks.includes(id),
    // counts total cat things done (repeats included), never below the number of unique ones
    taskCount: () => {
      const p = get().progress;
      return Math.min(Math.max(p.deeds ?? 0, p.tasks.length), TASK_GOAL);
    },
    setFlag: (k, v) => set({ progress: { ...get().progress, flags: { ...get().progress.flags, [k]: v } } }),
    flag: (k) => get().progress.flags[k],
    setBeat: (beat) => {
      set({ progress: { ...get().progress, beat } });
      get().save();
    },
    setScene: (scene) => set({ progress: { ...get().progress, scene } }),
    toast: (t) => {
      const id = toastId++;
      set({ toasts: [...get().toasts.slice(-3), { ...t, id }] });
      setTimeout(() => get().dropToast(id), 2600);
    },
    dropToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
    setStage: (k, v) => set({ stage: { ...get().stage, [k]: v } }),
  };
});

export const game = () => useGame.getState();
