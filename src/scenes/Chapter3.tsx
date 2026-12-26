// Chapter 3 — "The Pineapple Army". One new location (The Meowy Way — deep space) plus cutscene
// actors (a wishing well in town, levitating Lucky, the pineapple soldiers, the growing army and
// the Pineapple Overlord). Driven by stage flags set by story/chapter3.ts, like Chapter 2.
import * as THREE from 'three';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, pineappleTexture } from '../three/toon';
import { Pineapple, Crown } from '../characters/Pineapple';
import { Lucky } from '../characters/Lucky';
import { PineMonster } from '../characters/PineMonster';
import { useGame } from '../store/game';

/* ================================================================== THE MEOWY WAY (space) */

/** A floating pineapple that drifts and bobs in zero-g. */
function FloatPine({ x, y, z, s, seed }: { x: number; y: number; z: number; s: number; seed: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed;
    if (g.current) {
      g.current.position.y = y + Math.sin(t * 0.8) * 0.3;
      g.current.rotation.y = t * 0.4;
      g.current.rotation.z = Math.sin(t * 0.5) * 0.2;
    }
  });
  return <group ref={g} position={[x, y, z]}><Pineapple s={s} /></group>;
}

export function Space() {
  const stars = useMemo(
    () => Array.from({ length: 70 }).map((_, i) => ({
      x: (((i * 97) % 140) - 70) * 0.22,
      y: 0.4 + ((i * 53) % 90) * 0.09,
      z: -6 - ((i * 29) % 6) * 0.5,
      s: 0.05 + ((i * 7) % 4) * 0.03,
    })),
    [],
  );
  const floaters = useMemo(
    () => Array.from({ length: 10 }).map((_, i) => ({
      x: (((i * 83) % 26) - 13) * 0.55,
      y: 1.2 + ((i * 41) % 5) * 0.5,
      z: -1 + ((i * 37) % 6) * 0.4,
      s: 0.3 + ((i * 11) % 4) * 0.1,
      seed: i * 1.3,
    })),
    [],
  );
  const galaxy = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (galaxy.current) galaxy.current.rotation.z = clock.elapsedTime * 0.05; });
  return (
    <group>
      {/* deep-space floor (very dark, faint reflection) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.5]}>
        <planeGeometry args={[80, 40]} />
        <meshToonMaterial color="#1a1138" />
      </mesh>
      {/* back wall of space */}
      <Part geo="box" args={[60, 30, 0.4]} color="#120a28" position={[0, 10, -7]} outline={false} />
      {/* stars */}
      {stars.map((p, i) => (
        <Part key={i} geo="octa" args={[p.s, 0]} color="#fff7c8" position={[p.x, p.y, p.z]} emissive="#ffe14a" emissiveIntensity={0.9} outline={false} />
      ))}
      {/* the Meowy Way galaxy swirl */}
      <group ref={galaxy} position={[-3.5, 7.5, -6.5]} rotation={[0.5, 0, 0]}>
        {Array.from({ length: 36 }).map((_, i) => {
          const a = (i / 36) * Math.PI * 4;
          const r = 0.3 + i * 0.1;
          return <Part key={i} geo="sphere" args={[0.14, 6, 5]} color={i % 2 ? '#c9a8ff' : '#8fd6ff'} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} emissive="#9a6cff" emissiveIntensity={0.5} outline={false} opacity={0.9} />;
        })}
      </group>
      {/* a couple of distant planets */}
      <group position={[5.5, 7, -6]}>
        <Part geo="ico" args={[1.3, 1]} color={P.coral} emissive="#ff8f7a" emissiveIntensity={0.25} outline={false} />
        <Part geo="torus" args={[1.9, 0.12, 4, 20]} color="#e8d9a0" rotation={[Math.PI / 2.3, 0, 0.3]} outline={false} />
      </group>
      <Part geo="ico" args={[0.8, 1]} color={P.mint} position={[-6, 5, -6]} emissive="#6fcfab" emissiveIntensity={0.25} outline={false} />
      {/* floating pineapples everywhere */}
      {floaters.map((p, i) => <FloatPine key={i} {...p} />)}
    </group>
  );
}

/* ================================================================== cutscene actors */

/** A stone wishing well (town, Scene 2). */
function Well() {
  return (
    <group position={[3.8, 0, 1.3]}>
      <Part geo="cyl" args={[0.6, 0.66, 0.7, 14]} color={P.greyDark} position={[0, 0.35, 0]} />
      <Part geo="cyl" args={[0.6, 0.6, 0.12, 14]} color={P.grey} position={[0, 0.72, 0]} />
      <mesh position={[0, 0.74, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.5, 14]} /><meshToonMaterial color="#1a2a44" /></mesh>
      {/* posts + roof */}
      {[-0.55, 0.55].map((x) => <Part key={x} geo="box" args={[0.1, 1.1, 0.1]} color={P.woodDark} position={[x, 1.25, 0]} />)}
      <Part geo="cone" args={[0.8, 0.5, 4]} color={P.coral} position={[0, 2.05, 0]} rotation={[0, Math.PI / 4, 0]} />
      <Part geo="cyl" args={[0.07, 0.07, 1.0, 8]} color={P.wood} position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]} />
      {/* a pineapple balanced on the rim */}
      <group position={[0.2, 0.8, 0.3]}><Pineapple s={0.45} /></group>
    </group>
  );
}

/** The glowing Pineapple Star (Scene 3). */
function PineStar() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.z = clock.elapsedTime * 0.8; g.current.position.y = 2.6 + Math.sin(clock.elapsedTime * 1.5) * 0.15; } });
  return (
    <group position={[2.2, 2.6, -0.5]}>
      <group ref={g}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Part key={i} geo="cone" args={[0.22, 0.8, 4]} color={P.pine} position={[Math.cos((i / 5) * Math.PI * 2 + Math.PI / 2) * 0.5, Math.sin((i / 5) * Math.PI * 2 + Math.PI / 2) * 0.5, 0]} rotation={[0, 0, (i / 5) * Math.PI * 2]} emissive="#ffe14a" emissiveIntensity={0.9} outline={false} />
        ))}
        <Part geo="ico" args={[0.42, 0]} color={P.pine} map={pineappleTexture()} emissive="#ffd24a" emissiveIntensity={0.7} />
        <group position={[0, 0.5, 0]}><Crown s={0.7} /></group>
      </group>
    </group>
  );
}

/** A row of pineapple soldiers with rifles + shades (Scenes 4–5). `amount` 0..1. */
function Soldiers({ amount }: { amount: number }) {
  const spots = useMemo(
    () => Array.from({ length: 8 }).map((_, i) => ({ x: (i - 3.5) * 1.15, z: 0.4 + (i % 2) * 0.5, s: 0.55 + (i % 3) * 0.05 })),
    [],
  );
  const n = Math.max(0, Math.min(spots.length, Math.round(amount * spots.length)));
  return (
    <group>
      {spots.slice(0, n).map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation={[0, (p.x > 0 ? -1 : 1) * 0.1, 0]}>
          <PineMonster body={P.pine} mood="idle" shades rifle s={p.s} seed={i} />
        </group>
      ))}
    </group>
  );
}

/** The multiplying army of mini pineapples (Scene 5). `amount` 0..1 scales the count. */
function ArmyCluster({ amount }: { amount: number }) {
  const spots = useMemo(
    () => Array.from({ length: 60 }).map((_, i) => ({
      x: (((i * 131) % 100) - 50) * 0.13,
      z: -0.5 + (((i * 71) % 50) - 10) * 0.05,
      y: ((i * 37) % 6) * 0.1,
      s: 0.2 + ((i * 13) % 4) * 0.05,
      r: ((i * 29) % 10) * 0.6,
    })),
    [],
  );
  const n = Math.max(0, Math.min(spots.length, Math.round(amount * spots.length)));
  return (
    <group>
      {spots.slice(0, n).map((p, i) => (
        <Pineapple key={i} s={p.s} position={[p.x, p.y, p.z]} rotation={[0, p.r, 0]} />
      ))}
    </group>
  );
}

export function Chapter3Actors() {
  const scene = useGame((s) => s.progress.scene);
  const owner = useGame((s) => !!s.stage.c3owner);
  const luckyOwner = useGame((s) => !!s.stage.c3luckyowner);
  const lucky = useGame((s) => !!s.stage.c3lucky);
  const levitate = useGame((s) => (s.stage.levitate as number | undefined) ?? 0);
  const well = useGame((s) => !!s.stage.c3well);
  const star = useGame((s) => !!s.stage.c3star);
  const soldiers = useGame((s) => (s.stage.soldiers as number | undefined) ?? 0);
  const army = useGame((s) => (s.stage.army as number | undefined) ?? 0);
  const overlord = useGame((s) => !!s.stage.overlord);

  return (
    <group>
      {/* ---- home (Scene 1) ---- */}
      {scene === 'living' && owner && (
        <group position={[1.8, 0, -1.4]} rotation={[0, 0.3, 0]}><PersonStand /></group>
      )}
      {scene === 'living' && lucky && (
        <group position={[1.2, 0, 0.7]} rotation={[0, -0.4, 0]}><Lucky mood="excited" /></group>
      )}

      {/* ---- town / the well (Scene 2) ---- */}
      {scene === 'town' && well && <Well />}
      {scene === 'town' && lucky && (
        <group position={[2.4, 0, 1.4]} rotation={[0, -0.3, 0]}><Lucky mood="happy" /></group>
      )}
      {scene === 'town' && luckyOwner && (
        <group position={[-1.2, 0, 1.3]} rotation={[0, 0.4, 0]}><PersonStand shirt={P.mint} /></group>
      )}

      {/* ---- the Meowy Way (Scenes 3–5) ---- */}
      {scene === 'space' && lucky && (
        <group position={[-2.4, levitate * 1.1, 1.2]} rotation={[0, 0.4, 0]}>
          <Lucky mood="excited" />
          {levitate > 0.1 && <AuraRing />}
        </group>
      )}
      {scene === 'space' && star && <PineStar />}
      {scene === 'space' && army > 0 && <ArmyCluster amount={army} />}
      {scene === 'space' && soldiers > 0 && <Soldiers amount={soldiers} />}
      {scene === 'space' && overlord && (
        <group position={[0, 0, -1.4]}><PineMonster body="#ffcf3f" mood="talk" shades s={2.6} seed={9} /></group>
      )}
    </group>
  );
}

/** A glowing levitation aura. */
function AuraRing() {
  const r = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (r.current) r.current.rotation.z = clock.elapsedTime * 2; });
  return (
    <mesh ref={r} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.5, 0.75, 20]} />
      <meshBasicMaterial color="#c9a8ff" transparent opacity={0.7} side={THREE.DoubleSide} />
    </mesh>
  );
}

// Small local person (owner / Lucky's owner) — thin wrapper so we don't depend on People import shape.
function PersonStand({ shirt = P.coral }: { shirt?: string }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.45, 16]} />
        <meshBasicMaterial color="#6b4a7a" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <Part geo="cyl" args={[0.26, 0.3, 0.9, 10]} color={shirt} position={[0, 0.75, 0]} />
      <Part geo="cyl" args={[0.14, 0.16, 0.7, 8]} color="#6c7bd9" position={[-0.12, 0.3, 0]} />
      <Part geo="cyl" args={[0.14, 0.16, 0.7, 8]} color="#6c7bd9" position={[0.12, 0.3, 0]} />
      <Part geo="ico" args={[0.28, 1]} color="#f3c9a0" position={[0, 1.4, 0]} />
      <Part geo="ico" args={[0.3, 1]} color="#5a3b28" position={[0, 1.56, -0.02]} scale={[1, 0.6, 1]} outline={false} />
      {[1, -1].map((sd) => (
        <Part key={sd} geo="circle" args={[0.03, 8]} color={P.ink} position={[sd * 0.1, 1.42, 0.26]} outline={false} />
      ))}
    </group>
  );
}
