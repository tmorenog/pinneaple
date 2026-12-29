// The outside world: the Town street, the Pineapple Festival, and the Fruit Outfit Contest stage.
// These are mostly backdrops for the Chapter 1 cutscene (see story/chapter1.ts); a few Hot spots
// let the player roam between them and poke the characters for bonus lines.
import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, signTexture } from '../three/toon';
import { Hot } from './Hot';
import { KittyCat, KCOATS, type Xform } from '../characters/KittyCat';
import { Lucky } from '../characters/Lucky';
import { Person, FruitHat, FruitOutfit, PrizeBox, type Fruit } from '../characters/People';
import { Pineapple, Crown } from '../characters/Pineapple';
import { useGame } from '../store/game';
import { chapter2HeadHome } from '../story/chapter2';

/* ------------------------------------------------------------------ shared bits */

/** A framed window pane with a cross mullion and a little sill. */
function Pane({ position, s = 1, box }: { position: [number, number, number]; s?: number; box?: string }) {
  return (
    <group position={position} scale={s}>
      <Part geo="rbox" args={[0.58, 0.58, 0.08, 0.03]} color={P.woodDark} position={[0, 0, 0.98]} />
      <Part geo="box" args={[0.46, 0.46, 0.06]} color={P.sky} position={[0, 0, 1.0]} outline={false} />
      <Part geo="box" args={[0.52, 0.05, 0.08]} color={P.cream} position={[0, 0, 1.01]} outline={false} />
      <Part geo="box" args={[0.05, 0.52, 0.08]} color={P.cream} position={[0, 0, 1.01]} outline={false} />
      <Part geo="box" args={[0.64, 0.08, 0.14]} color={P.woodLight} position={[0, -0.33, 1.0]} />
      {/* flower box under the sill */}
      {box && (
        <group position={[0, -0.42, 1.04]}>
          <Part geo="rbox" args={[0.56, 0.16, 0.18, 0.03]} color={P.woodDark} />
          {[-0.18, 0, 0.18].map((fx, i) => (
            <group key={i} position={[fx, 0.12, 0.02]}>
              <Part geo="sphere" args={[0.07, 7, 5]} color={[P.coral, P.pine, P.pink][i % 3]} outline={false} />
              <Part geo="sphere" args={[0.05, 6, 4]} color={box} position={[0.04, 0.03, 0.03]} outline={false} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function Building({ x, w = 2.4, h = 2.6, color, roof, name, z = -1.6 }: { x: number; w?: number; h?: number; color: string; roof: string; name?: string; z?: number }) {
  return (
    <group position={[x, 0, z]}>
      {/* main block */}
      <Part geo="rbox" args={[w, h, 2.0, 0.06]} color={color} position={[0, h / 2, 0]} />
      {/* cornice + flat roof trim */}
      <Part geo="box" args={[w + 0.24, 0.18, 2.12]} color={roof} position={[0, h + 0.02, 0]} />
      <Part geo="box" args={[w + 0.1, 0.22, 2.0]} color={P.cream} position={[0, h - 0.12, 0]} outline={false} />
      {/* pitched roof ridge */}
      <Part geo="cone" args={[w * 0.78, 0.7, 4]} color={roof} position={[0, h + 0.42, 0]} rotation={[0, Math.PI / 4, 0]} />
      {/* chimney + smoke */}
      <Part geo="rbox" args={[0.26, 0.5, 0.26, 0.03]} color={P.woodDark} position={[w * 0.28, h + 0.5, -0.3]} />
      {[0, 1, 2].map((i) => (
        <Part key={i} geo="sphere" args={[0.1 + i * 0.03, 7, 5]} color="#eee6f2" position={[w * 0.28 + i * 0.06, h + 0.9 + i * 0.22, -0.3]} outline={false} opacity={0.7 - i * 0.18} />
      ))}
      {/* striped awning */}
      {Array.from({ length: 6 }).map((_, i) => (
        <Part key={i} geo="box" args={[w / 6, 0.08, 0.5]} color={i % 2 ? roof : P.cream} position={[-w / 2 + w / 12 + (i * w) / 6, h * 0.6, 1.08]} rotation={[-0.32, 0, 0]} outline={false} />
      ))}
      {/* door with step + knob + transom */}
      <Part geo="rbox" args={[0.62, 1.15, 0.1, 0.03]} color={P.woodDark} position={[0, 0.58, 1.0]} />
      <Part geo="rbox" args={[0.46, 0.5, 0.06, 0.02]} color={P.sky} position={[0, 0.9, 1.03]} outline={false} />
      <Part geo="sphere" args={[0.04, 8, 6]} color={P.pine} position={[0.2, 0.5, 1.07]} outline={false} />
      <Part geo="box" args={[0.8, 0.08, 0.4]} color={P.grey} position={[0, 0.04, 1.2]} />
      {/* windows: two up, framed with flower boxes down */}
      <Pane position={[-w * 0.28, 1.72, 0]} box={P.pineLeaf} />
      <Pane position={[w * 0.28, 1.72, 0]} box={P.pineLeaf} />
      {/* sign band */}
      {name && (
        <group position={[0, h * 0.86, 1.06]}>
          <Part geo="rbox" args={[w * 0.96, 0.46, 0.06, 0.03]} color={P.cream} position={[0, 0, -0.02]} />
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[w * 0.9, 0.4]} />
            <meshBasicMaterial map={signTexture(name, { bg: P.cream, fg: P.pineDark, border: P.pineDark })} />
          </mesh>
        </group>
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

/* ------------------------------------------------------------------ scenery detail */

function Cloud({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.x = position[0] + Math.sin(clock.elapsedTime * 0.08 + position[2]) * 1.2; });
  return (
    <group ref={g} position={position} scale={s}>
      {[[0, 0, 0, 1], [0.9, -0.1, 0, 0.75], [-0.9, -0.05, 0, 0.7], [0.4, 0.3, 0.2, 0.7]].map((p, i) => (
        <Part key={i} geo="ico" args={[0.7 * (p[3] as number), 1]} color="#fffefb" position={[p[0], p[1], p[2]] as [number, number, number]} scale={[1.3, 0.8, 1]} outline={false} />
      ))}
    </group>
  );
}

function Sun({ position = [8, 7.5, -10] as [number, number, number] }) {
  const r = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (r.current) r.current.rotation.z = clock.elapsedTime * 0.2; });
  return (
    <group position={position}>
      <Part geo="circle" args={[1.3, 24]} color="#fff0a8" emissive="#ffe14a" emissiveIntensity={0.8} outline={false} />
      <group ref={r}>
        {Array.from({ length: 12 }).map((_, i) => (
          <Part key={i} geo="cone" args={[0.16, 0.6, 4]} color="#ffe884" position={[Math.cos((i / 12) * Math.PI * 2) * 1.7, Math.sin((i / 12) * Math.PI * 2) * 1.7, 0]} rotation={[0, 0, (i / 12) * Math.PI * 2 - Math.PI / 2]} outline={false} opacity={0.85} />
        ))}
      </group>
    </group>
  );
}

/** Rolling hills far behind the buildings. */
function BgHills() {
  const cols = ['#bfe7a0', '#a8dd8c', '#cfeeb0'];
  return (
    <group position={[0, 0, -7.5]}>
      {[-9, -4.5, 0, 4.5, 9].map((hx, i) => (
        <Part key={i} geo="ico" args={[4 + (i % 2), 1]} color={cols[i % 3]} position={[hx, -1.4, -(i % 2) * 1.5]} scale={[1.7, 0.7, 1]} outline={false} />
      ))}
    </group>
  );
}

/** A big grass field + horizon that extends in every direction so the scene never floats. */
function GroundBase({ grass = '#95cf74', verge = '#86c164' }: { grass?: string; verge?: string }) {
  return (
    <group>
      {/* grass to the horizon, well below the paving so the road/sidewalk sit on top */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -10]} receiveShadow>
        <planeGeometry args={[260, 180]} />
        <meshToonMaterial color={grass} />
      </mesh>
      {/* a soft grass verge behind the sidewalk where the buildings meet the lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -2.4]}>
        <planeGeometry args={[80, 7]} />
        <meshToonMaterial color={verge} />
      </mesh>
      {/* a distant tree line + hedge for depth */}
      <group position={[0, 0, -9]}>
        {Array.from({ length: 22 }).map((_, i) => (
          <Part key={i} geo="dodeca" args={[1.0 + ((i * 13) % 5) * 0.12]} color={['#7bbd5c', '#8fce6e', '#6fae52'][i % 3]} position={[-22 + i * 2.1, 0.6, (i % 2) * 1.2]} scale={[1, 1.25, 1]} outline={false} />
        ))}
      </group>
      {/* a low hedge running behind the storefronts */}
      <Part geo="box" args={[46, 0.9, 0.5]} color="#6fae52" position={[0, 0.3, -3.1]} outline={false} />
    </group>
  );
}

/** A soft vertical sky gradient billboard far behind everything. */
function SkyDome({ top = '#bfe9ff', bottom = '#eafaff' }: { top?: string; bottom?: string }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 8; c.height = 256;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, top); grad.addColorStop(1, bottom);
    g.fillStyle = grad; g.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }, [top, bottom]);
  return (
    <mesh position={[0, 8, -40]} scale={[1, 1, 1]}>
      <planeGeometry args={[220, 70]} />
      <meshBasicMaterial map={tex} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Flat distant skyline for depth. */
function Skyline() {
  return (
    <group position={[0, 0, -6]}>
      {Array.from({ length: 14 }).map((_, i) => {
        const h = 2.2 + ((i * 37) % 10) * 0.35;
        return (
          <group key={i} position={[-13 + i * 2, 0, 0]}>
            <Part geo="box" args={[1.5, h, 1]} color={['#c7b8e8', '#b8c9ec', '#d9cdf0'][i % 3]} position={[0, h / 2, 0]} outline={false} />
            {Array.from({ length: 6 }).map((_, k) => (
              <Part key={k} geo="box" args={[0.18, 0.18, 0.05]} color="#fff3c0" position={[-0.4 + (k % 2) * 0.8, 0.6 + Math.floor(k / 2) * 0.6, 0.52]} outline={false} opacity={0.8} />
            ))}
          </group>
        );
      })}
    </group>
  );
}

function Tree({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + position[0]) * 0.04; });
  return (
    <group position={position} scale={s}>
      <Part geo="cyl" args={[0.14, 0.2, 1.1, 7]} color={P.woodDark} position={[0, 0.55, 0]} />
      <group ref={g} position={[0, 1.1, 0]}>
        <Part geo="ico" args={[0.75, 1]} color={P.pineLeafDark} position={[0, 0.3, 0]} />
        <Part geo="ico" args={[0.6, 1]} color={P.pineLeaf} position={[0.35, 0.6, 0.1]} />
        <Part geo="ico" args={[0.55, 1]} color={P.pineLeaf} position={[-0.35, 0.55, -0.1]} />
        <Part geo="ico" args={[0.5, 1]} color={P.green} position={[0, 0.85, 0.2]} />
      </group>
    </group>
  );
}

function Bush({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      {[[0, 0, 0, 1], [0.45, -0.05, 0.1, 0.7], [-0.4, -0.05, -0.1, 0.65]].map((p, i) => (
        <Part key={i} geo="ico" args={[0.4 * (p[3] as number) + 0.2, 1]} color={i % 2 ? P.pineLeaf : P.pineLeafDark} position={[p[0], 0.3 + p[1], p[2]] as [number, number, number]} outline={false} />
      ))}
      {[[0.1, 0.4, 0.3], [-0.2, 0.3, 0.2]].map((p, i) => (
        <Part key={'f' + i} geo="sphere" args={[0.07, 6, 4]} color={[P.coral, P.pink][i]} position={p as [number, number, number]} outline={false} />
      ))}
    </group>
  );
}

function Flowers({ position, n = 5, spread = 1 }: { position: [number, number, number]; n?: number; spread?: number }) {
  const cols = [P.coral, P.pine, P.pink, P.lavender, P.red];
  return (
    <group position={position}>
      {Array.from({ length: n }).map((_, i) => {
        const fx = (((i * 53) % 10) / 10 - 0.5) * spread;
        const fz = (((i * 31) % 10) / 10 - 0.5) * spread;
        return (
          <group key={i} position={[fx, 0, fz]}>
            <Part geo="cyl" args={[0.015, 0.015, 0.22, 4]} color={P.pineLeafDark} position={[0, 0.11, 0]} outline={false} />
            <Part geo="circle" args={[0.07, 8]} color={cols[i % cols.length]} position={[0, 0.24, 0]} rotation={[-Math.PI / 2, 0, 0]} outline={false} />
            <Part geo="circle" args={[0.03, 6]} color={P.pine} position={[0, 0.245, 0]} rotation={[-Math.PI / 2, 0, 0]} outline={false} />
          </group>
        );
      })}
    </group>
  );
}

function Bench({ position, rot = 0 }: { position: [number, number, number]; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      {[-0.5, 0.5].map((x) => (
        <group key={x}>
          <Part geo="box" args={[0.08, 0.4, 0.08]} color={P.woodDark} position={[x, 0.2, 0.12]} />
          <Part geo="box" args={[0.08, 0.4, 0.08]} color={P.woodDark} position={[x, 0.2, -0.12]} />
        </group>
      ))}
      <Part geo="rbox" args={[1.3, 0.08, 0.4, 0.02]} color={P.wood} position={[0, 0.42, 0]} />
      <Part geo="rbox" args={[1.3, 0.3, 0.06, 0.02]} color={P.wood} position={[0, 0.62, -0.16]} rotation={[0.2, 0, 0]} />
    </group>
  );
}

function Hydrant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <Part geo="cyl" args={[0.14, 0.16, 0.4, 10]} color={P.red} position={[0, 0.2, 0]} />
      <Part geo="sphere" args={[0.14, 10, 7]} color={P.red} position={[0, 0.42, 0]} />
      <Part geo="cyl" args={[0.05, 0.05, 0.12, 6]} color="#d94a4a" position={[0.16, 0.26, 0]} rotation={[0, 0, Math.PI / 2]} outline={false} />
      <Part geo="cyl" args={[0.05, 0.05, 0.12, 6]} color="#d94a4a" position={[-0.16, 0.26, 0]} rotation={[0, 0, Math.PI / 2]} outline={false} />
    </group>
  );
}

function TrashCan({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <Part geo="cyl" args={[0.18, 0.16, 0.5, 10]} color={P.mintDeep} position={[0, 0.25, 0]} />
      <Part geo="cyl" args={[0.2, 0.2, 0.06, 10]} color={P.mint} position={[0, 0.53, 0]} />
      <Part geo="box" args={[0.2, 0.12, 0.02]} color={P.cream} position={[0, 0.3, 0.17]} outline={false} />
    </group>
  );
}

/** A planter with a pineapple-shaped topiary — the town is pineapple-mad. */
function Topiary({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <Part geo="cyl" args={[0.26, 0.32, 0.4, 10]} color={P.coral} position={[0, 0.2, 0]} />
      <Part geo="cyl" args={[0.28, 0.28, 0.08, 10]} color="#e67a66" position={[0, 0.4, 0]} outline={false} />
      <Pineapple s={0.9} position={[0, 0.4, 0]} />
    </group>
  );
}

/** A drooping string of pineapple-yellow bulbs between two points. */
function StringLights({ from, to, bulbs = 9, y = 2.9 }: { from: number; to: number; bulbs?: number; y?: number }) {
  const items = [];
  for (let i = 0; i <= bulbs; i++) {
    const t = i / bulbs;
    const x = from + (to - from) * t;
    const droop = Math.sin(t * Math.PI) * 0.5;
    items.push(<Part key={i} geo="sphere" args={[0.08, 7, 5]} color={P.pine} position={[x, y - droop, -1.3]} emissive="#ffe14a" emissiveIntensity={0.7} outline={false} />);
  }
  return <group>{items}</group>;
}

function LampPost({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <Part geo="cyl" args={[0.07, 0.1, 2.6, 7]} color={P.greyDark} position={[0, 1.3, 0]} />
      <Part geo="box" args={[0.4, 0.06, 0.06]} color={P.greyDark} position={[0, 2.5, 0]} />
      <Part geo="sphere" args={[0.17, 10, 7]} color={P.yellow} position={[0, 2.44, 0]} emissive="#ffe066" emissiveIntensity={0.5} />
      {/* hanging flower basket */}
      <Part geo="cyl" args={[0.12, 0.08, 0.14, 8]} color={P.woodDark} position={[0.2, 2.3, 0]} />
      <Part geo="sphere" args={[0.1, 7, 5]} color={P.coral} position={[0.2, 2.42, 0]} outline={false} />
    </group>
  );
}

/** A rolling pineapple-parade float (cart + stacked pineapples + flags + bunting). */
function ParadeFloat({ position, s = 1, flip = false }: { position: [number, number, number]; s?: number; flip?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = position[1] + Math.sin(clock.elapsedTime * 2 + position[0]) * 0.015; });
  return (
    <group ref={g} position={position} scale={s} rotation={[0, flip ? Math.PI : 0, 0]}>
      {/* wheels */}
      {[-0.6, 0.6].map((x) => (
        <group key={x} position={[x, 0.22, 0.5]}>
          <Part geo="cyl" args={[0.22, 0.22, 0.12, 12]} color={P.ink} rotation={[Math.PI / 2, 0, 0]} />
          <Part geo="cyl" args={[0.08, 0.08, 0.14, 8]} color={P.pine} rotation={[Math.PI / 2, 0, 0]} outline={false} />
        </group>
      ))}
      {[-0.6, 0.6].map((x) => (
        <Part key={'b' + x} geo="cyl" args={[0.22, 0.22, 0.12, 12]} color={P.ink} position={[x, 0.22, -0.5]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {/* platform */}
      <Part geo="rbox" args={[1.9, 0.18, 1.3, 0.05]} color={P.coral} position={[0, 0.5, 0]} />
      <Part geo="box" args={[2.0, 0.08, 1.4]} color={P.pine} position={[0, 0.62, 0]} outline={false} />
      {/* skirt bunting */}
      {Array.from({ length: 10 }).map((_, i) => (
        <Part key={i} geo="cone" args={[0.07, 0.16, 4]} color={i % 2 ? P.pine : P.cream} position={[-0.9 + i * 0.2, 0.4, 0.66]} rotation={[Math.PI, 0, 0]} outline={false} />
      ))}
      {/* a big crowned pineapple centerpiece + two small ones */}
      <group position={[0, 0.7, 0]}><Pineapple s={1.5} /></group>
      <group position={[-0.7, 0.7, 0.2]}><Pineapple s={0.7} /></group>
      <group position={[0.7, 0.7, 0.2]}><Pineapple s={0.7} /></group>
      {/* flag pole */}
      <Part geo="cyl" args={[0.03, 0.03, 1.4, 6]} color={P.woodDark} position={[0.85, 1.3, -0.3]} />
      <Part geo="box" args={[0.4, 0.26, 0.02]} color={P.pineDark} position={[1.05, 1.8, -0.3]} outline={false} />
    </group>
  );
}

/** Zebra crossing on the road. */
function Crosswalk({ x = 0 }: { x?: number }) {
  return (
    <group position={[x, 0.02, 2.2]}>
      {[-0.6, -0.3, 0, 0.3, 0.6].map((z, i) => (
        <Part key={i} geo="box" args={[1.6, 0.01, 0.16]} color={P.white} position={[0, 0, z]} outline={false} />
      ))}
    </group>
  );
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
  const chapter = useGame((s) => s.progress.chapter ?? 1);
  const ch2roam = useGame((s) => !!s.progress.flags.ch2roam);
  return (
    <group>
      {/* ---- sky & distance ---- */}
      <SkyDome top="#7fc9ff" bottom="#dff4ff" />
      <GroundBase />
      <Sun position={[7.5, 7.8, -9.5]} />
      <BgHills />
      <Skyline />
      <Cloud position={[-6, 6, -5]} s={1.1} />
      <Cloud position={[2, 7, -5.5]} s={0.9} />
      <Cloud position={[7, 6.4, -4.5]} s={1.2} />
      <Cloud position={[-2, 5.4, -4]} s={0.7} />
      {/* birds */}
      {[[-4, 5.2, -3], [-3.4, 5.4, -3], [4, 5.6, -3.2]].map((p, i) => (
        <group key={i} position={p as [number, number, number]}>
          <Part geo="box" args={[0.22, 0.02, 0.06]} color={P.ink} rotation={[0, 0, 0.3]} outline={false} />
          <Part geo="box" args={[0.22, 0.02, 0.06]} color={P.ink} rotation={[0, 0, -0.3]} position={[0.2, 0, 0]} outline={false} />
        </group>
      ))}

      {/* ---- road + pavement ---- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.6]} receiveShadow>
        <planeGeometry args={[40, 10]} />
        <meshToonMaterial color="#cdb48f" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 3.0]}>
        <planeGeometry args={[40, 1.8]} />
        <meshToonMaterial color="#8f8296" />
      </mesh>
      {/* curb */}
      <Part geo="box" args={[40, 0.1, 0.12]} color={P.cream} position={[0, 0.05, 2.1]} outline={false} />
      {/* lane dashes */}
      {Array.from({ length: 13 }).map((_, i) => (
        <Part key={i} geo="box" args={[0.7, 0.01, 0.12]} color={P.cream} position={[-9 + i * 1.5, 0.02, 3.0]} outline={false} />
      ))}
      <Crosswalk x={-1} />
      {/* a pineapple-parade float rolling down the street */}
      <ParadeFloat position={[-4.5, 0.2, 3.1]} s={1.05} />
      <ParadeFloat position={[3.2, 0.2, 3.1]} s={0.9} flip />

      {/* ---- buildings (varied heights) ---- */}
      <Building x={-6.5} color={P.coral} roof="#c85a48" name="MEOW MART" h={2.5} />
      <Building x={-3.6} color={P.mint} roof={P.mintDeep} name="CAFE" h={2.9} />
      <Building x={-0.6} color={P.lavender} roof="#8f7fd0" name="PINE BANK" h={2.7} />
      <Building x={2.4} color={P.sky} roof="#5aa6ff" name="TOYS" h={2.4} />
      <Building x={5.6} color={P.pine} roof={P.pineDark} name="JUICE CO" h={3.1} />
      {/* string lights strung across the street */}
      <StringLights from={-7} to={-2} />
      <StringLights from={1} to={6} />

      {/* ---- street life along the pavement ---- */}
      <LampPost position={[-8, 0, 0.5]} />
      <LampPost position={[-2, 0, 0.5]} />
      <LampPost position={[4.6, 0, 0.5]} />
      <Tree position={[-7.6, 0, 0.9]} s={0.95} />
      <Tree position={[8.2, 0, 0.9]} s={1.05} />
      <Bush position={[-5.1, 0, 0.95]} s={0.9} />
      <Bush position={[3.1, 0, 0.95]} />
      <Topiary position={[-4.6, 0, 1.05]} />
      <Topiary position={[1.0, 0, 1.05]} s={0.9} />
      <Bench position={[-6.3, 0, 1.0]} rot={0.15} />
      <Bench position={[6.4, 0, 1.0]} rot={-0.1} />
      <Hydrant position={[-2.9, 0, 1.15]} />
      <TrashCan position={[2.0, 0, 1.15]} />
      <Flowers position={[-3.0, 0, 0.7]} n={6} spread={0.7} />
      <Flowers position={[5.2, 0, 0.7]} n={6} spread={0.7} />
      {/* pineapple banners on the lamp posts */}
      {[-8, -2, 4.6].map((x, i) => (
        <group key={i} position={[x + 0.02, 1.9, 0.5]}>
          <Part geo="box" args={[0.34, 0.6, 0.03]} color={P.pine} rotation={[0, 0, 0]} />
          <Pineapple s={0.5} position={[0, 0, 0.04]} />
        </group>
      ))}

      {/* Lucky the dog, hanging around (Chapter 1 only — Chapter 2 stages its own Lucky) */}
      {chapter === 1 && (
        <>
          <group position={[0.8, 0, 1.4]} rotation={[0, -0.4, 0]}>
            <Lucky mood="happy" />
          </group>
          <Talk label="Lucky" position={[0.8, 0, 1.4]} walk={[0, 1.4]} lines={async (s) => {
            await s.say('lucky', 'Oh hey, hey, HEY! A cat! Do you like my tie? It is a pineapple. I have to wear it. I do not get a say.', { mood: 'calm' });
            await s.cat('I would die for that tie.', 'Mrow!', 'sparkle');
            await s.say('lucky', 'You can HAVE it. Please. Take the tie. ...No? Okay. We stay friends anyway!', { mood: 'calm' });
          }} />
        </>
      )}

      {/* signpost: festival this way */}
      <group position={[7.6, 0, 0.8]}>
        <Part geo="cyl" args={[0.06, 0.06, 2.2, 6]} color={P.woodDark} position={[0, 1.1, 0]} />
        <group position={[0.2, 1.8, 0]} rotation={[0, 0, -0.05]}>
          <mesh><planeGeometry args={[1.6, 0.4]} /><meshBasicMaterial map={signTexture('PARADE →', { bg: P.pine, fg: P.ink, border: P.pineDark })} side={THREE.DoubleSide} /></mesh>
        </group>
      </group>

      {/* exits */}
      <Hot
        label={ch2roam ? 'Head home for the night 🌙' : '← Home'}
        position={[-8.6, 0, 1.2]}
        walk={[-7.2, 1.2]}
        use={ch2roam ? async (s) => { await chapter2HeadHome(s); } : async (s) => { await s.goto('living', 'town'); }}
      >
        <mesh visible={false}><boxGeometry args={[1, 2, 1]} /></mesh>
      </Hot>
      {chapter === 1 && (
        <Hot label="Festival →" position={[8.8, 0, 1.4]} walk={[8.6, 1.4]} use={async (s) => { await s.goto('festival', 'town'); }}>
          <mesh visible={false}><boxGeometry args={[1, 2, 1]} /></mesh>
        </Hot>
      )}
    </group>
  );
}

/* ================================================================== FESTIVAL */

export function Festival() {
  return (
    <group>
      {/* ---- sky & distance ---- */}
      <SkyDome top="#7fc9ff" bottom="#dff4ff" />
      <GroundBase grass="#8fd06a" verge="#e8c88a" />
      <Sun position={[-7.5, 7.6, -9.5]} />
      <BgHills />
      <Skyline />
      <Cloud position={[-5, 6.2, -5]} s={1.0} />
      <Cloud position={[3, 6.8, -5.2]} s={1.1} />
      <Cloud position={[7.5, 5.8, -4.6]} s={0.8} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.6]} receiveShadow>
        <planeGeometry args={[40, 10]} />
        <meshToonMaterial color="#e8c88a" />
      </mesh>
      {/* grass strips at the sides */}
      {[-8.5, 8.5].map((x, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, 1.2]}>
          <planeGeometry args={[4, 6]} />
          <meshToonMaterial color="#a8dd8c" />
        </mesh>
      ))}
      <Bunting />
      <Bunting y={2.6} span={16} />
      <StringLights from={-6} to={6} y={3.2} bulbs={16} />
      {/* big banner */}
      <group position={[0, 3.6, -2.6]}>
        <Part geo="rbox" args={[6.3, 1.1, 0.12, 0.05]} color={P.pineDark} />
        <Part geo="box" args={[6, 1.0, 0.1]} color={P.pine} position={[0, 0, 0.03]} />
        <mesh position={[0, 0, 0.1]}><planeGeometry args={[5.6, 0.8]} /><meshBasicMaterial map={signTexture('PINEAPPLE FESTIVAL', { bg: P.pine, fg: P.pineDark })} /></mesh>
        {[-3.3, 3.3].map((x, i) => (
          <group key={i} position={[x, 0, 0]}>
            <Part geo="cyl" args={[0.1, 0.12, 3.8, 7]} color={P.woodDark} position={[0, -1.9, -0.1]} />
            <Pineapple s={0.7} position={[0, 0.7, 0.1]} />
          </group>
        ))}
      </group>

      {/* balloons */}
      {[[-7.4, 2.0, 0.6, P.coral], [-7.0, 2.3, 0.6, P.pine], [7.2, 2.1, 0.6, P.sky], [7.6, 2.4, 0.6, P.pink]].map((b, i) => (
        <group key={i} position={[b[0] as number, 0, b[2] as number]}>
          <Part geo="cyl" args={[0.008, 0.008, (b[1] as number), 4]} color={P.greyDark} position={[0, (b[1] as number) / 2, 0]} outline={false} />
          <Part geo="ico" args={[0.28, 1]} color={b[3] as string} position={[0, (b[1] as number) + 0.28, 0]} scale={[1, 1.2, 1]} />
        </group>
      ))}

      {/* trees + planters framing the fair */}
      <Tree position={[-8.6, 0, 0.6]} s={1.1} />
      <Tree position={[8.6, 0, 0.6]} s={1.1} />
      <Topiary position={[-7.8, 0, 2.2]} />
      <Topiary position={[7.8, 0, 2.2]} />
      <Flowers position={[-8.4, 0, 2.6]} n={7} spread={1.2} />
      <Flowers position={[8.4, 0, 2.6]} n={7} spread={1.2} />

      {/* hay bales + a juice cart for fair-ground detail */}
      {[[-5.4, 1.9], [5.4, 1.9]].map((p, i) => (
        <group key={i} position={[p[0], 0, p[1]]}>
          <Part geo="cyl" args={[0.3, 0.3, 0.6, 10]} color="#e8c877" rotation={[0, 0, Math.PI / 2]} position={[0, 0.3, 0]} />
          <Part geo="cyl" args={[0.31, 0.31, 0.1, 10]} color="#d9b45f" rotation={[0, 0, Math.PI / 2]} position={[0, 0.3, 0]} outline={false} />
        </group>
      ))}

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
