// Shared game types. Adding a chapter = add new SceneIds/Beats and a story file.

export type SceneId =
  | 'living'
  | 'kitchen'
  | 'bedroom'
  | 'bathroom'
  | 'paradise'
  | 'town'
  | 'festival'
  | 'contest'
  // Chapter 2
  | 'museum'
  | 'planetpineapple'
  // Chapter 3
  | 'space';

/** Story position inside a chapter. Each beat can be resumed after a refresh. */
export type Beat =
  // Chapter 1
  | 'intro'
  | 'house'
  | 'paradise'
  | 'town'
  | 'festival'
  | 'contest'
  | 'cherry'
  | 'gifts'
  | 'planetBark'
  | 'done'
  // Chapter 2
  | 'c2_home'
  | 'c2_lucky'
  | 'c2_roam'
  | 'c2_picnic'
  | 'c2_museum'
  | 'c2_planet'
  | 'c2_rolo'
  | 'c2_explosion'
  | 'c2_feast'
  | 'c2_owner'
  | 'c2_done'
  // Chapter 3
  | 'c3_excuse'
  | 'c3_attack'
  | 'c3_star'
  | 'c3_evolution'
  | 'c3_overlord'
  | 'c3_done';

export type Screen = 'menu' | 'game' | 'chapters' | 'settings' | 'complete' | 'comingsoon';

export type Speaker = 'narrator' | 'cat' | 'lucky' | 'cherry' | 'owner' | 'host' | 'god' | 'contestant' | 'rolo' | 'george' | 'overlord';

export type NarratorMood = 'calm' | 'curious' | 'suspicious' | 'annoyed' | 'angry' | 'furious' | 'defeated' | 'shocked';

export type CatEmote =
  | 'idle'
  | 'happy'
  | 'sparkle'
  | 'surprised'
  | 'excited'
  | 'paw'
  | 'stare'
  | 'sit'
  | 'meow'
  | 'proud'
  | 'sleep'
  | 'jump'
  | 'groom'
  | 'zoomies'
  | 'sad'
  | 'smug';

export interface DialogueLine {
  speaker: Speaker;
  /** Name shown on the box; defaults to the speaker's name. */
  name?: string;
  text: string;
  /** For the cat: what the meow means, shown in small italics. */
  translation?: string;
  mood?: NarratorMood;
  /** Big shouting text (narrator meltdowns). */
  shout?: boolean;
  /** Stage direction instead of speech, e.g. "*sighs*". */
  action?: boolean;
}

export interface Choice {
  text: string;
  /** Small hint under the button, e.g. "(meow)". */
  sub?: string;
  icon?: string;
}

export interface Progress {
  version: number;
  started: boolean;
  beat: Beat;
  scene: SceneId;
  /** Unique cat things discovered (for sparkles / "which have I found"). */
  tasks: string[];
  /** Total cat things done toward the 80, counting repeats. */
  deeds?: number;
  items: string[];
  flags: Record<string, number | string | boolean>;
  catPos?: [number, number];
  chapter1Complete: boolean;
  /** Which chapter is currently being played (1 by default). */
  chapter?: 1 | 2 | 3;
  chapter2Complete?: boolean;
  chapter3Complete?: boolean;
  savedAt?: number;
}

export interface Settings {
  music: number;
  sfx: number;
  textSpeed: 'slow' | 'normal' | 'fast' | 'instant';
  quality: 'low' | 'high';
  reduceMotion: boolean;
  hints: boolean;
}

export type MinigameKind = 'toyChase' | 'laser' | 'tissues';
export interface Minigame {
  kind: MinigameKind;
  hits: number;
  needed: number;
  timeLeft: number;
  /** Current target position on the floor (x, z). */
  pos: [number, number];
}
