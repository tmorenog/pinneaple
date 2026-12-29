// Chapter 2 — Planet Pineapple. Two new locations (the Space Museum and Planet Pineapple)
// plus a set of cutscene "actors" (owner, Lucky, Rolo & George, a picnic basket, a crow, the
// giant pineapple and the pile of spilled minis) that appear/disappear via stage flags set by
// story/chapter2.ts. Keeping them in one overlay component avoids touching the House scenes.
import * as THREE from 'three';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, pineappleTexture, signTexture } from '../three/toon';
import { Pineapple, Crown } from '../characters/Pineapple';
import { Lucky } from '../characters/Lucky';
import { Person } from '../characters/People';
import { PineMonster } from '../characters/PineMonster';
import { useGame } from '../store/game';

/* ------------------------------------------------------------------ shared props */

/** A glowing portal (ring + swirling disc). */
function Portal({ amount = 1 }: { amount?: number }) {
  const swirl = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (swirl.current) swirl.current.rotation.z -= dt * 2.2;
    if (ring.current) ring.current.scale.setScalar(THREE.MathUtils.lerp(ring.current.scale.x, amount, 0.1) || 0.001);
    if (ring.current) ring.current.position.y = 1.6 + Math.sin(clock.elapsedTime * 2) * 0.05;
  });
  if (amount <= 0.01) return null;
  return (
    <group ref={ring} position={[0, 1.6, 0]}>
      <Part geo="torus" args={[1.1, 0.18, 8, 28]} color={P.pine} emissive="#ffe14a" emissiveIntensity={1.1} outline={false} />
      <mesh ref={swirl} position={[0, 0, -0.05]}>
        <circleGeometry args={[1.0, 28]} />
        <meshBasicMaterial color="#8a5cff" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, -0.04]}>
        <ringGeometry args={[0.5, 1.0, 28]} />
        <meshBasicMaterial color="#c9a8ff" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** A planet model on a little pedestal (for the museum). */
function PlanetModel({ x, color, ring, s = 1, label }: { x: number; color: string; ring?: boolean; s?: number; label?: string }) {
  const p = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (p.current) p.current.rotation.y = clock.elapsedTime * 0.3 + x; });
  return (
    <group position={[x, 0, -1.4]}>
      {/* pedestal */}
      <Part geo="cyl" args={[0.32, 0.4, 1.1, 10]} color={P.greyDark} position={[0, 0.55, 0]} />
      <Part geo="cyl" args={[0.42, 0.42, 0.1, 10]} color={P.grey} position={[0, 1.12, 0]} />
      <group ref={p} position={[0, 1.7, 0]}>
        <Part geo="ico" args={[0.42 * s, 1]} color={color} />
        {ring && <Part geo="torus" args={[0.62 * s, 0.05, 4, 18]} color="#e8d9a0" rotation={[Math.PI / 2.4, 0, 0.3]} outline={false} />}
      </group>
      {label && (
        <mesh position={[0, 1.12, 0.45]} rotation={[-0.5, 0, 0]}>
          <planeGeometry args={[0.8, 0.22]} />
          <meshBasicMaterial map={signTexture(label, { bg: P.cream, fg: P.ink })} transparent />
        </mesh>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ museum decor */

/** A soft translucent spotlight beam over an exhibit. */
function SpotBeam({ x, z = -1.4, h = 2.4 }: { x: number; z?: number; h?: number }) {
  return (
    <mesh position={[x, 1.7 + h / 2, z]}>
      <coneGeometry args={[0.72, h, 14, 1, true]} />
      <meshBasicMaterial color="#fff6c8" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

/** Velvet-rope stanchion post. */
function Stanchion({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Part geo="cyl" args={[0.09, 0.11, 0.03, 10]} color={P.greyDark} position={[0, 0.02, 0]} outline={false} />
      <Part geo="cyl" args={[0.04, 0.04, 0.72, 8]} color="#c9a24a" position={[0, 0.38, 0]} outline={false} />
      <Part geo="sphere" args={[0.07, 10, 10]} color="#ffd24a" position={[0, 0.76, 0]} outline={false} />
    </group>
  );
}

/** Hanging solar-system mobile (slowly rotating). */
function Mobile({ position }: { position: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.4; });
  return (
    <group position={position}>
      <Part geo="cyl" args={[0.02, 0.02, 1.4, 5]} color={P.greyDark} position={[0, 0.7, 0]} outline={false} />
      <group ref={g}>
        <Part geo="ico" args={[0.3, 1]} color="#ffd24a" emissive="#ffb000" emissiveIntensity={0.5} outline={false} />
        {[0, 1, 2].map((i) => {
          const a = i * 2.1, r = 0.8 + i * 0.28;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <Part geo="cyl" args={[0.012, 0.012, r, 4]} color={P.greyDark} position={[r / 2, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} outline={false} />
              <Part geo="ico" args={[0.1 + i * 0.03, 1]} color={['#7cc4ff', P.coral, '#b48cff'][i]} position={[r, 0, 0]} outline={false} />
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** A model rocket exhibit on a pedestal. */
function RocketExhibit({ x, z = -1.3 }: { x: number; z?: number }) {
  return (
    <group position={[x, 0, z]}>
      <Part geo="cyl" args={[0.34, 0.44, 0.9, 10]} color={P.greyDark} position={[0, 0.45, 0]} />
      <Part geo="cyl" args={[0.46, 0.46, 0.1, 10]} color={P.grey} position={[0, 0.95, 0]} outline={false} />
      <group position={[0, 1.0, 0]}>
        <Part geo="cyl" args={[0.2, 0.24, 0.9, 12]} color={P.cream} position={[0, 0.45, 0]} />
        <Part geo="cone" args={[0.2, 0.42, 12]} color={P.coral} position={[0, 1.1, 0]} outline={false} />
        <Part geo="box" args={[0.46, 0.14, 0.02]} color="#7cc4ff" position={[0, 0.5, 0.2]} outline={false} />
        {[-1, 1].map((sgn) => (
          <Part key={sgn} geo="cone" args={[0.11, 0.3, 4]} color={P.coral} position={[sgn * 0.22, 0.12, 0]} rotation={[0, 0, sgn * 0.5]} outline={false} />
        ))}
        <Part geo="cone" args={[0.12, 0.42, 8]} color="#ffb000" position={[0, -0.28, 0]} rotation={[Math.PI, 0, 0]} emissive="#ff8a00" emissiveIntensity={0.7} outline={false} />
      </group>
    </group>
  );
}

/** A satellite hanging from the ceiling (spins + bobs). */
function Satellite({ position }: { position: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 0.5; g.current.position.y = position[1] + Math.sin(clock.elapsedTime) * 0.1; } });
  return (
    <group ref={g} position={position}>
      <Part geo="cyl" args={[0.02, 0.02, 2.6, 4]} color={P.greyDark} position={[0, 1.4, 0]} outline={false} />
      <Part geo="rbox" args={[0.32, 0.3, 0.42, 0.05]} color={P.grey} />
      {[-1, 1].map((sgn) => (
        <Part key={sgn} geo="box" args={[0.7, 0.02, 0.4]} color="#3a6cff" position={[sgn * 0.56, 0, 0]} outline={false} />
      ))}
      <Part geo="cyl" args={[0.13, 0.13, 0.08, 12]} color={P.cream} position={[0, 0.22, 0.12]} rotation={[Math.PI / 3, 0, 0]} outline={false} />
    </group>
  );
}

/** A space viewport window on the back wall (stars + a ringed planet outside). */
function Viewport({ x, y = 2.7 }: { x: number; y?: number }) {
  return (
    <group position={[x, y, -2.16]}>
      <Part geo="rbox" args={[2.8, 2.0, 0.12, 0.1]} color="#2e356b" />
      <mesh position={[0, 0, 0.08]}><planeGeometry args={[2.4, 1.6]} /><meshBasicMaterial color="#0d1033" /></mesh>
      {Array.from({ length: 12 }).map((_, i) => (
        <Part key={i} geo="octa" args={[0.04, 0]} color="#fff3a0" position={[-1.0 + (i * 0.77) % 2.0, -0.6 + ((i * 1.3) % 3) * 0.5, 0.09]} emissive="#ffe14a" emissiveIntensity={0.9} outline={false} />
      ))}
      <group position={[0.5, 0.2, 0.12]}>
        <Part geo="ico" args={[0.36, 1]} color="#b48cff" outline={false} />
        <Part geo="torus" args={[0.56, 0.05, 4, 18]} color="#e8d9a0" rotation={[Math.PI / 2.4, 0, 0.3]} outline={false} />
      </group>
    </group>
  );
}

/** A low visitor bench. */
function MuseumBench({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Part geo="rbox" args={[1.3, 0.12, 0.5, 0.05]} color={P.lavender} position={[0, 0.4, 0]} />
      {[-0.5, 0.5].map((dx) => (
        <Part key={dx} geo="box" args={[0.12, 0.4, 0.4]} color={P.greyDark} position={[dx, 0.2, 0]} outline={false} />
      ))}
    </group>
  );
}

/* ================================================================== SPACE MUSEUM */

export function Museum() {
  const portal = useGame((s) => (s.stage.portal as number | undefined) ?? 0);
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow>
        <planeGeometry args={[40, 20]} />
        <meshToonMaterial color="#2f3566" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 1]}>
        <planeGeometry args={[13, 7]} />
        <meshToonMaterial color="#3a4178" />
      </mesh>
      {/* glowing inlay ring in the floor centre */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0.2]}>
        <ringGeometry args={[2.1, 2.35, 40]} />
        <meshBasicMaterial color="#6b73c8" transparent opacity={0.8} />
      </mesh>
      {/* side walls to enclose the hall */}
      <Part geo="box" args={[0.4, 7, 14]} color="#1b2048" position={[-10, 3.5, -1]} outline={false} />
      <Part geo="box" args={[0.4, 7, 14]} color="#1b2048" position={[10, 3.5, -1]} outline={false} />
      {/* back wall + sign */}
      <Part geo="box" args={[26, 7, 0.4]} color="#20254f" position={[0, 3.5, -2.4]} outline={false} />
      <group position={[0, 4.9, -2.1]}>
        <Part geo="box" args={[6.4, 1.1, 0.1]} color={P.lavender} />
        <mesh position={[0, 0, 0.07]}><planeGeometry args={[6, 0.8]} /><meshBasicMaterial map={signTexture('SPACE MUSEUM', { bg: P.lavender, fg: '#2a2d55' })} /></mesh>
      </group>
      {/* pennant banners strung along the top */}
      {Array.from({ length: 18 }).map((_, i) => (
        <Part key={'p' + i} geo="cone" args={[0.12, 0.3, 4]} color={i % 2 ? P.pine : P.coral} position={[-8.5 + i, 6.3, -2.0]} rotation={[Math.PI, 0, 0]} outline={false} />
      ))}
      {/* stars on the wall */}
      {Array.from({ length: 26 }).map((_, i) => (
        <Part key={i} geo="octa" args={[0.06 + (i % 3) * 0.03, 0]} color="#fff3a0" position={[-11 + (i * 0.9) % 22, 1 + ((i * 1.7) % 5), -2.2]} emissive="#ffe14a" emissiveIntensity={0.7} outline={false} />
      ))}
      {/* viewports onto space */}
      <Viewport x={-7} />
      <Viewport x={7} />
      {/* hanging exhibits */}
      <Mobile position={[-6.4, 5.4, -1.2]} />
      <Satellite position={[6.2, 5.0, -1.3]} />
      {/* planet exhibits, each under a spotlight + roped off */}
      <SpotBeam x={-4.5} /><SpotBeam x={-2.2} /><SpotBeam x={0} /><SpotBeam x={2.2} />
      <PlanetModel x={-4.5} color="#7cc4ff" s={1.1} label="MEOW" />
      <PlanetModel x={-2.2} color={P.coral} s={0.9} label="WOOF" />
      <PlanetModel x={0} color="#b48cff" ring s={1.0} label="CHIRP" />
      <PlanetModel x={2.2} color={P.pine} s={1.15} label="PINEAPPLE" />
      {[-5.1, -3.3, -1.1, 1.1, 3.1].map((x) => <Stanchion key={x} x={x} z={-0.5} />)}
      {/* a model rocket on the left, benches for visitors */}
      <RocketExhibit x={-7.6} />
      <MuseumBench x={-6.6} z={2.4} />
      <MuseumBench x={6.6} z={2.4} />
      {/* the portal to Planet Pineapple, front-right */}
      <group position={[4.4, 0, -0.6]}><Portal amount={portal} /></group>
    </group>
  );
}

/* ================================================================== PLANET PINEAPPLE */

function PineHill({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, 0, z]}>
      <Part geo="ico" args={[s, 1]} color="#e8b53f" position={[0, s * 0.3, 0]} scale={[1.4, 0.6, 1.4]} />
      <group position={[0, s * 0.5, 0]} scale={s * 0.8}><Pineapple s={0.8} /></group>
    </group>
  );
}

/** A palm tree with a pineapple-textured trunk and a leafy crown. */
function PinePalm({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      {[0, 1, 2].map((i) => (
        <Part key={i} geo="cyl" args={[0.2 - i * 0.025, 0.22 - i * 0.025, 0.85, 8]} color={i % 2 ? P.pineDark : P.pine} map={pineappleTexture()} position={[0, 0.45 + i * 0.78, 0]} />
      ))}
      <group position={[0, 2.6, 0]}>
        {Array.from({ length: 7 }).map((_, i) => {
          const a = (i / 7) * Math.PI * 2;
          return <Part key={i} geo="cone" args={[0.18, 1.1, 4]} color={i % 2 ? P.pineLeaf : P.green} position={[Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4]} rotation={[Math.cos(a) * 0.6, -a, 1.0 + Math.sin(a) * 0.3]} outline={false} />;
        })}
      </group>
      <group position={[0.12, 2.35, 0.1]}><Pineapple s={0.38} /></group>
    </group>
  );
}

/** A floating island carrying pineapples (gently bobs). */
function FloatIsland({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = position[1] + Math.sin(clock.elapsedTime * 1.1 + position[0]) * 0.25; });
  return (
    <group ref={g} position={position} scale={s}>
      <Part geo="cone" args={[1.0, 1.2, 8]} color="#c98a4a" position={[0, -0.6, 0]} rotation={[Math.PI, 0, 0]} outline={false} />
      <Part geo="cyl" args={[1.0, 0.9, 0.4, 10]} color={P.green} position={[0, 0, 0]} />
      <group position={[0, 0.35, 0]}><Pineapple s={0.65} /></group>
      <group position={[0.5, 0.3, 0.2]}><Pineapple s={0.42} /></group>
      <group position={[-0.45, 0.3, -0.2]}><Pineapple s={0.48} /></group>
    </group>
  );
}

/** A pineapple moon in the sky. */
function PineMoon({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.y = clock.elapsedTime * 0.2; });
  return (
    <group ref={g} position={position} scale={s}>
      <Part geo="ico" args={[0.8, 1]} color={P.pine} map={pineappleTexture()} emissive="#ffb000" emissiveIntensity={0.3} outline={false} />
      <group position={[0, 0.9, 0]}><Crown s={1.2} /></group>
    </group>
  );
}

/** A pineapple-tinted cloud that drifts. */
function PineCloud({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.position.x = position[0] + Math.sin(clock.elapsedTime * 0.25 + position[2]) * 0.7; });
  const puffs: [number, number, number, number][] = [[-0.6, 0, 0, 0.5], [0, 0.15, 0, 0.66], [0.6, 0, 0, 0.5], [0.25, -0.1, 0.2, 0.4]];
  return (
    <group ref={g} position={position} scale={s}>
      {puffs.map(([x, y, z, r], i) => <Part key={i} geo="ico" args={[r, 0]} color="#fff0b8" position={[x, y, z]} outline={false} />)}
    </group>
  );
}

/** A distant pineapple temple landmark. */
function PineTemple({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Part geo="box" args={[3, 2.2, 2]} color="#e0a838" position={[0, 1.1, 0]} />
      <Part geo="box" args={[3.4, 0.3, 2.4]} color={P.pineDark} position={[0, 2.3, 0]} outline={false} />
      <Part geo="box" args={[2, 1.2, 1.4]} color="#e8b53f" position={[0, 2.9, 0]} />
      <group position={[0, 4.1, 0]}><Pineapple s={1.4} /></group>
      {[-1.2, -0.4, 0.4, 1.2].map((cx) => (
        <Part key={cx} geo="cyl" args={[0.16, 0.16, 2, 8]} color={P.cream} position={[cx, 1.0, 1.05]} outline={false} />
      ))}
    </group>
  );
}

export function PlanetPineapple() {
  const giant = useGame((s) => (s.stage.giant as number | undefined) ?? 0);
  const portal = useGame((s) => (s.stage.ppPortal as number | undefined) ?? 0);
  const scatter = useMemo(
    () => Array.from({ length: 22 }).map((_, i) => ({ x: (((i * 97) % 28) - 14) * 0.5, z: -0.2 + ((i * 53) % 9) * 0.45, s: 0.4 + ((i * 7) % 5) * 0.12 })),
    [],
  );
  return (
    <group>
      {/* golden ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshToonMaterial color="#ffcf3f" />
      </mesh>
      {/* a distant pineapple temple on the horizon */}
      <PineTemple x={0} z={-9} s={1.3} />
      {/* rolling pineapple hills in the back */}
      <PineHill x={-8} z={-3} s={2.2} />
      <PineHill x={8.5} z={-3.5} s={2.6} />
      <PineHill x={-4} z={-4.5} s={1.6} />
      <PineHill x={4.5} z={-5} s={1.8} />
      {/* palm trees framing the field */}
      <PinePalm x={-6.6} z={1.6} s={1.1} />
      <PinePalm x={6.6} z={1.6} s={1.15} />
      <PinePalm x={-9} z={-1} s={0.95} />
      <PinePalm x={9} z={-1} s={1.0} />
      {/* a pineapple sun */}
      <group position={[0, 8.5, -8]}>
        <Part geo="ico" args={[1.6, 1]} color={P.pine} map={pineappleTexture()} emissive="#ffb000" emissiveIntensity={0.5} />
        <group position={[0, 1.7, 0]}><Crown s={2.2} /></group>
      </group>
      {/* pineapple moons + floating islands + clouds in the sky */}
      <PineMoon position={[-9, 7, -9]} s={1.0} />
      <PineMoon position={[8.5, 8.2, -10]} s={0.75} />
      <FloatIsland position={[-7.5, 5.2, -4]} s={0.9} />
      <FloatIsland position={[7.5, 6.0, -5]} s={1.05} />
      <FloatIsland position={[0, 7.6, -7]} s={0.8} />
      <PineCloud position={[-5, 6.5, -6]} s={1.0} />
      <PineCloud position={[4.5, 7.2, -7]} s={1.2} />
      <PineCloud position={[1, 5.6, -5]} s={0.8} />
      {/* floating sparkles */}
      {Array.from({ length: 14 }).map((_, i) => (
        <Part key={'sp' + i} geo="octa" args={[0.07, 0]} color="#fff3a0" position={[(((i * 89) % 26) - 13) * 0.5, 2.5 + ((i * 41) % 5), -3 - ((i * 7) % 4)]} emissive="#ffe14a" emissiveIntensity={0.9} outline={false} />
      ))}
      {/* scattered pineapples everywhere */}
      {scatter.map((p, i) => (
        <Pineapple key={i} s={p.s} position={[p.x, 0, p.z]} bob />
      ))}
      {/* a pineapple-brick path leading to the home portal */}
      {Array.from({ length: 9 }).map((_, i) => (
        <Part key={'pth' + i} geo="rbox" args={[0.9, 0.06, 0.6, 0.04]} color={i % 2 ? P.pineDark : "#e8b53f"} position={[3.4 - i * 1.05, 0.03, 1.2 - i * 0.08]} outline={false} />
      ))}
      {/* pineapple arches */}
      {[-5.5, 5.5].map((x, i) => (
        <group key={i} position={[x, 0, -1.5]}>
          <Part geo="torus" args={[1.3, 0.22, 6, 18, Math.PI]} color={P.pineDark} position={[0, 1.4, 0]} />
        </group>
      ))}
      {/* the ENORMOUS pineapple (grows in when stage.giant > 0) */}
      {giant > 0.01 && (
        <group position={[0, 0, -1.2]} scale={giant}>
          <Pineapple s={5.5} />
        </group>
      )}
      {/* portal home */}
      <group position={[-5.6, 0, 0.4]}><Portal amount={portal} /></group>
    </group>
  );
}

/* ================================================================== cutscene actors overlay */

/** A picnic basket with a pineapple poking out. */
function PicnicBasket() {
  return (
    <group position={[-4.2, 0, 1.6]} rotation={[0, 0.3, 0]}>
      <Part geo="rbox" args={[0.7, 0.4, 0.5, 0.06]} color="#c98a4a" position={[0, 0.22, 0]} map={undefined} />
      <Part geo="rbox" args={[0.74, 0.12, 0.54, 0.04]} color="#b5793a" position={[0, 0.44, 0]} />
      {/* handle */}
      <Part geo="torus" args={[0.22, 0.03, 4, 12, Math.PI]} color="#b5793a" position={[0, 0.46, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* checkered cloth */}
      <Part geo="box" args={[0.5, 0.02, 0.4]} color="#ff6b6b" position={[0.35, 0.02, 0.2]} outline={false} />
      {/* a pineapple peeking out */}
      <group position={[0, 0.4, 0]}><Pineapple s={0.7} /></group>
    </group>
  );
}

/** A crow that flaps across the sky once (town). */
function Crow() {
  const g = useRef<THREE.Group>(null);
  const wingL = useRef<THREE.Mesh>(null);
  const wingR = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime % 3) / 3; // loop across
    if (g.current) {
      g.current.position.x = -10 + t * 20;
      g.current.position.y = 4.2 + Math.sin(t * Math.PI * 3) * 0.4;
    }
    const flap = Math.sin(clock.elapsedTime * 18) * 0.7;
    if (wingL.current) wingL.current.rotation.z = 0.3 + flap;
    if (wingR.current) wingR.current.rotation.z = -0.3 - flap;
  });
  return (
    <group ref={g} position={[-10, 4.2, 0.5]} scale={0.8}>
      <Part geo="ico" args={[0.18, 0]} color="#2a2a33" />
      <Part geo="cone" args={[0.07, 0.2, 4]} color="#2a2a33" position={[0.2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} outline={false} />
      <mesh ref={wingL} position={[0, 0.05, 0.1]}><boxGeometry args={[0.5, 0.04, 0.22]} /><meshToonMaterial color="#1f1f28" /></mesh>
      <mesh ref={wingR} position={[0, 0.05, -0.1]}><boxGeometry args={[0.5, 0.04, 0.22]} /><meshToonMaterial color="#1f1f28" /></mesh>
    </group>
  );
}

/** A heap of mini pineapples (the "explosion"); `amount` 0..1 scales how many are shown. */
function PineapplePile({ amount }: { amount: number }) {
  const spots = useMemo(
    () =>
      Array.from({ length: 40 }).map((_, i) => ({
        x: (((i * 131) % 70) - 35) * 0.11,
        z: 0.2 + (((i * 71) % 40) - 10) * 0.055,
        y: ((i * 37) % 5) * 0.12,
        s: 0.26 + ((i * 13) % 4) * 0.06,
        r: ((i * 29) % 10) * 0.6,
      })),
    [],
  );
  const n = Math.max(0, Math.min(spots.length, Math.round(amount * spots.length)));
  return (
    <group>
      {spots.slice(0, n).map((p, i) => (
        <Pineapple key={i} s={p.s} position={[p.x, p.y, p.z]} rotation={[0, p.r, p.z * 0.1]} />
      ))}
    </group>
  );
}

/** A tiny pineapple that rolls across the floor (scene 9). */
function TinyRoller() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime % 4) / 4;
    if (g.current) {
      g.current.position.x = -2 + t * 4;
      g.current.rotation.z = -t * 14;
    }
  });
  return (
    <group ref={g} position={[-2, 0.18, 1.7]}>
      <Pineapple s={0.32} />
    </group>
  );
}

export function Chapter2Actors() {
  const scene = useGame((s) => s.progress.scene);
  const owner = useGame((s) => s.stage.ch2owner as string | boolean | undefined);
  const lucky = useGame((s) => !!s.stage.ch2lucky);
  const giantHome = useGame((s) => (s.stage.giantHome as number | undefined) ?? 0);
  const pile = useGame((s) => (s.stage.pile as number | undefined) ?? 0);
  const picnic = useGame((s) => !!s.stage.picnic);
  const crow = useGame((s) => !!s.stage.crow);
  const rolo = useGame((s) => !!s.stage.rolo);
  const george = useGame((s) => !!s.stage.george);
  const tiny = useGame((s) => !!s.stage.tinyP);

  return (
    <group>
      {/* ---- home (living room) cutscene actors ---- */}
      {scene === 'living' && owner === 'desk' && (
        <group position={[-1.9, 0, -1.6]}>
          {/* desk + computer */}
          <Part geo="rbox" args={[1.3, 0.1, 0.7, 0.03]} color={P.wood} position={[0, 0.9, 0]} />
          {[-0.55, 0.55].map((x) => (
            <Part key={x} geo="box" args={[0.08, 0.9, 0.08]} color={P.woodDark} position={[x, 0.45, 0.25]} />
          ))}
          <Part geo="rbox" args={[0.6, 0.42, 0.05, 0.02]} color={P.greyDark} position={[0, 1.3, -0.2]} />
          <mesh position={[0, 1.3, -0.17]}><planeGeometry args={[0.52, 0.34]} /><meshBasicMaterial map={signTexture('🚀 SPACE', { bg: '#1b2550', fg: '#8fd6ff' })} /></mesh>
          <group position={[0.7, 0, 0.6]} rotation={[0, -0.5, 0]}><Person shirt={P.coral} pants="#6c7bd9" mood="idle" /></group>
        </group>
      )}
      {scene === 'living' && owner === 'stand' && (
        <group position={[1.8, 0, -1.4]} rotation={[0, 0.3, 0]}><Person shirt={P.coral} pants="#6c7bd9" mood="talk" /></group>
      )}
      {scene === 'living' && lucky && (
        <group position={[1.4, 0, 0.7]} rotation={[0, -0.4, 0]}><Lucky mood="happy" /></group>
      )}
      {(scene === 'living' || scene === 'museum') && giantHome > 0.01 && (
        <group position={[0, 0, -0.6]} scale={giantHome}><Pineapple s={4.5} /></group>
      )}
      {(scene === 'living' || scene === 'museum') && pile > 0.01 && (
        <group position={[0, 0, 0.4]}><PineapplePile amount={pile} /></group>
      )}
      {scene === 'living' && tiny && <TinyRoller />}

      {/* ---- town cutscene actors ---- */}
      {scene === 'town' && lucky && (
        <group position={[0.9, 0, 1.2]} rotation={[0, -0.3, 0]}><Lucky mood="happy" /></group>
      )}
      {scene === 'town' && picnic && <PicnicBasket />}
      {scene === 'town' && crow && <Crow />}

      {/* ---- museum cutscene actors ---- */}
      {scene === 'museum' && lucky && (
        <group position={[-3.4, 0, 1.2]} rotation={[0, 0.5, 0]}><Lucky mood="excited" /></group>
      )}

      {/* ---- planet pineapple cutscene actors ---- */}
      {scene === 'planetpineapple' && lucky && (
        <group position={[-2.6, 0, 1.4]} rotation={[0, 0.4, 0]}><Lucky mood="excited" /></group>
      )}
      {scene === 'planetpineapple' && rolo && (
        <group position={[3.6, 0, -0.2]} rotation={[0, -0.5, 0]}><PineMonster body={P.pine} mood="idle" shades s={1.05} seed={1} /></group>
      )}
      {scene === 'planetpineapple' && george && (
        <group position={[4.9, 0, 0.3]} rotation={[0, -0.7, 0]}><PineMonster body="#e89a2a" mood="angry" s={1.3} seed={2} /></group>
      )}
    </group>
  );
}
