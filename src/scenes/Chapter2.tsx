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
      {/* back wall + sign */}
      <Part geo="box" args={[26, 7, 0.4]} color="#20254f" position={[0, 3.5, -2.4]} outline={false} />
      <group position={[0, 4.6, -2.1]}>
        <Part geo="box" args={[6.4, 1.1, 0.1]} color={P.lavender} />
        <mesh position={[0, 0, 0.07]}><planeGeometry args={[6, 0.8]} /><meshBasicMaterial map={signTexture('SPACE MUSEUM', { bg: P.lavender, fg: '#2a2d55' })} /></mesh>
      </group>
      {/* stars on the wall */}
      {Array.from({ length: 26 }).map((_, i) => (
        <Part key={i} geo="octa" args={[0.06 + (i % 3) * 0.03, 0]} color="#fff3a0" position={[-11 + (i * 0.9) % 22, 1 + ((i * 1.7) % 5), -2.2]} emissive="#ffe14a" emissiveIntensity={0.7} outline={false} />
      ))}
      {/* planet exhibits */}
      <PlanetModel x={-4.5} color="#7cc4ff" s={1.1} label="MEOW" />
      <PlanetModel x={-2.2} color={P.coral} s={0.9} label="WOOF" />
      <PlanetModel x={0} color="#b48cff" ring s={1.0} label="CHIRP" />
      <PlanetModel x={2.2} color={P.pine} s={1.15} label="PINEAPPLE" />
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
      {/* rolling pineapple hills in the back */}
      <PineHill x={-8} z={-3} s={2.2} />
      <PineHill x={8.5} z={-3.5} s={2.6} />
      <PineHill x={-4} z={-4.5} s={1.6} />
      <PineHill x={4.5} z={-5} s={1.8} />
      {/* a pineapple sun */}
      <group position={[0, 8.5, -8]}>
        <Part geo="ico" args={[1.6, 1]} color={P.pine} map={pineappleTexture()} emissive="#ffb000" emissiveIntensity={0.5} />
        <group position={[0, 1.7, 0]}><Crown s={2.2} /></group>
      </group>
      {/* scattered pineapples everywhere */}
      {scatter.map((p, i) => (
        <Pineapple key={i} s={p.s} position={[p.x, 0, p.z]} bob />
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
        <group position={[-3.2, 0, -1.9]}>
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
