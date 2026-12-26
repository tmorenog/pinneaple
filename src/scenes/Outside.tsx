// The outside world: the Town street, the Pineapple Festival, and the Fruit Outfit Contest stage.
// These are mostly backdrops for the Chapter 1 cutscene (see story/chapter1.ts); a few Hot spots
// let the player roam between them and poke the characters for bonus lines.
import * as THREE from 'three';
import { useMemo } from 'react';
import { Part } from '../three/prims';
import { P, signTexture } from '../three/toon';
import { Hot } from './Hot';
import { KittyCat, KCOATS, type Xform } from '../characters/KittyCat';
import { Lucky } from '../characters/Lucky';
import { Person, FruitHat, FruitOutfit, PrizeBox, type Fruit } from '../characters/People';
import { Pineapple, Crown } from '../characters/Pineapple';
import { useGame } from '../store/game';

/* ------------------------------------------------------------------ shared bits */

function Building({ x, w = 2.4, h = 2.6, color, roof, name, z = -1.6 }: { x: number; w?: number; h?: number; color: string; roof: string; name?: string; z?: number }) {
  return (
    <group position={[x, 0, z]}>
      <Part geo="rbox" args={[w, h, 2.0, 0.06]} color={color} position={[0, h / 2, 0]} />
      <Part geo="box" args={[w + 0.2, 0.3, 2.1]} color={roof} position={[0, h + 0.12, 0]} />
      {/* awning */}
      <Part geo="box" args={[w, 0.1, 0.5]} color={roof} position={[0, h * 0.62, 1.05]} rotation={[-0.3, 0, 0]} />
      {/* door + windows */}
      <Part geo="rbox" args={[0.6, 1.1, 0.08, 0.03]} color={P.woodDark} position={[0, 0.55, 1.0]} />
      <Part geo="box" args={[0.5, 0.5, 0.06]} color={P.sky} position={[-w * 0.28, 1.5, 1.0]} />
      <Part geo="box" args={[0.5, 0.5, 0.06]} color={P.sky} position={[w * 0.28, 1.5, 1.0]} />
      {name && (
        <mesh position={[0, h * 0.86, 1.06]}>
          <planeGeometry args={[w * 0.9, 0.42]} />
          <meshBasicMaterial map={signTexture(name, { bg: P.cream, fg: P.pineDark, border: P.pineDark })} />
        </mesh>
      )}
    </group>
  );
}

function Stall({ x, color, fruit }: { x: number; color: string; fruit?: Fruit }) {
  return (
    <group position={[x, 0, -1.2]}>
      {[-0.7, 0.7].map((p, i) => (
        <Part key={i} geo="cyl" args={[0.05, 0.05, 1.3, 6]} color={P.woodDark} position={[p, 0.65, -0.3]} />
      ))}
      <Part geo="rbox" args={[1.7, 0.1, 0.8, 0.03]} color={P.woodLight} position={[0, 1.0, 0]} />
      {/* striped canopy */}
      {Array.from({ length: 5 }).map((_, i) => (
        <Part key={i} geo="box" args={[0.34, 0.06, 0.9]} color={i % 2 ? color : P.cream} position={[-0.68 + i * 0.34, 1.35, -0.1]} rotation={[-0.25, 0, 0]} />
      ))}
      {/* goods */}
      <group position={[0, 1.08, 0.1]}>
        <Pineapple s={0.4} position={[-0.4, 0, 0]} />
        <Pineapple s={0.4} position={[0.1, 0, -0.1]} />
        {fruit && <group position={[0.45, 0.2, 0]} scale={2.2}><FruitHat fruit={fruit} /></group>}
      </group>
    </group>
  );
}

function Bunting({ y = 3.2, span = 18 }: { y?: number; span?: number }) {
  const flags = [];
  const n = Math.round(span / 0.8);
  for (let i = 0; i < n; i++) {
    const x = -span / 2 + i * 0.8;
    const col = [P.pine, P.coral, P.mint, P.lavender][i % 4];
    flags.push(<Part key={i} geo="cone" args={[0.16, 0.3, 4]} color={col} position={[x, y - 0.1 + Math.sin(i) * 0.03, -1.4]} rotation={[Math.PI, 0, 0]} outline={false} />);
  }
  return <group>{flags}</group>;
}

function Talk({ label, position, lines, walk }: { label: string; position: [number, number, number]; walk: [number, number]; lines: (s: import('../engine/script').ScriptAPI) => Promise<void> }) {
  return (
    <Hot label={label} position={position} walk={walk} hintY={1.4} use={lines}>
      <mesh visible={false}><boxGeometry args={[1, 2, 1]} /></mesh>
    </Hot>
  );
}

/* ================================================================== TOWN */

export function Town() {
  return (
    <group>
      {/* road + pavement */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.6]} receiveShadow>
        <planeGeometry args={[40, 10]} />
        <meshToonMaterial color="#cdb48f" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 2.8]}>
        <planeGeometry args={[40, 1.4]} />
        <meshToonMaterial color="#9c8a6c" />
      </mesh>
      {/* buildings */}
      <Building x={-6.5} color={P.coral} roof="#c85a48" name="MEOW MART" />
      <Building x={-3.6} color={P.mint} roof={P.mintDeep} name="CAFE" h={2.9} />
      <Building x={-0.6} color={P.lavender} roof="#8f7fd0" name="PINE BANK" />
      <Building x={2.4} color={P.sky} roof="#5aa6ff" name="TOYS" />
      <Building x={5.6} color={P.pine} roof={P.pineDark} name="JUICE CO" h={3.0} />
      {/* lamp posts + a little tree */}
      {[-8, -2, 4].map((x, i) => (
        <group key={i} position={[x, 0, 0.6]}>
          <Part geo="cyl" args={[0.06, 0.08, 2.4, 6]} color={P.greyDark} position={[0, 1.2, 0]} />
          <Part geo="sphere" args={[0.18, 10, 7]} color={P.yellow} position={[0, 2.5, 0]} emissive="#ffe066" emissiveIntensity={0.4} />
        </group>
      ))}

      {/* Lucky the dog, hanging around */}
      <group position={[0.8, 0, 1.4]} rotation={[0, -0.4, 0]}>
        <Lucky mood="happy" />
      </group>
      <Talk label="Lucky" position={[0.8, 0, 1.4]} walk={[0, 1.4]} lines={async (s) => {
        await s.say('lucky', 'Oh hey, hey, HEY! A cat! Do you like my tie? It is a pineapple. I have to wear it. I do not get a say.', { mood: 'calm' });
        await s.cat('I would die for that tie.', 'Mrow!', 'sparkle');
        await s.say('lucky', 'You can HAVE it. Please. Take the tie. ...No? Okay. We stay friends anyway!', { mood: 'calm' });
      }} />

      {/* signpost: festival this way */}
      <group position={[7.6, 0, 0.8]}>
        <Part geo="cyl" args={[0.06, 0.06, 2.2, 6]} color={P.woodDark} position={[0, 1.1, 0]} />
        <group position={[0.2, 1.8, 0]} rotation={[0, 0, -0.05]}>
          <mesh><planeGeometry args={[1.4, 0.4]} /><meshBasicMaterial map={signTexture('FESTIVAL →', { bg: P.pine, fg: P.ink, border: P.pineDark })} side={THREE.DoubleSide} /></mesh>
        </group>
      </group>

      {/* exits */}
      <Hot label="← Home" position={[-8.6, 0, 1.2]} walk={[-7.2, 1.2]} use={async (s) => { await s.goto('living', 'town'); }}>
        <mesh visible={false}><boxGeometry args={[1, 2, 1]} /></mesh>
      </Hot>
      <Hot label="Festival →" position={[8.8, 0, 1.4]} walk={[8.6, 1.4]} use={async (s) => { await s.goto('festival', 'town'); }}>
        <mesh visible={false}><boxGeometry args={[1, 2, 1]} /></mesh>
      </Hot>
    </group>
  );
}

/* ================================================================== FESTIVAL */

export function Festival() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.6]} receiveShadow>
        <planeGeometry args={[40, 10]} />
        <meshToonMaterial color="#e8c88a" />
      </mesh>
      <Bunting />
      <Bunting y={2.6} span={16} />
      {/* big banner */}
      <group position={[0, 3.4, -2.6]}>
        <Part geo="box" args={[6, 1.0, 0.1]} color={P.pine} />
        <mesh position={[0, 0, 0.07]}><planeGeometry args={[5.6, 0.8]} /><meshBasicMaterial map={signTexture('PINEAPPLE FESTIVAL', { bg: P.pine, fg: P.pineDark })} /></mesh>
      </group>

      {/* stalls */}
      <Stall x={-6.5} color={P.coral} fruit="cherry" />
      <Stall x={-3.8} color={P.mint} fruit="apple" />
      <Stall x={3.8} color={P.lavender} fruit="banana" />
      <Stall x={6.5} color={P.sky} fruit="watermelon" />

      {/* a stage at the back-center hinting the contest */}
      <group position={[0, 0, -2.2]}>
        <Part geo="rbox" args={[4.2, 0.4, 2.0, 0.05]} color={P.woodDark} position={[0, 0.2, 0]} />
        <Part geo="box" args={[4.2, 0.05, 2.0]} color={P.wood} position={[0, 0.42, 0]} />
        {[-2.0, 2.0].map((x, i) => (
          <group key={i} position={[x, 0, 0.8]}>
            <Part geo="cyl" args={[0.08, 0.08, 2.6, 6]} color={P.pineDark} position={[0, 1.3, 0]} />
            <group position={[0, 2.8, 0]}><Crown s={0.9} /></group>
          </group>
        ))}
      </group>

      {/* Lucky + the owner wandering the festival */}
      <group position={[-2.4, 0, 1.4]} rotation={[0, 0.3, 0]}>
        <Lucky mood="excited" />
      </group>
      <group position={[4.2, 0, 1.2]} rotation={[0, -0.4, 0]}>
        <Person shirt={P.coral} pants="#6c7bd9" mood="happy" />
      </group>
      <Talk label="Your Owner" position={[4.2, 0, 1.2]} walk={[3.4, 1.2]} lines={async (s) => {
        await s.say('owner', 'There you are! I knew you would sniff out the Pineapple Festival. Want to enter the Fruit Outfit Contest?', { mood: 'calm' });
        await s.cat('Is the prize a pineapple? Say it is a pineapple.', 'Mrow?!', 'excited');
      }} />

      {/* exits */}
      <Hot label="← Town" position={[-8.8, 0, 1.6]} walk={[-8.4, 1.6]} use={async (s) => { await s.goto('town', 'festival'); }}>
        <mesh visible={false}><boxGeometry args={[1, 2, 1]} /></mesh>
      </Hot>
      <Hot label="The Contest Stage" position={[0, 0, -0.6]} walk={[0, 0.2]} use={async (s) => { await s.goto('contest', 'festival'); }}>
        <mesh visible={false}><boxGeometry args={[3, 2, 1]} /></mesh>
      </Hot>
    </group>
  );
}

/* ================================================================== CONTEST */

const CONTEST_COATS = [
  KCOATS.cherry,
  { base: '#9aa3ad', stripes: '#6f7883', belly: '#e8edf2', muzzle: '#e8edf2', tailTip: '#6f7883', eye: '#ffd24a', nose: '#c89bb0', seed: 11 },
  { base: '#f3e6c8', stripes: '#d9bb82', belly: '#fff6e6', muzzle: '#fff6e6', tailTip: '#d9bb82', eye: '#7cc4ff', nose: '#e3a0a0', seed: 14 },
  { base: '#3b3540', belly: '#f3efe8', muzzle: '#f3efe8', eye: '#8be36c', nose: '#d98fa0', seed: 7 },
] as Record<string, unknown>[];

const CONTEST_FRUIT: Fruit[] = ['cherry', 'apple', 'banana', 'watermelon'];

function Contestant({ i }: { i: number }) {
  const x = -3 + i * 2;
  const xf = useMemo<Xform>(() => ({ x, y: 0.42, z: 0, rot: 0 }), [x]);
  const winner = useGame((s) => s.stage.contestWinner);
  const emote = winner === i ? 'proud' : winner !== undefined ? 'sad' : 'happy';
  return (
    <group>
      <KittyCat coat={CONTEST_COATS[i]} xform={xf} scale={2.0} emote={emote as never} headwear={<FruitHat fruit={CONTEST_FRUIT[i]} />} outfit={<FruitOutfit fruit={CONTEST_FRUIT[i]} />} />
    </group>
  );
}

export function Contest() {
  const showContestants = useGame((s) => !s.stage.hideContestants);
  const prizeShown = useGame((s) => !!s.stage.prizeShown);
  const prizeOpen = useGame((s) => (s.stage.prizeOpen as number | undefined) ?? 0);
  return (
    <group>
      {/* dark stage floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 20]} />
        <meshToonMaterial color="#2a2152" />
      </mesh>
      {/* raised stage */}
      <Part geo="rbox" args={[11, 0.4, 5, 0.05]} color="#3a2f66" position={[0, 0.2, 0]} />
      <Part geo="box" args={[11, 0.05, 5]} color="#4a3f80" position={[0, 0.42, 0]} />
      {/* back curtain */}
      <Part geo="box" args={[12, 6, 0.2]} color="#6a2a5a" position={[0, 3, -2.6]} />
      {Array.from({ length: 12 }).map((_, i) => (
        <Part key={i} geo="cyl" args={[0.3, 0.3, 6, 6]} color={i % 2 ? '#7a3268' : '#5e2450'} position={[-5.5 + i, 3, -2.5]} outline={false} />
      ))}
      {/* big star sign */}
      <group position={[0, 5.2, -2.3]}>
        <Part geo="octa" args={[0.6, 0]} color={P.pine} emissive="#ffd24a" emissiveIntensity={0.7} />
        <mesh position={[0, -1.0, 0.2]}><planeGeometry args={[5, 0.7]} /><meshBasicMaterial map={signTexture('FRUIT OUTFIT CONTEST', { bg: '#3a2f66', fg: P.pine })} /></mesh>
      </group>
      {/* spotlights */}
      {[-3, 0, 3].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <Part geo="cone" args={[1.6, 5, 16]} color="#fff3b0" position={[0, 3, 1]} rotation={[0.2, 0, 0]} outline={false} opacity={0.12} />
        </group>
      ))}

      {/* host at the side */}
      <group position={[-4.6, 0.42, 1.2]} rotation={[0, 0.5, 0]}>
        <Person shirt={P.lavender} pants="#3a2f66" hatColor={P.pine} mood="clap" />
      </group>

      {/* contestants */}
      {showContestants && [0, 1, 2, 3].map((i) => <Contestant key={i} i={i} />)}

      {/* prize box center-front (only at the reveal) */}
      {prizeShown && (
        <group position={[0, 0.42, 2.1]}>
          <PrizeBox open={prizeOpen} />
        </group>
      )}

      {/* exit back to festival */}
      <Hot label="← Festival" position={[-5.2, 0.42, 2.2]} walk={[-3.5, 2.2]} use={async (s) => { await s.goto('festival', 'contest'); }}>
        <mesh visible={false}><boxGeometry args={[1, 2, 1]} /></mesh>
      </Hot>
    </group>
  );
}
