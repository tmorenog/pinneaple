// The house: Living Room, Kitchen, Bedroom, Bathroom. Every one of the 80 "cat things"
// (minus the 6 tap-yourself ones) is a Hot spot here. Furniture is low-poly toon kit.
import { type ReactNode } from 'react';
import { Part } from '../three/prims';
import { P, pineappleTexture, signTexture } from '../three/toon';
import { RoomShell, Door, Arch, Window, Rug, Sunbeam } from './kit';
import { Hot } from './Hot';
import { Pineapple, Crown } from '../characters/Pineapple';
import { Person } from '../characters/People';
import { useGame, game } from '../store/game';
import { beginAdventure } from '../story/chapter1';
import { TASK_GOAL } from '../data/tasks';
import type { ScriptAPI } from '../engine/script';
import type { CatEmote, NarratorMood, SceneId } from '../engine/types';

/* ------------------------------------------------------------------ Spot helper */

interface SpotProps {
  label: string;
  task: string;
  walk?: [number, number];
  face?: [number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  hintY?: number;
  /** cat meow translation */
  cat?: string;
  meow?: string;
  emote?: CatEmote;
  /** narrator line after */
  nar?: string;
  mood?: NarratorMood;
  item?: string;
  sfx?: string;
  perch?: [number, number, number]; // y, x, z to hop to
  children?: ReactNode;
  use?: (s: ScriptAPI) => Promise<void>;
}

/** A standard do-a-cat-thing hotspot: walk over, meow, narrator snarks, task done. */
function Spot({ label, task, walk, face, position, rotation, scale, hintY, cat, meow = 'Meow!', emote = 'paw', nar, mood = 'annoyed', item, sfx, perch, children, use }: SpotProps) {
  return (
    <Hot
      label={label}
      task={task}
      walk={walk}
      face={face}
      position={position}
      rotation={rotation}
      scale={scale}
      hintY={hintY}
      use={
        use ||
        (async (s) => {
          if (perch) await s.perch(perch[0], perch[1], perch[2]);
          if (sfx) s.sfx(sfx as Parameters<ScriptAPI['sfx']>[0]);
          if (cat) await s.cat(cat, meow, emote);
          else s.emote(emote);
          if (nar) await s.n(nar, mood);
          if (item) s.give(item);
          s.task(task);
          if (perch) await s.perch(0);
        })
      }
    >
      {children}
    </Hot>
  );
}

/** A hidden mini pineapple. Disappears once found. */
function Mini({ label, task, position, walk }: { label: string; task: string; position: [number, number, number]; walk: [number, number] }) {
  const done = useGame((s) => s.progress.tasks.includes(task));
  return (
    <Hot
      label={label}
      task={task}
      walk={walk}
      position={position}
      hintY={0.5}
      use={async (s) => {
        await s.cat('A hidden pineapple! It is MINE now.', 'Prrp!', 'sparkle');
        s.give('minis', true);
        s.sfx('sparkle');
        s.task(task);
      }}
    >
      {!done && <Pineapple s={0.3} />}
    </Hot>
  );
}

/** A small plush of the black cat in its pineapple hat — merch of yourself. */
function PlushCat({ s = 1 }: { s?: number }) {
  return (
    <group scale={s}>
      <Part geo="rbox" args={[0.34, 0.3, 0.26, 0.12]} color={P.cat} position={[0, 0.16, 0]} />
      <Part geo="cone" args={[0.09, 0.15, 4]} color={P.cat} position={[-0.11, 0.35, 0]} rotation={[0, 0.8, 0.12]} />
      <Part geo="cone" args={[0.09, 0.15, 4]} color={P.cat} position={[0.11, 0.35, 0]} rotation={[0, 0.8, -0.12]} />
      <Part geo="sphere" args={[0.035, 8, 6]} color={P.eye} position={[-0.08, 0.2, 0.14]} outline={false} />
      <Part geo="sphere" args={[0.035, 8, 6]} color={P.eye} position={[0.08, 0.2, 0.14]} outline={false} />
      <Part geo="sphere" args={[0.02, 6, 5]} color={P.ink} position={[0, 0.15, 0.15]} outline={false} />
      <group position={[0, 0.34, 0]} scale={0.42}><Pineapple s={0.4} /></group>
    </group>
  );
}

/** The explorer backpack — empty, or packed with a plush peeking out the top. */
function Backpack({ packed = false }: { packed?: boolean }) {
  return (
    <group>
      <Part geo="rbox" args={[0.5, 0.56, 0.34, 0.14]} color={P.pine} position={[0, 0.34, 0]} />
      <Part geo="rbox" args={[0.42, 0.26, 0.14, 0.08]} color={P.pineDark} position={[0, 0.22, 0.2]} />
      <Part geo="rbox" args={[0.52, 0.16, 0.37, 0.07]} color={P.pineLeaf} position={[0, 0.56, 0]} />
      <Part geo="box" args={[0.08, 0.5, 0.06]} color={P.pineDark} position={[-0.15, 0.36, -0.17]} />
      <Part geo="box" args={[0.08, 0.5, 0.06]} color={P.pineDark} position={[0.15, 0.36, -0.17]} />
      <group position={[0, 0.22, 0.28]} scale={0.26}><Pineapple s={0.32} /></group>
      {packed && <group position={[0.12, 0.62, 0]} scale={0.62}><PlushCat s={0.8} /></group>}
      {packed && <group position={[-0.14, 0.6, 0.06]} scale={0.5}><Pineapple s={0.3} face /></group>}
    </group>
  );
}

/** A collectible that gives an item and vanishes once picked up. */
function Collectible({ label, task, item, position, walk, hintY = 0.4, cat, meow = 'Mrrp!', nar, mood = 'annoyed', children }: {
  label: string; task: string; item: string; position: [number, number, number]; walk: [number, number]; hintY?: number;
  cat: string; meow?: string; nar?: string; mood?: NarratorMood; children: ReactNode;
}) {
  const done = useGame((s) => s.progress.tasks.includes(task));
  if (done) return null;
  return (
    <Hot label={label} task={task} position={position} walk={walk} hintY={hintY}
      use={async (s) => {
        await s.cat(cat, meow, 'sparkle');
        s.give(item);
        s.sfx('sparkle');
        if (nar) await s.n(nar, mood);
        s.task(task);
      }}>
      {children}
    </Hot>
  );
}

/** Pack-the-backpack mini-quest: find the stuffed pineapple + cat plush, then pack them before the festival. */
function BackpackQuest() {
  const packed = useGame((s) => !!s.progress.flags.packed);
  const hasBag = useGame((s) => s.progress.items.includes('backpack'));
  return (
    <>
      <Collectible label="Stuffed Pineapple" task="plush_pine" item="plushPineapple" position={[1.25, 0.62, 0.7]} walk={[0.7, 0.7]} hintY={0.35}
        cat="A stuffed pineapple! Soft, squishy, one googly eye. I accept it as my child." nar="Even the toys are pineapples. I should have expected this. I did not." mood="defeated">
        <group position={[0, 0.06, 0]}><Pineapple s={0.26} face /></group>
      </Collectible>
      <Collectible label="Pineapple-Cat Plush" task="plush_cat" item="plushCat" position={[-2.0, 0.66, 1.75]} walk={[-2.0, 0.95]} hintY={0.4}
        cat="It's a tiny plush of ME. In the hat. Someone made MERCH. I'm famous." nar="There is a plush toy of you. Wearing the hat. The pineapple empire has a gift shop now." mood="shocked">
        <group scale={0.62}><PlushCat /></group>
      </Collectible>
      <Hot
        label={packed ? 'Backpack — packed & ready!' : hasBag ? 'Pack the Backpack' : 'The Backpack'}
        task={hasBag && !packed ? 'bag_pack' : undefined}
        position={[-0.5, 0, 1.8]}
        walk={[-0.5, 1.1]}
        hintY={0.8}
        use={async (s) => {
          if (!hasBag) {
            await s.cat('An empty backpack! For adventures. And snacks. Mostly snacks.', 'Mrp?', 'excited');
            s.give('backpack');
            await s.n('An explorer backpack. I wonder what you could possibly want to fill it with. I dread the answer.', 'suspicious');
            s.task('bag_find');
            return;
          }
          if (packed) {
            await s.cat('All packed. Snacks: secured. Plush: secured. Festival: ready.', 'Mrrow!', 'proud');
            return;
          }
          const items = game().progress.items;
          const hasPine = items.includes('plushPineapple');
          const hasCat = items.includes('plushCat');
          if (hasPine && hasCat) {
            await s.cat('Backpack, meet plushies. Plushies, backpack. We are going to the festival PREPARED.', 'Mrrp!', 'sparkle');
            s.sfx('sparkle');
            s.confetti();
            s.flag('packed', true);
            await s.n('You packed a stuffed pineapple AND a plush of yourself into a backpack. For a trip across the street. Thorough.', 'defeated');
            s.task('bag_pack');
          } else {
            const missing = !hasPine && !hasCat ? 'the stuffed pineapple and your cat plush' : !hasPine ? 'the stuffed pineapple' : 'your cat plush';
            await s.cat(`I can't pack yet — I still need ${missing}!`, 'Mrr?', 'stare');
            await s.n(`Go find ${missing} first. I cannot believe I am helping with this.`, 'annoyed');
          }
        }}
      >
        <Backpack packed={packed} />
      </Hot>
    </>
  );
}

/** A room exit (archway / door) that walks the cat through to another scene. */
function GoSpot({ label, to, from, walk, position, rotation, children }: { label: string; to: SceneId; from?: SceneId; walk: [number, number]; position?: [number, number, number]; rotation?: [number, number, number]; children: ReactNode }) {
  return (
    <Hot label={label} walk={walk} position={position} rotation={rotation} use={async (s) => { await s.goto(to, from); }}>
      {children}
    </Hot>
  );
}

/* ------------------------------------------------------------------ furniture bits */

function WallShelf({ color = P.woodLight }: { color?: string }) {
  return (
    <group>
      <Part geo="box" args={[1.3, 0.08, 0.3]} color={color} position={[0, 0, 0]} />
      <Part geo="box" args={[0.16, 0.16, 0.16]} color={P.coral} position={[-0.4, 0.12, 0]} />
      <Part geo="cyl" args={[0.09, 0.11, 0.2, 8]} color={P.mint} position={[0.05, 0.14, 0]} />
      <Part geo="dodeca" args={[0.11, 0]} color={P.lavender} position={[0.45, 0.13, 0]} />
    </group>
  );
}

function MysteriousDoor() {
  const count = useGame((s) => s.taskCount());
  const open = count >= TASK_GOAL;
  const glow = open ? '#ffe14a' : '#ffd86b';
  return (
    <Hot
      label={open ? 'The Mysterious Door ✨' : 'The Mysterious Door'}
      walk={[0.5, -1.9]}
      hintY={2.5}
      use={async (s) => {
        if (game().taskCount() >= TASK_GOAL) {
          await beginAdventure(s);
        } else {
          s.emote('stare');
          await s.cat('Let me in. LET ME IN.', 'Mrrrow!', 'stare');
          await s.n(`It is locked. You have done ${game().taskCount()} of ${TASK_GOAL} cat things. The door seems to be... waiting.`, 'suspicious');
          await s.n('Do not ask me how a door waits. I do not make the rules in this house.', 'annoyed');
        }
      }}
    >
      <group>
        <Part geo="rbox" args={[1.4, 2.5, 0.18, 0.04]} color={P.pineDark} position={[0, 1.25, 0]} />
        <Part geo="rbox" args={[1.1, 2.2, 0.1, 0.03]} color={P.pine} map={pineappleTexture()} position={[0, 1.25, 0.06]} />
        <mesh position={[0, 1.25, 0.12]}>
          <planeGeometry args={[1.0, 2.1]} />
          <meshBasicMaterial color={glow} transparent opacity={open ? 0.55 : 0.2} />
        </mesh>
        <Part geo="sphere" args={[0.07, 8, 6]} color={P.pineLeaf} position={[0.45, 1.25, 0.14]} />
        <group position={[0, 2.75, 0.1]} scale={0.7}><Crown s={0.9} /></group>
        <mesh position={[0, 0.2, 0.2]}>
          <planeGeometry args={[1.2, 0.3]} />
          <meshBasicMaterial map={signTexture(open ? 'OPEN?' : '???', { bg: P.cream, fg: P.pineDark, border: P.pineDark })} transparent />
        </mesh>
      </group>
    </Hot>
  );
}

/* ================================================================== LIVING ROOM */

/* ------------------------------------------------------------------ pineapple decor */

/** A cat bed shaped like a pineapple (bowl base + leafy crown headrest). */
/** A cozy pineapple cave-bed: a quilted dome with a round opening the cat curls into,
 *  a soft cushion inside, and a big bushy leafy top (like the plush pineapple cat caves). */
function PineappleBed() {
  return (
    <group>
      {/* soft quilted base pad (wider, two-tone) */}
      <Part geo="cyl" args={[0.78, 0.82, 0.22, 22]} color="#f0b945" map={pineappleTexture()} position={[0, 0.11, 0]} />
      <Part geo="torus" args={[0.76, 0.1, 10, 24]} color="#ffd86a" position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} outline={false} />
      {/* the plush dome shell (fuller sphere) */}
      <Part geo="sphere" args={[0.78, 18, 14]} color="#ffd84a" map={pineappleTexture()} position={[0, 0.72, 0]} scale={[1, 1.0, 1]} />
      {/* warm, cosy (not pitch-black) interior seen through the opening */}
      <Part geo="sphere" args={[0.6, 16, 12]} color="#5a3217" position={[0, 0.56, -0.02]} outline={false} />
      {/* the round cave opening with a thick quilted two-ring rim */}
      <Part geo="circle" args={[0.46, 28]} color="#3a2110" position={[0, 0.54, 0.7]} outline={false} />
      <Part geo="torus" args={[0.5, 0.14, 12, 28]} color="#ffc23c" map={pineappleTexture()} position={[0, 0.54, 0.64]} outline={false} />
      <Part geo="torus" args={[0.52, 0.06, 10, 28]} color="#ffe07a" position={[0, 0.54, 0.62]} outline={false} />
      {/* a big soft plush cushion filling the mouth of the cave */}
      <Part geo="sphere" args={[0.46, 16, 12]} color={P.pink} position={[0, 0.3, 0.5]} scale={[1, 0.5, 0.95]} outline={false} />
      <Part geo="sphere" args={[0.34, 12, 8]} color="#ffd1e0" position={[0, 0.4, 0.56]} scale={[1, 0.42, 0.9]} outline={false} />
      {/* big bushy vivid-green leafy crown on top */}
      <group position={[0, 1.22, 0]} scale={2.5}><Crown s={1.0} n={14} color="#3faa46" dark="#2c8039" /></group>
    </group>
  );
}

/** A little round table with a pineapple-textured top. */
function PineappleTable({ children }: { children?: ReactNode }) {
  return (
    <group>
      <Part geo="cyl" args={[0.6, 0.6, 0.1, 18]} color={P.pine} map={pineappleTexture()} position={[0, 0.56, 0]} />
      <Part geo="cyl" args={[0.09, 0.11, 0.56, 10]} color={P.woodDark} position={[0, 0.28, 0]} />
      <Part geo="cyl" args={[0.34, 0.4, 0.06, 14]} color={P.woodDark} position={[0, 0.03, 0]} />
      {children}
    </group>
  );
}

/** Pineapple-print curtains (valance + two side panels) for a window. */
function PineCurtains({ w = 1.7 }: { w?: number }) {
  return (
    <group>
      <Part geo="box" args={[w + 0.7, 0.32, 0.1]} color={P.pine} map={pineappleTexture()} position={[0, 0.86, 0.1]} outline={false} />
      {[-1, 1].map((sgn) => (
        <Part key={sgn} geo="box" args={[0.38, 1.7, 0.09]} color={P.pineDark} map={pineappleTexture()} position={[sgn * (w / 2 + 0.12), -0.05, 0.07]} outline={false} />
      ))}
    </group>
  );
}

/** A garland of mini pineapples strung along a wall. */
function PineGarland({ y, z, n = 12, xw = 9, rot = 0 }: { y: number; z: number; n?: number; xw?: number; rot?: number }) {
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const x = -xw / 2 + i * (xw / (n - 1));
        return <group key={i} position={[x, y + (i % 2) * 0.1, z]} rotation={[0, rot, 0]} scale={0.26}><Pineapple s={0.5} /></group>;
      })}
    </group>
  );
}

/** Framed pineapple wall art. */
function PineArt({ position, bg = P.sky }: { position: [number, number, number]; bg?: string }) {
  return (
    <group position={position}>
      <Part geo="box" args={[0.72, 0.9, 0.05]} color={P.cream} />
      <Part geo="box" args={[0.6, 0.78, 0.02]} color={bg} position={[0, 0, 0.03]} outline={false} />
      <group position={[0, -0.05, 0.07]} scale={0.6}><Pineapple s={0.6} /></group>
    </group>
  );
}

/** A bowl heaped with pineapples. */
function PineBowl({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <Part geo="cyl" args={[0.26, 0.17, 0.16, 14]} color={P.cream} position={[0, 0.08, 0]} />
      <group position={[-0.09, 0.2, 0]} scale={0.4}><Pineapple s={0.5} /></group>
      <group position={[0.1, 0.2, 0.06]} scale={0.36}><Pineapple s={0.5} /></group>
      <group position={[0.02, 0.3, -0.05]} scale={0.34}><Pineapple s={0.5} /></group>
    </group>
  );
}

/** A hanging pineapple pendant light (lowers the ceiling for a cozy feel). */
function PinePendant({ x = 0, z = 0, drop = 0.8 }: { x?: number; z?: number; drop?: number }) {
  return (
    <group position={[x, 3.55, z]}>
      <Part geo="cyl" args={[0.015, 0.015, drop, 4]} color={P.greyDark} position={[0, -drop / 2, 0]} outline={false} />
      <group position={[0, -drop, 0]} scale={0.5}>
        <Part geo="ico" args={[0.3, 0]} color={P.pine} map={pineappleTexture()} scale={[1, 1.3, 1]} emissive="#ffcf3f" emissiveIntensity={0.5} />
        <group position={[0, 0.5, 0]}><Crown s={0.9} /></group>
      </group>
    </group>
  );
}

/** A flat pineapple-print floor cushion. */
function PineFloorCushion({ position, rot = 0, c = P.pine }: { position: [number, number, number]; rot?: number; c?: string }) {
  return <Part geo="rbox" args={[0.6, 0.16, 0.6, 0.1]} color={c} map={pineappleTexture()} position={position} rotation={[0, rot, 0]} outline={false} />;
}

/** A pyramid stack of pineapples. */
function PineStack({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <group position={[-0.3, 0.3, 0]}><Pineapple s={0.5} /></group>
      <group position={[0.3, 0.3, 0]}><Pineapple s={0.5} /></group>
      <group position={[0, 0.3, 0.34]}><Pineapple s={0.5} /></group>
      <group position={[0, 0.74, 0.12]}><Pineapple s={0.5} /></group>
    </group>
  );
}

/** Triangular pennant bunting lined with mini pineapples. */
function PineBunting({ y, z, n = 14, xw = 9.6, rot = 0 }: { y: number; z: number; n?: number; xw?: number; rot?: number }) {
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const x = -xw / 2 + i * (xw / (n - 1));
        return <Part key={i} geo="cone" args={[0.13, 0.3, 4]} color={i % 2 ? P.pine : P.coral} position={[x, y, z]} rotation={[Math.PI, rot, 0]} outline={false} />;
      })}
    </group>
  );
}

/** A tall standing potted pineapple plant. */
function PinePot({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <Part geo="cyl" args={[0.26, 0.2, 0.4, 12]} color={P.coral} position={[0, 0.2, 0]} />
      <Part geo="cyl" args={[0.28, 0.28, 0.06, 12]} color="#ff7f69" position={[0, 0.4, 0]} outline={false} />
      <group position={[0, 0.5, 0]}><Pineapple s={0.7} /></group>
    </group>
  );
}

/** A string of warm fairy lights with a few mini pineapple bulbs. */
function StringLights({ y, z, n = 14, xw = 5.8, rot = 0, c = '#fff2b0' }: { y: number; z: number; n?: number; xw?: number; rot?: number; c?: string }) {
  return (
    <group rotation={[0, rot, 0]}>
      {Array.from({ length: n }).map((_, i) => {
        const x = -xw / 2 + i * (xw / (n - 1));
        const dip = Math.sin((i / (n - 1)) * Math.PI) * -0.0; // flat wire
        const pineapple = i % 4 === 0;
        return (
          <group key={i} position={[x, y + dip, z]}>
            <Part geo="cyl" args={[0.006, 0.006, 0.12, 4]} color={P.ink} position={[0, 0.06, 0]} outline={false} />
            {pineapple ? (
              <group scale={0.14}><Pineapple s={0.5} /></group>
            ) : (
              <Part geo="sphere" args={[0.05, 6, 5]} color={c} position={[0, -0.02, 0]} emissive="#ffd24a" emissiveIntensity={0.9} outline={false} />
            )}
          </group>
        );
      })}
    </group>
  );
}

/** A glowing crystal-glass pineapple figurine (from the inspo). */
function CrystalPineapple({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <Part geo="ico" args={[0.14, 0]} color="#ffd94a" position={[0, 0.16, 0]} scale={[1, 1.5, 1]} emissive="#ffcf3f" emissiveIntensity={0.7} opacity={0.85} outline={false} />
      <group position={[0, 0.42, 0]} scale={0.7}><Crown s={0.8} /></group>
    </group>
  );
}

/** A squishy pineapple-pattern cat plushie (from the inspo). */
function PineCatPlush({ position, rot = 0, s = 1 }: { position: [number, number, number]; rot?: number; s?: number }) {
  const tex = pineappleTexture();
  return (
    <group position={position} rotation={[0, rot, 0]} scale={s}>
      {/* body */}
      <Part geo="rbox" args={[0.42, 0.5, 0.32, 0.16]} color={P.pine} map={tex} position={[0, 0.26, 0]} outline={false} />
      {/* head */}
      <Part geo="rbox" args={[0.36, 0.3, 0.3, 0.14]} color={P.pine} map={tex} position={[0, 0.56, 0.02]} outline={false} />
      {/* green ears */}
      {[-1, 1].map((sgn) => (
        <Part key={sgn} geo="cone" args={[0.08, 0.14, 4]} color={P.pineLeaf} position={[sgn * 0.13, 0.74, 0.02]} outline={false} />
      ))}
      {/* closed happy eyes + cheeks */}
      {[-1, 1].map((sgn) => (
        <Part key={sgn} geo="box" args={[0.07, 0.015, 0.01]} color={P.ink} position={[sgn * 0.09, 0.57, 0.18]} outline={false} />
      ))}
      <Part geo="sphere" args={[0.03, 6, 5]} color={P.pink} position={[-0.14, 0.52, 0.17]} outline={false} />
      <Part geo="sphere" args={[0.03, 6, 5]} color={P.pink} position={[0.14, 0.52, 0.17]} outline={false} />
      {/* little paws */}
      {[-1, 1].map((sgn) => (
        <Part key={sgn} geo="sphere" args={[0.07, 7, 6]} color={P.pine} position={[sgn * 0.14, 0.14, 0.14]} outline={false} />
      ))}
    </group>
  );
}

/** A pineapple cat tower: sisal post + a leafy-topped condo + a dangly pom. */
function PineCatTower() {
  const tex = pineappleTexture();
  return (
    <group>
      {/* plush two-tone base */}
      <Part geo="cyl" args={[0.58, 0.64, 0.14, 18]} color="#f0b945" map={tex} position={[0, 0.07, 0]} />
      <Part geo="cyl" args={[0.5, 0.5, 0.06, 18]} color={P.cream} position={[0, 0.16, 0]} outline={false} />
      {/* sisal posts with ribbing */}
      <Part geo="cyl" args={[0.12, 0.12, 1.0, 10]} color="#cda85f" position={[-0.18, 0.6, 0.12]} />
      <Part geo="cyl" args={[0.12, 0.12, 1.0, 10]} color="#cda85f" position={[0.18, 0.6, -0.1]} />
      {[0.35, 0.6, 0.85].map((yy) => (
        <group key={yy}>
          <Part geo="torus" args={[0.12, 0.02, 6, 10]} color="#b8954f" position={[-0.18, yy, 0.12]} rotation={[Math.PI / 2, 0, 0]} outline={false} />
          <Part geo="torus" args={[0.12, 0.02, 6, 10]} color="#b8954f" position={[0.18, yy, -0.1]} rotation={[Math.PI / 2, 0, 0]} outline={false} />
        </group>
      ))}
      {/* pineapple condo */}
      <Part geo="cyl" args={[0.52, 0.44, 0.64, 18]} color={P.pine} map={tex} position={[0, 1.4, 0]} />
      <Part geo="sphere" args={[0.52, 16, 12]} color={P.pine} map={tex} position={[0, 1.72, 0]} scale={[1, 0.72, 1]} />
      {/* round doorway with a rim */}
      <Part geo="cyl" args={[0.26, 0.26, 0.22, 16]} color="#4a3016" position={[0, 1.45, 0.42]} rotation={[Math.PI / 2, 0, 0]} outline={false} />
      <Part geo="torus" args={[0.27, 0.05, 10, 18]} color="#ffc23c" map={tex} position={[0, 1.45, 0.48]} outline={false} />
      {/* a cosy top perch platform with a cushion */}
      <Part geo="cyl" args={[0.42, 0.42, 0.08, 18]} color="#f0b945" map={tex} position={[0, 2.12, 0]} />
      <Part geo="cyl" args={[0.34, 0.34, 0.09, 16]} color={P.pink} position={[0, 2.2, 0]} outline={false} />
      {/* bushy leafy crown on top */}
      <group position={[0, 2.34, 0]}><Crown s={1.5} n={12} color="#3faa46" dark="#2c8039" /></group>
      {/* dangly pom on a string */}
      <Part geo="cyl" args={[0.008, 0.008, 0.4, 4]} color={P.ink} position={[0.48, 1.55, 0.34]} outline={false} />
      <Part geo="sphere" args={[0.1, 8, 6]} color={P.cream} position={[0.48, 1.35, 0.34]} outline={false} />
    </group>
  );
}

/** A sisal scratching ball shaped like a pineapple, on a leaf mat. */
function FruitScratchBall() {
  const tex = pineappleTexture();
  return (
    <group>
      {/* green leaf mat */}
      <Part geo="cyl" args={[0.5, 0.5, 0.05, 7]} color={P.pineLeaf} position={[0, 0.025, 0]} outline={false} />
      {/* sisal pineapple ball */}
      <Part geo="sphere" args={[0.34, 14, 11]} color={P.pine} map={tex} position={[0, 0.36, 0]} />
      {/* little leafy tuft */}
      <group position={[0, 0.68, 0]} scale={0.6}><Crown s={0.9} /></group>
    </group>
  );
}

/** A pineapple-print tissue box. */
function PineTissueBox({ position = [0, 0, 0] as [number, number, number] }: { position?: [number, number, number] }) {
  return (
    <group position={position}>
      <Part geo="rbox" args={[0.3, 0.16, 0.2, 0.03]} color={P.pine} map={pineappleTexture()} position={[0, 0.08, 0]} />
      <Part geo="box" args={[0.11, 0.07, 0.02]} color="#fffaf2" position={[0, 0.17, 0]} rotation={[0, 0, 0.3]} outline={false} />
      <group position={[0, 0.2, 0]} scale={0.4}><Crown s={0.6} /></group>
    </group>
  );
}

/** A pineapple-shaped wall clock. */
function PineClock() {
  return (
    <group>
      <Part geo="cyl" args={[0.3, 0.3, 0.08, 16]} color={P.pine} map={pineappleTexture()} rotation={[Math.PI / 2, 0, 0]} />
      <Part geo="cyl" args={[0.22, 0.22, 0.02, 16]} color={P.cream} position={[0, 0, 0.05]} outline={false} />
      <Part geo="box" args={[0.02, 0.16, 0.02]} color={P.ink} position={[0, 0.05, 0.07]} outline={false} />
      <Part geo="box" args={[0.02, 0.11, 0.02]} color={P.ink} position={[0.04, -0.02, 0.07]} rotation={[0, 0, 1.2]} outline={false} />
      <group position={[0, 0.34, 0]} scale={0.5}><Crown s={0.8} /></group>
    </group>
  );
}

/** A tiny pineapple-shaped TV remote. */
function PineRemote({ position = [0, 0, 0] as [number, number, number] }: { position?: [number, number, number] }) {
  return (
    <group position={position}>
      <Part geo="rbox" args={[0.12, 0.04, 0.3, 0.02]} color={P.pine} map={pineappleTexture()} position={[0, 0.02, 0]} outline={false} />
      {[0.08, 0.0, -0.08].map((z) => (
        <Part key={z} geo="cyl" args={[0.015, 0.015, 0.01, 6]} color={P.coral} position={[0, 0.045, z]} rotation={[Math.PI / 2, 0, 0]} outline={false} />
      ))}
    </group>
  );
}

/** A pineapple TV screen panel (centered at local origin) for ceiling-mounting. */
function CeilingTv() {
  const tex = pineappleTexture();
  return (
    <group>
      <Part geo="rbox" args={[1.5, 0.95, 0.12, 0.06]} color={P.pine} map={tex} />
      <Part geo="box" args={[1.34, 0.78, 0.06]} color="#2a2633" position={[0, 0, 0.07]} />
      <Part geo="box" args={[1.2, 0.66, 0.02]} color="#7cc4ff" position={[0, 0, 0.1]} outline={false} emissive="#7cc4ff" emissiveIntensity={0.4} />
      <group position={[0, -0.05, 0.12]} scale={0.5}>
        <Part geo="ico" args={[0.18, 0]} color={P.pine} map={tex} scale={[1, 1.3, 1]} outline={false} />
        <group position={[0, 0.4, 0]} scale={0.7}><Crown s={0.6} /></group>
      </group>
    </group>
  );
}

/** A glowing pineapple table lamp. */
function PineLamp({ position = [0, 0, 0] as [number, number, number], s = 1 }: { position?: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      {/* little base */}
      <Part geo="cyl" args={[0.14, 0.17, 0.08, 12]} color={P.woodDark} position={[0, 0.04, 0]} />
      {/* glowing pineapple body */}
      <Part geo="ico" args={[0.2, 0]} color="#ffdf6a" map={pineappleTexture()} position={[0, 0.3, 0]} scale={[1, 1.5, 1]} emissive="#ffcf3f" emissiveIntensity={0.9} />
      <group position={[0, 0.6, 0]} scale={0.7}><Crown s={0.9} /></group>
      <pointLight position={[0, 0.35, 0]} intensity={2.2} distance={3} decay={1.6} color="#ffcf7a" />
    </group>
  );
}

/** A tropical pineapple drink cup with a straw (from the inspo). */
function TropicalSip({ position = [0, 0, 0] as [number, number, number], c = '#ffd84a' }: { position?: [number, number, number]; c?: string }) {
  return (
    <group position={position}>
      <Part geo="cyl" args={[0.1, 0.08, 0.26, 12]} color={c} map={pineappleTexture()} position={[0, 0.13, 0]} opacity={0.92} />
      {/* leafy lid */}
      <group position={[0, 0.28, 0]} scale={0.5}><Crown s={0.8} /></group>
      {/* straw */}
      <Part geo="cyl" args={[0.015, 0.015, 0.3, 6]} color={P.coral} position={[0.05, 0.4, 0]} rotation={[0, 0, 0.3]} outline={false} />
    </group>
  );
}

export function LivingRoom() {
  const townUnlocked = useGame((s) => !!s.progress.flags.townUnlocked);
  return (
    <RoomShell wall="#ffe6c2" stripe="#ffd089" floorA="#e8b472" floorB="#d79a56" w={5.6} d={5.2}>
      {/* ================= doors, on the smaller room's walls ================= */}
      {/* mysterious door — back wall, centre */}
      <group position={[-0.1, 0, -2.4]}>
        <MysteriousDoor />
      </group>
      <Spot label="Sniff the Door" task="door_sniff" walk={[-0.6, -1.2]} position={[-0.6, 0.5, -2.1]} hintY={0.6} emote="stare"
        cat="It smells like... holiday. And destiny." meow="Snff snff." nar="You have sniffed a door. Riveting stuff." mood="calm" />
      <Spot label="Listen at the Door" task="door_listen" walk={[0.4, -1.2]} position={[0.4, 0.5, -2.1]} hintY={0.6} emote="stare"
        cat="Singing! Tiny tropical singing!" meow="...!" nar="There is NOTHING behind that door. It is a wall. Probably." mood="suspicious" />

      {/* bedroom door — back wall, right */}
      <group position={[1.95, 0, -2.4]}>
        <GoSpot label="Bedroom →" to="bedroom" from="living" walk={[1.95, -1.4]}>
          <Door color={P.lavender} sign="BED" />
        </GoSpot>
      </group>

      {/* front door to town — left wall */}
      <group position={[-2.8, 0, 0.6]}>
        <Hot
          label={townUnlocked ? 'Front Door → Town' : 'Front Door'}
          walk={[-2.0, 0.6]}
          rotation={[0, Math.PI / 2, 0]}
          use={async (s) => {
            if (game().progress.flags.townUnlocked) {
              await s.goto('town', 'living');
            } else {
              s.emote('paw');
              await s.cat('Outside! I must go outside!', 'Mrrow!', 'excited');
              await s.n('It is locked. The great outdoors remains, mercifully, outdoors.', 'calm');
              s.task('frontdoor_try');
            }
          }}
        >
          <Door color={P.sky} label="HOME" />
        </Hot>
      </group>

      {/* kitchen arch — right wall */}
      <group position={[2.8, 0, -0.5]}>
        <GoSpot label="Kitchen →" to="kitchen" from="living" walk={[2.1, -0.5]} rotation={[0, -Math.PI / 2, 0]}>
          <Arch label="KITCHEN" side="right" />
        </GoSpot>
      </group>

      {/* ===================== BACK WALL (tidy row) ===================== */}
      {/* window with pineapple curtains */}
      <group position={[-1.85, 1.5, -2.36]}>
        <Window w={1.3} h={1.25} birds />
        <PineCurtains w={1.3} />
      </group>
      <Spot label="Birds!" task="window_watch" walk={[-1.85, -1.2]} position={[-1.85, 1.5, -2.24]} hintY={0.3} emote="excited"
        cat="Birds! Breakfast television!" meow="Ekekek!" nar="Those are birds. You are a cat. We have been over this." mood="calm" />

      {/* pineapple wall clock */}
      <group position={[-0.95, 2.4, -2.34]}>
        <PineClock />
      </group>
      <Spot label="Clock" task="clock_check" walk={[-0.95, -1.2]} position={[-0.95, 2.4, -2.22]} hintY={0.4} emote="stare"
        cat="It is officially Snack O'Clock." meow="Mow." nar="It is 3pm. It is always, somehow, snack o'clock to you." mood="annoyed" />

      {/* framed pineapple portrait */}
      <group position={[0.95, 2.2, -2.36]}><PineArt position={[0, 0, 0]} bg={P.pink} /></group>
      <Spot label="Family Portrait" task="picture_look" walk={[0.95, -1.2]} position={[0.95, 2.2, -2.22]} hintY={0.5}
        cat="Where is MY hat in this painting?" meow="Mrp?" nar="That is a painting of a pineapple. Your whole family is pineapples now, apparently." mood="calm" />

      {/* ===================== BACK-LEFT SLEEP CORNER (bed in the corner, tree beside) ===================== */}
      {/* the pineapple cave-bed, in the actual back-left corner, opening toward the camera */}
      <group position={[-2.15, 0, -1.9]} rotation={[0, 0.45, 0]} scale={0.78}>
        <PineappleBed />
      </group>
      <Hot label="Pineapple Bed" walk={[-1.7, -1.2]} position={[-2.15, 0.5, -1.9]} hintY={0.5}
        use={async (s) => {
          s.emote('sleep');
          await s.cat('My throne. My nest. My pineapple.', '...prrr.', 'sleep');
          await s.n('A bed shaped like a pineapple. Naturally. Where else would royalty sleep.', 'defeated');
        }}
      />

      {/* a warm pineapple lamp, moved to the back-right (clear of the mysterious door) */}
      <PineLamp position={[1.25, 0, -1.95]} s={0.95} />

      {/* the pineapple CAT TREE, beside the bed on the left (clear of the kitchen arch) */}
      <group position={[-0.85, 0, -1.4]} rotation={[0, 0.6, 0]}>
        <PineCatTower />
      </group>
      <Spot label="The Cat Condo" task="box_sit" walk={[-1.3, -0.8]} position={[-0.85, 1.4, -1.4]} hintY={0.8} emote="sit"
        cat="Up high, in a pineapple, judging everyone. Perfect." meow="Mrp." nar="You climbed into the pineapple condo. Of course there is a pineapple condo." mood="defeated" />
      <Spot label="Bat the Dangly Pom" task="lamp_bat" walk={[-1.2, -0.7]} position={[-0.6, 1.3, -1.15]} hintY={0.3}
        cat="Dangly. DANGLY. I have no choice." meow="Bap bap!" nar="Bat, bat, bat. You have made an enemy of a small fluffy ball." mood="calm" />

      {/* ===================== LEFT WALL (sunny lounge nook) ===================== */}
      {/* a warm sunbeam on the floor to nap in */}
      <group position={[-1.9, 0, 0.9]}>
        <Sunbeam w={1.3} d={1.1} />
      </group>
      <Spot label="Sunbeam Nap" task="sunbeam_nap" walk={[-1.55, 0.9]} position={[-1.9, 0.05, 0.9]} hintY={0.3} emote="sleep"
        cat="Solar charging. Do not disturb." meow="...zzz" nar="A perfectly good cat, defeated by a warm square of light." mood="calm" />

      {/* ===================== RIGHT WALL (scratching + shelf) ===================== */}
      {/* potted pineapple, moved to the front-left */}
      <group position={[-2.15, 0, 1.35]}>
        <PinePot position={[0, 0, 0]} s={0.82} />
      </group>
      <Spot label="Potted Pineapple" task="plant_sniff" walk={[-1.6, 1.1]} position={[-2.15, 0.9, 1.35]} hintY={0.5} emote="stare"
        cat="This plant has a PINEAPPLE energy. I respect it." meow="Snf." nar="It is a pineapple. In a pot. I have stopped being surprised." mood="suspicious" />

      {/* the fruit sisal SCRATCH BALL, mid right wall */}
      <group position={[2.1, 0, 0.3]}>
        <FruitScratchBall />
      </group>
      <Spot label="Scratch the Pineapple Ball" task="sofa_scratch" walk={[1.5, 0.3]} position={[2.1, 0.4, 0.3]} hintY={0.5}
        cat="This ball must be reminded who is in charge." meow="Shrrk!" nar="Scratch, scratch, scratch. At least it is not my sofa this time. Small mercies." mood="annoyed" sfx="crash" />

      {/* front-right corner: a cosy pile of pineapple stuff (where the tent was) */}
      <PineStack position={[2.05, 0, 1.5]} s={0.72} />
      <PineCatPlush position={[1.45, 0, 1.75]} rot={-0.6} s={0.9} />
      <PineFloorCushion position={[2.15, 0.1, 0.8]} rot={0.5} c={P.mint} />
      <TropicalSip position={[1.7, 0.1, 1.2]} c="#ff9f5a" />

      {/* a pineapple shelf (right wall) with a row of pineapples + a tissue box */}
      <group position={[2.72, 1.72, 0.9]} rotation={[0, -Math.PI / 2, 0]}>
        <WallShelf />
        <group position={[-0.3, 0.08, 0]} scale={0.34}><Pineapple s={0.5} /></group>
        <group position={[0.0, 0.1, 0]} scale={0.3}><Pineapple s={0.5} /></group>
        <PineTissueBox position={[0.38, 0.05, 0]} />
      </group>
      <Spot label="Pineapple Shelf" task="shelf_knock" walk={[2.1, 1.0]} position={[2.55, 1.85, 0.6]} hintY={0.5}
        use={async (s) => {
          await s.cat('Gravity check. Just doing science.', 'Mrrp.', 'paw');
          for (let i = 0; i < 3; i++) { s.sfx('crash'); s.shake(0.6); await s.wait(350); }
          await s.n('THREE pineapples. You knocked THREE pineapples off the shelf. On PURPOSE.', 'angry');
          s.task('shelf_knock');
        }}
      />
      <Spot label="Pineapple Tissue Box" task="tissue_pull" walk={[2.1, 1.3]} position={[2.5, 1.78, 0.9]} hintY={0.4}
        use={async (s) => {
          await s.cat('Every. Single. One.', 'Fwp fwp fwp!', 'excited');
          const ok = await s.minigame('tissues', 6, 10);
          if (ok) { await s.n('There are tissues EVERYWHERE. A blizzard. In the living room.', 'angry'); s.give('tissue'); s.task('tissue_pull'); }
          else { await s.n('You got bored halfway. The box lives to fight another day.', 'calm'); }
        }}
      />

      {/* ===================== CENTRE (rug, table, TV on the ceiling) ===================== */}
      {/* soft pineapple rug */}
      <group position={[0.1, 0, 0.5]}>
        <Rug r={1.3} />
      </group>
      <Spot label="Flop on the Rug" task="rug_roll" walk={[0.1, 0.5]} position={[0.1, 0.1, 0.5]} hintY={0.3} emote="zoomies"
        cat="Rolling. This is my rug now. By rolling law." meow="Brrp!" nar="You are rolling on the rug again. The rug has given up." mood="calm" />

      {/* a pineapple cushion to knead, hidden pineapple beside it */}
      <PineFloorCushion position={[1.0, 0.1, -0.3]} rot={0.3} c={P.pink} />
      <Spot label="Pineapple Cushion" task="cushion_knead" walk={[0.9, -0.3]} position={[1.0, 0.2, -0.3]} hintY={0.3} emote="happy"
        cat="Making biscuits. Important biscuits." meow="Prrr." nar="Knead, knead, knead. There will be no actual biscuits. There never are." mood="calm" />

      {/* the TV, mounted on the RIGHT wall, facing into the room */}
      <Part geo="rbox" args={[0.12, 0.14, 0.5, 0.04]} color={P.greyDark} position={[2.78, 1.75, 0]} outline={false} />
      <group position={[2.62, 1.75, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <CeilingTv />
      </group>
      <Spot label="Pineapple Channel" task="tv_watch" walk={[1.95, 0.0]} position={[2.45, 1.75, 0]} hintY={0.3} emote="stare"
        cat="A whole channel. Just pineapples. Perfection." meow="Mrrr." nar="It is a 24-hour channel of a pineapple on a beach, mounted on the wall. You are enthralled." mood="suspicious" />

      {/* a pineapple display table, set at a slight angle */}
      <group position={[-0.5, 0, 1.75]} rotation={[0, 0.38, 0]}>
        <PineappleTable>
          <group position={[-0.12, 0.62, 0]}><Pineapple s={0.5} face bob /></group>
          <CrystalPineapple position={[0.28, 0.56, 0.05]} s={0.7} />
          <TropicalSip position={[0.05, 0.56, 0.28]} c="#ffd84a" />
        </PineappleTable>
      </group>
      <Hot label="Pineapple on the Table" walk={[-0.6, 1.2]} position={[-0.6, 1.0, 1.75]} hintY={0.5}
        use={async (s) => {
          s.emote('sparkle');
          s.sfx('sparkle');
          await s.cat('My finest pineapple. On its own pedestal. Do not touch.', 'Mrrr!', 'sparkle');
          await s.n('You gave a single pineapple its own display table. In the living room. …I need a moment.', 'defeated');
          await s.n('Wait — it has a tiny crown. You gave it a CROWN.', 'shocked');
        }}
      />
      <Spot label="Crystal Pineapple" task="vase_push" walk={[-0.2, 1.2]} position={[-0.22, 1.0, 1.8]} hintY={0.4}
        cat="It is too close to the middle. Let me fix that." meow="...paw." nar="Do not. Do not push the— *CRASH* —the crystal pineapple. Every single time." mood="furious" sfx="crash" />

      {/* the pineapple toys, ALL LINED UP in a single row against the left wall (below the bed) */}
      <group position={[-2.5, 0.18, -0.9]}>
        <Pineapple s={0.42} bob face />
      </group>
      <Spot label="Pineapple Toy" task="toy_play" walk={[-1.95, -0.9]} position={[-2.5, 0.3, -0.9]} hintY={0.5} emote="happy"
        cat="My best friend. My squeaky soulmate." meow="Squeak!" nar="You have bitten that toy 400 times. It has stopped squeaking back." mood="calm" item="toy" />
      {/* a mini pineapple toy continuing the line */}
      <group position={[-2.52, 0.16, -0.45]}><Pineapple s={0.34} bob face /></group>
      <Spot label="Chase the Toy!" task="toy_chase" walk={[-1.95, 0.0]} position={[-2.5, 0.3, 0.0]} hintY={0.8}
        use={async (s) => {
          await s.cat('It has WHEELS. The hunt is ON.', 'Mrrow!', 'zoomies');
          const ok = await s.minigame('toyChase', 3, 12);
          if (ok) { await s.n('Three glorious captures. The toy never stood a chance.', 'calm'); s.task('toy_chase'); }
          else { await s.n('It got away. A toy. On wheels. Outran you.', 'defeated'); }
        }}
      />
      {/* a cat-pineapple plushie at the end of the line */}
      <PineCatPlush position={[-2.5, 0, 0.45]} rot={1.3} s={0.85} />

      {/* a pineapple remote on the floor in front of the TV */}
      <Spot label="Pineapple Remote" task="remote_sit" walk={[1.5, 0.4]} position={[1.85, 0.06, 0.4]} hintY={0.2} emote="sit"
        cat="I shall sit here. Click. Click. Click." meow="Mp." nar="You have changed the channel 40 times by sitting. It is still the pineapple." mood="annoyed">
        <PineRemote />
      </Spot>

      {/* ===================== PINEAPPLE STUFF (tidy decor) ===================== */}
      {/* cozy pendant + fairy lights + bunting across the back wall */}
      <PinePendant x={-0.95} z={0.7} drop={0.9} />
      <StringLights y={2.7} z={-2.3} n={11} xw={5.0} />
      <PineBunting y={3.05} z={-2.34} n={9} xw={5.1} />
      {/* fairy lights down the right wall too */}
      <group rotation={[0, -Math.PI / 2, 0]}><StringLights y={2.6} z={-2.72} n={7} xw={3.4} /></group>

      {/* --- pineapple "wallpaper" posters & framed art on every wall --- */}
      {/* right wall: a framed pineapple print above the pot */}
      <group position={[2.72, 1.4, -1.8]} rotation={[0, -Math.PI / 2, 0]}><PineArt position={[0, 0, 0]} bg={P.sky} /></group>
      {/* left wall posters */}
      <group position={[-2.72, 1.95, -0.9]} rotation={[0, Math.PI / 2, 0]}><PineArt position={[0, 0, 0]} bg={P.mint} /></group>
      <group position={[-2.72, 1.3, 1.0]} rotation={[0, Math.PI / 2, 0]} scale={0.8}><PineArt position={[0, 0, 0]} bg={P.coral} /></group>
      {/* right wall posters */}
      <group position={[2.72, 2.0, -1.4]} rotation={[0, -Math.PI / 2, 0]}><PineArt position={[0, 0, 0]} bg={P.lavender} /></group>
      <group position={[2.72, 2.0, 1.6]} rotation={[0, -Math.PI / 2, 0]} scale={0.9}><PineArt position={[0, 0, 0]} bg={P.yellow} /></group>
      {/* a vertical pineapple wall banner on the left wall, front */}
      <Part geo="rbox" args={[0.5, 1.5, 0.05, 0.06]} color={P.pine} map={pineappleTexture()} position={[-2.73, 1.3, 1.75]} rotation={[0, Math.PI / 2, 0]} outline={false} />
      <group position={[-2.68, 2.1, 1.75]} rotation={[0, Math.PI / 2, 0]} scale={0.7}><Crown s={1.0} color="#3faa46" dark="#2c8039" /></group>

      {/* mini pineapple garlands on the left wall */}
      <PineGarland y={2.9} z={0.0} n={6} xw={4.2} rot={Math.PI / 2} />

      {/* --- small pineapple stuff, spread across the right & centre to balance --- */}
      {/* a bowl of pineapples back-right by the pot, a stack on the right wall */}
      <PineBowl position={[1.45, 0, -1.75]} />
      <PineStack position={[2.4, 0, -0.5]} s={0.5} />
      {/* soft cat-pineapple plushies dotted about */}
      <PineCatPlush position={[-0.7, 0, 0.3]} rot={0.5} s={0.8} />
      <PineCatPlush position={[-0.55, 0, 1.15]} rot={-0.3} s={0.78} />
      {/* tropical sips about the room */}
      <TropicalSip position={[2.05, 1.78, 0.6]} c="#ff9f5a" />
      <TropicalSip position={[0.85, 0.1, 1.35]} c="#ffe06a" />
      {/* a pineapple floor cushion for extra seating, centre-right */}
      <PineFloorCushion position={[0.7, 0.1, -0.95]} rot={-0.4} c={P.lilac} />

      {/* a pineapple doormat at the front door */}
      <Part geo="rbox" args={[0.8, 0.03, 0.5, 0.06]} color={P.pine} map={pineappleTexture()} position={[-2.5, 0.02, 0.6]} rotation={[0, Math.PI / 2, 0]} outline={false} />

      {/* ===================== EVEN MORE PINEAPPLE STUFF ===================== */}
      {/* hanging pineapple ornaments, tucked near the ceiling on thin short cords (clear of the door) */}
      {([[1.1, 0.9, 2.95], [-1.35, 1.4, 2.9], [1.7, -0.7, 3.0]] as [number, number, number][]).map(([hx, hz, hy], i) => (
        <group key={`hang${i}`} position={[hx, 0, hz]}>
          <Part geo="cyl" args={[0.006, 0.006, 3.5 - hy, 5]} color="#6b533a" position={[0, (hy + 3.5) / 2, 0]} outline={false} />
          <group position={[0, hy, 0]}><Pineapple s={0.28} face /></group>
        </group>
      ))}
      {/* a floor pineapple in the sparse front-right */}
      <group position={[1.0, 0.18, 1.6]}><Pineapple s={0.4} bob face /></group>
      {/* another little stack and a bowl to round it out */}
      <PineStack position={[0.35, 0, 1.75]} s={0.46} />
      <PineBowl position={[2.05, 0, 1.15]} />
      {/* more cat-pineapple plushies */}
      <PineCatPlush position={[1.5, 0, -1.2]} rot={0.8} s={0.72} />
      <PineCatPlush position={[0.35, 0, -0.5]} rot={-0.6} s={0.7} />
      {/* more tropical sips dotted around */}
      <TropicalSip position={[1.9, 0.1, -1.15]} c="#ff7f9a" />
      <TropicalSip position={[-0.35, 0.1, 1.5]} c="#9ad17a" />
      {/* a comfy floor cushion by the TV */}
      <PineFloorCushion position={[1.7, 0.1, 0.9]} rot={0.3} c={P.mint} />
      {/* one more framed pineapple print on the back wall */}
      <group position={[0.55, 1.9, -2.42]}><PineArt position={[0, 0, 0]} bg={P.peach} /></group>

      {/* ===================== EVEN MORE PINEAPPLE STUFF (round 2) ===================== */}
      {/* more hanging pineapples near the ceiling on thin short cords (none over the door) */}
      {([[-1.4, -0.5, 2.9], [0.95, 0.4, 2.95], [1.5, 1.6, 2.9], [-1.05, 1.95, 3.0], [2.05, 0.25, 2.9]] as [number, number, number][]).map(([hx, hz, hy], i) => (
        <group key={`hang2_${i}`} position={[hx, 0, hz]}>
          <Part geo="cyl" args={[0.006, 0.006, 3.5 - hy, 5]} color="#6b533a" position={[0, (hy + 3.5) / 2, 0]} outline={false} />
          <group position={[0, hy, 0]}><Pineapple s={0.24} face /></group>
        </group>
      ))}
      {/* little pineapples lined along the windowsill */}
      <group position={[-2.15, 1.32, -2.34]}><Pineapple s={0.24} bob face /></group>
      <group position={[-1.55, 1.32, -2.34]}><Pineapple s={0.24} bob face /></group>
      {/* a tall stack of pineapples in the back-right corner */}
      <PineStack position={[2.35, 0, -1.85]} s={0.6} />
      {/* a garland running down the right wall */}
      <group rotation={[0, -Math.PI / 2, 0]}><PineGarland y={2.85} z={-2.72} n={6} xw={4.0} /></group>
      {/* one floor pineapple to the front-right */}
      <group position={[1.55, 0.18, 1.85]}><Pineapple s={0.38} bob face /></group>
      {/* more plushies + a sip + a bowl to keep it cosy */}
      <PineCatPlush position={[1.15, 0, 0.55]} rot={-0.9} s={0.66} />
      <TropicalSip position={[-1.05, 0.1, -0.5]} c="#ffc24a" />
      <PineBowl position={[-0.9, 0, 1.55]} />
      {/* two more framed prints to fill the walls */}
      <group position={[-2.72, 1.3, -1.7]} rotation={[0, Math.PI / 2, 0]} scale={0.8}><PineArt position={[0, 0, 0]} bg={P.yellow} /></group>
      <group position={[-1.1, 1.95, -2.42]} scale={0.8}><PineArt position={[0, 0, 0]} bg={P.lilac} /></group>
    </RoomShell>
  );
}

/* ================================================================== KITCHEN */

function Fridge() {
  return (
    <group>
      <Part geo="rbox" args={[1.1, 2.2, 0.9, 0.08]} color="#eef3f7" position={[0, 1.1, 0]} />
      <Part geo="box" args={[1.0, 0.02, 0.02]} color={P.greyDark} position={[0.4, 1.5, 0.46]} rotation={[0, 0, Math.PI / 2]} outline={false} />
      <Part geo="box" args={[0.06, 0.5, 0.05]} color={P.greyDark} position={[0.38, 1.7, 0.47]} outline={false} />
      <Part geo="box" args={[0.06, 0.4, 0.05]} color={P.greyDark} position={[0.38, 0.9, 0.47]} outline={false} />
    </group>
  );
}

function Counter({ w = 3.2 }: { w?: number }) {
  return (
    <group>
      <Part geo="rbox" args={[w, 0.9, 0.8, 0.04]} color="#f3e2c4" position={[0, 0.45, 0]} />
      <Part geo="box" args={[w, 0.1, 0.84]} color={P.woodLight} position={[0, 0.9, 0]} />
      {/* cupboard doors */}
      {Array.from({ length: Math.round(w / 0.8) }).map((_, i) => {
        const x = -w / 2 + 0.4 + i * 0.8;
        return <Part key={i} geo="box" args={[0.72, 0.6, 0.02]} color="#e7cfa0" position={[x, 0.45, 0.42]} />;
      })}
    </group>
  );
}

export function Kitchen() {
  return (
    <RoomShell wall="#d7f0e6" stripe="#bfe6d6" floor="tile" floorA="#eaf6f2" floorB="#cdeee4">
      {/* exit back to living (left wall) */}
      <group position={[-5.2, 0, 0.4]}>
        <GoSpot label="← Living Room" to="living" from="kitchen" walk={[-4.2, 0.4]} rotation={[0, Math.PI / 2, 0]}>
          <Arch label="LIVING" side="left" />
        </GoSpot>
      </group>

      {/* owner cooking */}
      <group position={[2.4, 0, -2.0]} rotation={[0, -0.3, 0]}>
        <Person shirt={P.mint} pants="#6c7bd9" apron mood="idle" />
      </group>
      <Spot label="Good Morning!" task="owner_morning" walk={[2.0, -1.2]} face={[2.4, -2.0]} position={[2.4, 1.0, -1.4]} hintY={0.6} emote="happy"
        cat="Good morning, Human! Snacks?" meow="Mrrp!" nar="Your human says good morning. You hear 'potential snack dispenser'." mood="calm" />
      <Spot label="Beg for a Snack" task="owner_snack" walk={[2.2, -1.1]} face={[2.4, -2.0]} position={[2.6, 0.8, -1.3]} hintY={0.5} emote="stare"
        cat="*enormous eyes* *bigger eyes*" meow="Mrow?" nar="The eyes. The giant, pleading eyes. The human is... reaching for the treats. Incredible." mood="calm" />
      <Spot label="Rub Their Legs" task="owner_rub" walk={[2.1, -1.0]} face={[2.4, -2.0]} position={[2.4, 0.4, -1.1]} hintY={0.4} emote="happy"
        cat="You are mine now. Marked." meow="Prrr." nar="You are rubbing against their legs purely out of love. And to leave fur. Mostly the fur." mood="calm" />

      {/* fridge (far right) */}
      <group position={[4.3, 0, -2.5]}>
        <Fridge />
      </group>
      <Spot label="Open the Fridge" task="fridge_open" walk={[3.8, -1.4]} position={[4.3, 1.2, -2.0]} hintY={1.0} emote="surprised" sfx="door"
        cat="So cold. So full. So... locked away from me." meow="Mrow!" nar="You opened the fridge by headbutting it. The ham is safe. For now." mood="suspicious" />
      <Mini label="On top of the fridge?" task="mini_fridge" position={[4.3, 2.35, -2.5]} walk={[3.8, -1.4]} />

      {/* left counter run (back wall) with sink, oven, cupboards */}
      <group position={[-2.2, 0, -2.6]}>
        <Counter w={3.4} />
        {/* sink */}
        <group position={[-1.0, 0.92, 0]}>
          <Part geo="rbox" args={[0.7, 0.14, 0.5, 0.04]} color="#cfd8e0" position={[0, 0, 0]} />
          <Part geo="box" args={[0.5, 0.08, 0.34]} color="#aeb8c2" position={[0, 0.02, 0]} outline={false} />
          <Part geo="cyl" args={[0.025, 0.025, 0.24, 6]} color="#b8c0c8" position={[0, 0.14, -0.18]} />
          <Part geo="box" args={[0.025, 0.02, 0.14]} color="#b8c0c8" position={[0, 0.25, -0.11]} outline={false} />
        </group>
        {/* oven */}
        <group position={[1.2, 0.45, 0]}>
          <Part geo="rbox" args={[0.8, 0.86, 0.04, 0.03]} color="#c9cdd4" position={[0, 0, 0.42]} />
          <Part geo="box" args={[0.6, 0.4, 0.02]} color="#3a3642" position={[0, 0.05, 0.45]} outline={false} />
          <Part geo="box" args={[0.6, 0.06, 0.04]} color={P.greyDark} position={[0, 0.3, 0.46]} outline={false} />
        </group>
      </group>
      <Spot label="Kitchen Tap" task="sink_tap" walk={[-3.2, -1.3]} position={[-3.2, 1.2, -2.2]} hintY={0.5} emote="surprised" sfx="swoosh"
        cat="WATER. From the SKY TUBE. Magic." meow="Mrrp?!" nar="You turned on the tap. You are now afraid of the tap. Classic." mood="calm" />
      <Spot label="Peek in the Oven" task="oven_peek" walk={[-1.0, -1.3]} position={[-1.0, 0.5, -2.1]} hintY={0.5} emote="stare"
        cat="Something is baking. Is it... for me?" meow="Snf snf." nar="It is a pineapple upside-down cake. Obviously. It is always pineapple in this house." mood="suspicious" />
      <Spot label="Cupboard" task="cupboard" walk={[-2.0, -1.3]} position={[-2.0, 0.45, -2.2]} hintY={0.4} emote="paw" sfx="door"
        cat="Little doors! For little paws!" meow="Mrp!" nar="You opened a cupboard to find... pots. You are deeply disappointed by the pots." mood="calm" />

      {/* kitchen table with fruit bowl, cookie jar, juice carton */}
      <group position={[-0.4, 0, 0.6]}>
        <Part geo="rbox" args={[2.0, 0.1, 1.1, 0.04]} color={P.wood} position={[0, 0.78, 0]} />
        {[[-0.85, 0.45], [0.85, 0.45], [-0.85, -0.45], [0.85, -0.45]].map(([x, z], i) => (
          <Part key={i} geo="cyl" args={[0.06, 0.06, 0.78, 6]} color={P.woodDark} position={[x, 0.39, z]} />
        ))}
        {/* fruit bowl */}
        <group position={[-0.5, 0.86, 0]}>
          <Part geo="sphere" args={[0.26, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} color={P.mint} scale={[1, 0.6, 1]} rotation={[Math.PI, 0, 0]} position={[0, 0.1, 0]} />
          <Part geo="sphere" args={[0.09, 7, 5]} color={P.red} position={[-0.08, 0.12, 0.04]} />
          <Part geo="sphere" args={[0.09, 7, 5]} color={P.green} position={[0.09, 0.12, -0.02]} />
          <group position={[0.02, 0.16, 0]} scale={0.5}><Pineapple s={0.5} /></group>
        </group>
        {/* cookie jar */}
        <group position={[0.7, 0.86, 0.1]}>
          <Part geo="cyl" args={[0.16, 0.18, 0.3, 12]} color={P.cream} position={[0, 0.15, 0]} />
          <Part geo="sphere" args={[0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} color={P.coral} position={[0, 0.3, 0]} />
        </group>
        {/* juice carton */}
        <group position={[0.2, 0.86, -0.3]}>
          <Part geo="box" args={[0.18, 0.34, 0.18]} color="#ffd24a" position={[0, 0.17, 0]} map={pineappleTexture()} />
          <Part geo="box" args={[0.18, 0.1, 0.18]} color={P.pineDark} position={[0, 0.38, 0]} rotation={[0, 0, 0]} outline={false} />
        </group>
      </group>
      <Spot label="Fruit Bowl" task="fruitbowl" walk={[-0.9, 1.2]} position={[-0.9, 0.95, 0.6]} hintY={0.5} emote="sparkle"
        cat="A PINEAPPLE. In the BOWL. I knew it. I KNEW IT." meow="MRRROW!" nar="Yes. There is a pineapple in the fruit bowl. Try to contain yourself. Please." mood="suspicious" />
      <Spot label="Cookie Jar" task="cookiejar" walk={[0.5, 1.2]} position={[0.7, 1.0, 0.7]} hintY={0.5}
        cat="Edge of the table. Edge of glory." meow="...nudge." nar="You nudged the cookie jar off the table. It did not survive. The cookies did not either." mood="angry" sfx="crash" />
      <Spot label="Juice Carton" task="juice_carton" walk={[-0.1, 1.2]} position={[0.2, 1.0, 0.3]} hintY={0.4} emote="stare"
        cat="'100% Pineapple.' A carton of pure truth." meow="Mrr." nar="You are reading a juice carton. You cannot read. And yet, somehow, pineapple." mood="calm" />
      <Spot label="Hide Under the Table" task="table_hide" walk={[-0.4, 1.0]} position={[-0.4, 0.3, 0.6]} hintY={0.2} emote="smug"
        cat="The secret base. No one will ever find me." meow="...shh." nar="Everyone can see you. Your tail is sticking out. It is always the tail." mood="calm" />

      {/* bowls on floor */}
      <group position={[3.4, 0, 1.4]}>
        <Part geo="cyl" args={[0.2, 0.22, 0.1, 12]} color={P.blue} position={[-0.3, 0.05, 0]} />
        {/* the "water" is, of course, pineapple juice */}
        <Part geo="cyl" args={[0.16, 0.18, 0.04, 12]} color="#ffcf3f" position={[-0.3, 0.09, 0]} outline={false} />
        <Part geo="cyl" args={[0.2, 0.22, 0.1, 12]} color={P.pine} position={[0.3, 0.05, 0]} />
      </group>
      <Spot label="Water Bowl" task="bowl_drink" walk={[3.1, 1.2]} position={[3.1, 0.12, 1.4]} hintY={0.3} emote="sit"
        use={async (s) => {
          await s.cat('*lap lap lap* Best water ever. Tastes like pure victory.', 'lap lap', 'happy');
          await s.n('Wait. Is that pineapple juice?', 'suspicious');
          await s.n('WHY IS THERE PINEAPPLE IN THE WATER BOWL?', 'furious', true);
          s.task('bowl_drink');
        }} />
      <Spot label="Food Bowl" task="bowl_food" walk={[3.7, 1.2]} position={[3.7, 0.12, 1.4]} hintY={0.3} emote="stare"
        cat="Empty. EMPTY. This is a crisis." meow="MROW!" nar="There is food in it. I can see the food in it. You are staring at food and screaming." mood="annoyed" />

      {/* fridge magnets (on fridge, reachable) */}
      <Spot label="Fridge Magnets" task="magnets" walk={[3.8, -1.4]} position={[3.9, 0.9, -2.05]} hintY={0.3} emote="paw"
        cat="I shall rearrange these to spell 'SNACK'." meow="Mp mp." nar="You rearranged the magnets from 'HELLO' to 'HLEOL'. A true artist." mood="calm" />

      {/* calendar on wall */}
      <group position={[0.8, 1.9, -3.1]}>
        <Part geo="box" args={[0.6, 0.7, 0.04]} color="#fff" />
        <Part geo="box" args={[0.6, 0.18, 0.05]} color={P.coral} position={[0, 0.26, 0.01]} outline={false} />
        <group position={[0, 0.26, 0.05]} scale={0.4}><Pineapple s={0.5} /></group>
      </group>
      <Spot label="Calendar" task="calendar" walk={[0.8, -1.3]} position={[0.8, 1.9, -3.0]} hintY={0.4} emote="stare"
        cat="Today is circled. 'FESTIVAL'. Interesting." meow="Mrr?" nar="There is a big red circle on today. It says 'Pineapple Festival'. Foreshadowing, perhaps." mood="curious" />

      {/* trash + ice cube */}
      <group position={[-4.0, 0, 1.6]}>
        <Part geo="cyl" args={[0.3, 0.26, 0.6, 12]} color={P.greyDark} position={[0, 0.3, 0]} />
        <Part geo="cyl" args={[0.31, 0.31, 0.06, 12]} color={P.grey} position={[0, 0.6, 0]} />
        <Part geo="box" args={[0.2, 0.1, 0.02]} color="#d7b48a" position={[0.1, 0.66, 0]} rotation={[0.3, 0, 0.2]} outline={false} />
      </group>
      <Spot label="Trash" task="trash_dig" walk={[-3.6, 1.4]} position={[-4.0, 0.4, 1.6]} hintY={0.6} emote="excited"
        cat="Treasure! Glorious garbage treasure!" meow="Mrrp!" nar="You knocked over the bin. For treasure. The treasure is a yogurt lid. Congratulations." mood="angry" sfx="thud" />
      <group position={[1.6, 0.04, 1.8]}>
        <Part geo="box" args={[0.14, 0.14, 0.14]} color="#cfeeff" opacity={0.8} />
      </group>
      <Spot label="Ice Cube" task="icecube" walk={[1.4, 1.5]} position={[1.6, 0.1, 1.8]} hintY={0.3} emote="zoomies"
        cat="It SLIDES. The hunt is eternal." meow="Bap!" nar="You have batted an ice cube under the fridge. It is gone. You will mourn it for nine seconds." mood="calm" item="icecube" />

      {/* counter jump */}
      <Spot label="Jump on the Counter" task="counter_jump" walk={[-1.0, -1.4]} position={[-1.0, 0.95, -2.3]} hintY={0.7}
        perch={[0.9, -1.0, -2.3]} emote="jump"
        cat="Forbidden heights. Glorious." meow="Hup!" nar="You are on the counter. You KNOW you are not allowed on the counter. You are looking right at me." mood="furious" />
    </RoomShell>
  );
}

/* ================================================================== BEDROOM */

function Bed() {
  return (
    <group>
      <Part geo="rbox" args={[2.4, 0.4, 3.0, 0.08]} color={P.lavender} position={[0, 0.3, 0]} />
      <Part geo="rbox" args={[2.4, 0.9, 0.3, 0.08]} color={P.woodLight} position={[0, 0.6, -1.5]} />
      {/* duvet */}
      <Part geo="rbox" args={[2.3, 0.3, 2.3, 0.12]} color={P.mint} position={[0, 0.55, 0.25]} />
      {/* pillow */}
      <Part geo="rbox" args={[1.0, 0.22, 0.6, 0.1]} color="#fff" position={[0, 0.66, -1.1]} />
    </group>
  );
}

export function Bedroom() {
  return (
    <RoomShell wall="#e6dcff" stripe="#d6c6ff" floorA="#c9a06a" floorB="#b2884f">
      {/* exits: living (left), bathroom (right) */}
      <group position={[-5.2, 0, 0.6]}>
        <GoSpot label="← Living Room" to="living" from="bedroom" walk={[-4.2, 0.6]} rotation={[0, Math.PI / 2, 0]}>
          <Arch label="LIVING" side="left" />
        </GoSpot>
      </group>
      <group position={[5.2, 0, 0.6]}>
        <GoSpot label="Bathroom →" to="bathroom" from="bedroom" walk={[4.2, 0.6]} rotation={[0, -Math.PI / 2, 0]}>
          <Door color={P.sky} sign="BATH" side="right" />
        </GoSpot>
      </group>

      {/* bed */}
      <group position={[1.8, 0, 0.3]}>
        <Bed />
      </group>
      <Spot label="Jump on the Bed!" task="bed_jump" walk={[0.5, 0.5]} position={[1.8, 0.6, 0.6]} hintY={0.8} emote="jump"
        cat="BOING. BOING. BOING." meow="Hup hup!" nar="The bed is not a trampoline. You have decided the bed is a trampoline." mood="calm" />
      <Spot label="Steal the Pillow" task="pillow_steal" walk={[0.6, 0.0]} position={[1.8, 0.7, -0.8]} hintY={0.5} emote="smug"
        cat="This is my pillow now. It always was." meow="Mrp." nar="You have dragged the pillow to the floor. It is now, legally, your pillow." mood="calm" />
      <Spot label="Look Under the Bed" task="under_bed" walk={[0.4, 1.3]} position={[1.8, 0.1, 1.6]} hintY={0.3} emote="surprised"
        cat="A sock. A toy. A single cheerio. My hoard." meow="Mrr?" nar="Under the bed: three hair ties, a dust bunny the size of a hamster, and regret." mood="calm" item="feather" />
      <Spot label="Catch the Laser!" task="laser" walk={[-0.5, 1.4]} position={[-0.5, 0.3, 1.4]} hintY={0.5}
        use={async (s) => {
          await s.cat('The red dot! My nemesis! My everything!', 'Mrrow!', 'zoomies');
          const ok = await s.minigame('laser', 5, 12);
          if (ok) { await s.n('You caught the red dot. You have never caught the red dot. History is made.', 'shocked'); s.task('laser'); }
          else { await s.n('The red dot wins. The red dot ALWAYS wins. Who even holds the laser?', 'defeated'); }
        }}
      />

      {/* wardrobe */}
      <group position={[-3.8, 0, -2.4]}>
        <Part geo="rbox" args={[1.6, 2.4, 0.8, 0.06]} color={P.woodDark} position={[0, 1.2, 0]} />
        <Part geo="box" args={[0.7, 2.0, 0.02]} color={P.wood} position={[-0.38, 1.2, 0.42]} />
        <Part geo="box" args={[0.7, 2.0, 0.02]} color={P.wood} position={[0.38, 1.2, 0.42]} />
        <Part geo="sphere" args={[0.05, 8, 6]} color={P.pine} position={[-0.05, 1.2, 0.45]} />
        <Part geo="sphere" args={[0.05, 8, 6]} color={P.pine} position={[0.05, 1.2, 0.45]} />
      </group>
      <Spot label="Open the Wardrobe" task="wardrobe" walk={[-3.4, -1.3]} position={[-3.8, 1.2, -1.9]} hintY={1.0} emote="surprised" sfx="door"
        cat="So many clothes. None of them hats." meow="Mrp." nar="You opened the wardrobe and climbed inside. You now live in the wardrobe. Goodbye." mood="calm" />

      {/* dresser + mirror */}
      <group position={[3.4, 0, -2.5]}>
        <Part geo="rbox" args={[1.4, 1.1, 0.6, 0.05]} color={P.wood} position={[0, 0.55, 0]} />
        {[0.3, 0.7].map((y, i) => (
          <Part key={i} geo="box" args={[1.2, 0.3, 0.02]} color={P.woodLight} position={[0, y, 0.31]} />
        ))}
        {/* mirror */}
        <Part geo="rbox" args={[0.9, 1.0, 0.06, 0.04]} color={P.woodLight} position={[0, 1.7, 0]} />
        <mesh position={[0, 1.7, 0.05]}><planeGeometry args={[0.72, 0.84]} /><meshBasicMaterial color="#d8e8f0" /></mesh>
        {/* a dresser drawer cracked open with a sock */}
        <Part geo="box" args={[1.2, 0.26, 0.3]} color={P.woodLight} position={[0, 0.3, 0.28]} rotation={[0.1, 0, 0]} />
        <Part geo="box" args={[0.2, 0.1, 0.1]} color={P.pink} position={[0.2, 0.4, 0.42]} outline={false} />
      </group>
      <Spot label="Admire Yourself" task="mirror_admire" walk={[3.0, -1.3]} position={[3.4, 1.7, -2.0]} hintY={0.5} emote="proud"
        cat="Who is THAT magnificent cat? Oh. It's me." meow="Mrr." nar="You are flexing at your own reflection. The reflection is flexing back. Humble." mood="calm" />
      <Spot label="Steal a Sock" task="sockdrawer" walk={[3.6, -1.3]} position={[3.6, 0.42, -2.1]} hintY={0.4} emote="smug"
        cat="One sock. The left one. Chaos." meow="Mp!" nar="You have stolen a single sock. Somewhere, a human will spend ten minutes searching. Masterful." mood="calm" item="sock" />

      {/* nightstand with lamp, alarm, nightlight */}
      <group position={[-0.4, 0, -2.6]}>
        <Part geo="rbox" args={[0.7, 0.7, 0.6, 0.04]} color={P.woodDark} position={[0, 0.35, 0]} />
        {/* alarm clock */}
        <Part geo="rbox" args={[0.26, 0.2, 0.12, 0.03]} color={P.red} position={[-0.12, 0.78, 0]} />
        <Part geo="sphere" args={[0.05, 8, 6]} color="#fff" position={[-0.18, 0.92, 0]} outline={false} />
        <Part geo="sphere" args={[0.05, 8, 6]} color="#fff" position={[-0.06, 0.92, 0]} outline={false} />
        {/* nightlight */}
        <Part geo="sphere" args={[0.1, 10, 7]} color={P.pine} position={[0.18, 0.78, 0]} emissive="#ffd24a" emissiveIntensity={0.5} />
      </group>
      <Spot label="Bat the Alarm Clock" task="alarm" walk={[-0.4, -1.3]} position={[-0.52, 0.78, -2.1]} hintY={0.4} emote="paw"
        cat="It ticks. It must be silenced." meow="Bap." nar="You batted the alarm clock onto the floor at 4am. It is now 4:01am. The human is awake. Good work." mood="angry" sfx="thud" />
      <Spot label="Night Light" task="nightlight" walk={[-0.2, -1.3]} position={[-0.22, 0.78, -2.1]} hintY={0.4} emote="happy"
        cat="A tiny glowing pineapple. For ME." meow="Prr." nar="It is a pineapple-shaped night light. Of course it is. This whole house has a theme." mood="suspicious" />

      {/* toy box */}
      <group position={[-2.0, 0, 1.6]}>
        <Part geo="rbox" args={[1.0, 0.6, 0.7, 0.05]} color={P.coral} position={[0, 0.3, 0]} />
        <Part geo="sphere" args={[0.12, 8, 6]} color={P.pine} position={[-0.2, 0.62, 0.1]} />
        <Part geo="box" args={[0.14, 0.14, 0.14]} color={P.sky} position={[0.15, 0.64, -0.05]} rotation={[0.3, 0.4, 0]} />
        <Part geo="cone" args={[0.1, 0.2, 5]} color={P.mint} position={[0.25, 0.66, 0.15]} />
      </group>

      {/* pack-the-backpack mini-quest (find the stuffed pineapple + cat plush, pack before the festival) */}
      <BackpackQuest />
      <Spot label="Toy Box" task="toybox" walk={[-2.0, 0.9]} position={[-2.0, 0.6, 1.6]} hintY={0.6} emote="excited"
        cat="SO many toys! I will play with the box." meow="Mrrp!" nar="A box of twenty toys. You have, naturally, selected the cardboard divider to attack." mood="calm" />

      {/* laundry basket */}
      <group position={[-3.6, 0, 1.4]}>
        <Part geo="cyl" args={[0.4, 0.34, 0.6, 12]} color="#d9c7b0" position={[0, 0.3, 0]} />
        <Part geo="rbox" args={[0.3, 0.2, 0.3, 0.05]} color={P.blue} position={[0.1, 0.6, 0]} rotation={[0.3, 0, 0.2]} outline={false} />
      </group>
      <Spot label="Laundry Basket" task="laundry" walk={[-3.3, 1.0]} position={[-3.6, 0.5, 1.4]} hintY={0.6} emote="sleep"
        cat="Warm clothes. Clean clothes. My nest now." meow="...zzz" nar="You curled up in the clean laundry. It is now the fur laundry. It must be washed again." mood="defeated" />

      {/* slippers on floor (attack + mini pineapple in a slipper) */}
      <group position={[0.8, 0.04, 2.0]}>
        <Part geo="capsule" args={[0.1, 0.18, 2, 6]} color={P.pink} rotation={[Math.PI / 2, 0, 0.2]} position={[-0.18, 0.08, 0]} />
        <Part geo="capsule" args={[0.1, 0.18, 2, 6]} color={P.pink} rotation={[Math.PI / 2, 0, -0.1]} position={[0.18, 0.08, 0.1]} />
      </group>
      <Spot label="Attack the Slippers" task="slippers" walk={[0.8, 1.4]} position={[0.8, 0.12, 2.0]} hintY={0.3} emote="zoomies"
        cat="Prey. Fluffy, defenceless prey." meow="Rrrr!" nar="You are savaging a slipper. The slipper has not moved. The slipper will never move. You know this." mood="calm" />
      <Mini label="Inside a slipper?" task="mini_slipper" position={[1.0, 0.1, 2.1]} walk={[1.0, 1.4]} />

      {/* window */}
      <group position={[0.8, 1.6, -3.1]}>
        <Window w={1.5} h={1.3} curtains={P.lavender} birds />
      </group>
      <Spot label="Bedroom Window" task="window_bed" walk={[0.8, -1.3]} position={[0.8, 1.6, -3.0]} hintY={0.3} emote="stare"
        cat="A squirrel. We have unfinished business." meow="Ekekek!" nar="You and a squirrel are staring at each other through glass. A rivalry for the ages." mood="calm" />

      {/* poster + diary + yarn */}
      <group position={[-2.4, 2.0, -3.1]}>
        <Part geo="box" args={[0.9, 1.1, 0.02]} color="#fff" />
        <group position={[0, 0.2, 0.03]} scale={0.5}><Pineapple s={0.6} /></group>
        <mesh position={[0, -0.35, 0.03]}><planeGeometry args={[0.8, 0.25]} /><meshBasicMaterial map={signTexture('STAY JUICY', { bg: '#fff', fg: P.pineDark })} /></mesh>
      </group>
      <Spot label="Poster" task="poster" walk={[-2.4, -1.3]} position={[-2.4, 2.0, -3.0]} hintY={0.3} emote="proud"
        cat="'STAY JUICY.' Words to live by." meow="Mrr." nar="A motivational pineapple poster. 'Stay Juicy.' You take this far too seriously." mood="calm" />

      {/* yarn ball on floor */}
      <group position={[2.6, 0.04, 1.8]}>
        <Part geo="sphere" args={[0.18, 10, 8]} color={P.yellow} />
        <Part geo="torus" args={[0.19, 0.01, 4, 16]} color={P.pineDark} rotation={[0.5, 0.3, 0]} outline={false} />
      </group>
      <Spot label="Unravel the Yarn" task="yarn" walk={[2.4, 1.5]} position={[2.6, 0.18, 1.8]} hintY={0.3} emote="excited"
        cat="It must ALL come apart. Every inch." meow="Mrrp!" nar="The yarn ball is now a yarn ex-ball. The whole room is a crime scene of yellow string." mood="annoyed" item="yarn" />

      {/* diary (on the bed) */}
      <Spot label="Owner's Diary" task="diary" walk={[0.8, 0.2]} position={[1.4, 0.68, -0.2]} hintY={0.3} emote="smug"
        cat="'Dear Diary, the cat is plotting something.' ...Accurate." meow="Mrr." nar="You are reading a private diary. The latest entry is about you. It is not flattering. It is correct." mood="calm">
        <Part geo="rbox" args={[0.3, 0.05, 0.22, 0.02]} color={P.red} position={[0, 0.03, 0]} />
      </Spot>
    </RoomShell>
  );
}

/* ================================================================== BATHROOM */

export function Bathroom() {
  return (
    <RoomShell wall="#d6ecff" stripe="#bfe0ff" floor="tile" floorA="#eef7ff" floorB="#d4e9fb">
      {/* exit to bedroom (left) */}
      <group position={[-5.2, 0, 0.6]}>
        <GoSpot label="← Bedroom" to="bedroom" from="bathroom" walk={[-4.2, 0.6]} rotation={[0, Math.PI / 2, 0]}>
          <Door color={P.lavender} sign="BED" side="left" />
        </GoSpot>
      </group>

      {/* bathtub (back) */}
      <group position={[-2.6, 0, -2.3]}>
        <Part geo="rbox" args={[2.6, 0.7, 1.1, 0.2]} color="#fff" position={[0, 0.4, 0]} />
        <Part geo="rbox" args={[2.3, 0.4, 0.85, 0.18]} color="#cfeaff" position={[0, 0.55, 0]} outline={false} />
        {/* bubbles */}
        {[[-0.7, 0.2], [-0.2, -0.1], [0.3, 0.15], [0.7, -0.05], [0.0, 0.25]].map(([x, z], i) => (
          <Part key={i} geo="sphere" args={[0.12 + (i % 3) * 0.03, 8, 6]} color="#fff" position={[x, 0.7, z]} outline={false} opacity={0.9} />
        ))}
      </group>
      <Spot label="Look in the Bathtub" task="bathtub" walk={[-2.6, -1.2]} position={[-2.6, 0.7, -1.6]} hintY={0.5} emote="surprised"
        cat="Bubbles. A monster made of bubbles." meow="Mrp?!" nar="You are deeply suspicious of the bubble bath. As a cat should be. Water is the enemy." mood="calm" />
      <Mini label="In the bubbles?" task="mini_tub" position={[-2.0, 0.78, -2.2]} walk={[-2.2, -1.2]} />

      {/* toilet */}
      <group position={[2.6, 0, -2.3]}>
        <Part geo="cyl" args={[0.3, 0.26, 0.5, 14]} color="#fff" position={[0, 0.25, 0]} />
        <Part geo="torus" args={[0.26, 0.09, 8, 16]} color="#fff" position={[0, 0.5, 0.02]} rotation={[Math.PI / 2, 0, 0]} />
        <Part geo="rbox" args={[0.5, 0.5, 0.14, 0.05]} color="#fff" position={[0, 0.65, -0.3]} />
        <Part geo="rbox" args={[0.5, 0.06, 0.5, 0.05]} color="#eef3f7" position={[0, 0.56, 0.02]} rotation={[0.2, 0, 0]} />
      </group>
      <Spot label="Stare into the Toilet" task="toilet" walk={[2.6, -1.2]} position={[2.6, 0.6, -1.7]} hintY={0.5} emote="stare"
        cat="The forbidden water bowl. So mysterious." meow="Mrr..." nar="Please do not drink from the toilet. There is a bowl of fresh water four feet away. Please." mood="annoyed" />

      {/* sink + mirror cabinet + toothbrush + soap + hairdryer */}
      <group position={[0.2, 0, -2.6]}>
        <Part geo="rbox" args={[1.2, 0.2, 0.7, 0.06]} color="#fff" position={[0, 0.9, 0]} />
        <Part geo="cyl" args={[0.26, 0.24, 0.12, 14]} color="#eef3f7" position={[0, 0.9, 0]} outline={false} />
        <Part geo="box" args={[0.1, 0.8, 0.3]} color="#fff" position={[0, 0.45, 0]} />
        <Part geo="cyl" args={[0.025, 0.025, 0.2, 6]} color="#cfd8e0" position={[0, 1.02, -0.18]} />
        <Part geo="box" args={[0.025, 0.02, 0.12]} color="#cfd8e0" position={[0, 1.12, -0.11]} outline={false} />
        {/* mirror cabinet */}
        <Part geo="rbox" args={[0.9, 1.0, 0.12, 0.04]} color={P.woodLight} position={[0, 2.0, -0.3]} />
        <mesh position={[0, 2.0, -0.23]}><planeGeometry args={[0.72, 0.84]} /><meshBasicMaterial color="#cfe6f2" /></mesh>
        {/* toothbrush in a cup */}
        <Part geo="cyl" args={[0.05, 0.05, 0.14, 8]} color={P.mint} position={[0.35, 1.0, 0.1]} />
        <Part geo="cyl" args={[0.012, 0.012, 0.22, 5]} color={P.pink} position={[0.35, 1.14, 0.1]} outline={false} />
        {/* soap */}
        <Part geo="rbox" args={[0.16, 0.08, 0.1, 0.03]} color="#ffd1e8" position={[-0.35, 0.98, 0.1]} />
        {/* hairdryer on a hook */}
        <group position={[0.5, 1.5, -0.28]} rotation={[0, 0, -0.5]}>
          <Part geo="cyl" args={[0.09, 0.09, 0.26, 10]} color={P.coral} rotation={[Math.PI / 2, 0, 0]} />
          <Part geo="cyl" args={[0.05, 0.06, 0.2, 8]} color={P.coral} position={[0, -0.14, 0]} />
        </group>
      </group>
      <Spot label="Toothbrush" task="toothbrush" walk={[0.5, -1.3]} position={[0.55, 1.05, -2.3]} hintY={0.3} emote="stare"
        cat="Minty. Bristly. Unknowable." meow="Snf." nar="You knocked the toothbrush into the sink. The human will use it anyway. They do not know. We will not tell them." mood="calm" />
      <Spot label="Open the Cabinet" task="cabinet" walk={[0.2, -1.3]} position={[0.2, 2.0, -2.35]} hintY={0.4} emote="paw" sfx="door"
        cat="Secret shelves! For my secret hoard!" meow="Mp!" nar="The medicine cabinet contains plasters and a very old vitamin. You are thrilled by neither." mood="calm" />
      <Spot label="Sniff the Soap" task="soap" walk={[-0.2, -1.3]} position={[-0.15, 1.0, -2.3]} hintY={0.3} emote="stare"
        cat="It smells like FLOWERS. Deeply offensive." meow="Pfft." nar="You have sniffed the fancy soap and recoiled in horror. It is lavender. You will live." mood="calm" />
      <Spot label="The Hair Dryer" task="hairdryer" walk={[0.5, -1.3]} position={[0.52, 1.5, -2.35]} hintY={0.4} emote="surprised"
        cat="The Loud Enemy sleeps. Do not wake it." meow="...!" nar="You are staring down the hair dryer. The ancient foe. It is unplugged. You know no peace regardless." mood="calm" />
      <Spot label="Make Faces in the Mirror" task="mirror_bath" walk={[0.2, -1.3]} position={[0.2, 1.7, -2.4]} hintY={0.3} emote="happy"
        cat="This is my 'majestic' face. And my 'snack' face." meow="Mrr!" nar="You are making faces at yourself in the mirror. The mirror cat is winning." mood="calm" />

      {/* scale on floor */}
      <group position={[-3.6, 0.04, 1.2]}>
        <Part geo="rbox" args={[0.5, 0.08, 0.5, 0.04]} color={P.grey} position={[0, 0.04, 0]} />
        <Part geo="circle" args={[0.12, 16]} color="#fff" position={[0, 0.09, 0.1]} rotation={[-Math.PI / 2, 0, 0]} outline={false} />
      </group>
      <Spot label="Step on the Scale" task="scale" walk={[-3.3, 1.1]} position={[-3.6, 0.1, 1.2]} hintY={0.3} emote="sit"
        cat="A respectable weight. Mostly floof." meow="Mp." nar="The scale reads a number. We will not discuss the number. It is, I am told, 'mostly fur'." mood="calm" />

      {/* toilet paper on a holder (unroll minigame-lite) */}
      <group position={[4.3, 0, -1.4]}>
        <Part geo="cyl" args={[0.12, 0.12, 0.3, 12]} color="#fff" rotation={[0, 0, Math.PI / 2]} position={[0, 1.0, 0]} />
        <Part geo="box" args={[0.4, 0.04, 0.04]} color={P.greyDark} position={[0, 1.0, 0]} outline={false} />
        {/* draped sheet */}
        <Part geo="box" args={[0.24, 0.9, 0.01]} color="#fff" position={[0.12, 0.55, 0]} outline={false} />
      </group>
      <Spot label="Unroll the Toilet Paper" task="tp_roll" walk={[3.9, -0.8]} position={[4.3, 0.9, -1.2]} hintY={0.6} emote="zoomies"
        cat="Spin it. SPIN THE PAPER WHEEL." meow="Fwfwfw!" nar="The entire roll. Across the entire floor. A toilet paper carpet. You absolute menace." mood="furious" />

      {/* shower curtain */}
      <group position={[-2.6, 0, -1.7]}>
        <Part geo="box" args={[2.6, 0.04, 0.04]} color="#cfd8e0" position={[0, 2.2, 0]} outline={false} />
        <Part geo="box" args={[2.4, 1.8, 0.03]} color={P.mint} position={[0, 1.3, 0.04]} opacity={0.85} />
        <group position={[0, 1.4, 0.06]} scale={0.5}><Pineapple s={0.5} /></group>
      </group>
      <Spot label="Climb the Shower Curtain" task="curtain" walk={[-2.6, -1.0]} position={[-2.6, 1.3, -1.6]} hintY={0.8} emote="jump"
        cat="To the TOP. Like a tiny mountaineer." meow="Hup!" nar="You climbed the shower curtain. You are now stuck at the top of the shower curtain. We both saw this coming." mood="annoyed" sfx="crash" />

      {/* rubber duck + dripping tap + litter box */}
      <group position={[3.4, 0.04, 1.6]}>
        <Part geo="sphere" args={[0.14, 10, 7]} color={P.yellow} position={[0, 0.12, 0]} />
        <Part geo="sphere" args={[0.09, 8, 6]} color={P.yellow} position={[0, 0.26, 0.08]} />
        <Part geo="cone" args={[0.04, 0.1, 5]} color={P.orange} position={[0, 0.27, 0.2]} rotation={[Math.PI / 2, 0, 0]} outline={false} />
      </group>
      <Spot label="Rubber Duck" task="duck" walk={[3.1, 1.3]} position={[3.4, 0.2, 1.6]} hintY={0.3} emote="paw" sfx="squeak"
        cat="SQUEAK. It spoke to me. It is alive." meow="Mrp!" nar="You squeaked the rubber duck. You are now convinced the duck is sentient. It is not. Probably." mood="calm" />
      <Spot label="Dripping Tap" task="drip" walk={[0.5, -1.3]} position={[0.2, 0.9, -2.2]} hintY={0.3} emote="stare"
        cat="Drip. Drip. I could watch this forever." meow="...mrr..." nar="You have been watching a dripping tap for twenty minutes. This is your TED talk." mood="calm" />
      <group position={[4.0, 0, 1.4]}>
        <Part geo="rbox" args={[0.8, 0.3, 0.6, 0.06]} color={P.lavender} position={[0, 0.15, 0]} />
        <Part geo="box" args={[0.7, 0.1, 0.5]} color="#e8dcc4" position={[0, 0.2, 0]} outline={false} />
      </group>
      <Spot label="Your Litter Box" task="litter" walk={[3.7, 1.2]} position={[4.0, 0.2, 1.4]} hintY={0.3} emote="smug"
        cat="My private office. Do NOT look." meow="...shh." nar="This is your private office. I will respect your privacy. Everyone in a four-mile radius will respect it too." mood="calm" />

      {/* towel on a rack */}
      <group position={[2.4, 0, 1.0]} rotation={[0, -0.3, 0]}>
        <Part geo="box" args={[0.6, 0.04, 0.04]} color={P.greyDark} position={[0, 1.2, 0]} outline={false} />
        <Part geo="box" args={[0.5, 0.7, 0.03]} color={P.coral} position={[0, 0.85, 0.02]} />
      </group>
      <Spot label="The Towel" task="towel" walk={[2.2, 0.6]} position={[2.4, 0.85, 1.0]} hintY={0.6} emote="paw"
        cat="It hangs there. Smugly. Not for long." meow="Bap!" nar="You pulled the towel down just to prove you could. You have proven it. Congratulations, I suppose." mood="annoyed" sfx="thud" />
    </RoomShell>
  );
}

