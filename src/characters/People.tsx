// The owner, the contest host and the (enormous) Pineapple God, plus fruit outfits for the contest cats.
import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, pineappleTexture } from '../three/toon';
import { Crown, Pineapple } from './Pineapple';

export type PersonMood = 'idle' | 'talk' | 'wave' | 'happy' | 'clap' | 'pet';

/** A chunky, friendly low-poly human. */
export function Person({ shirt = P.coral, pants = '#6c7bd9', skin = '#f4c7a1', hair = '#6b3f2a', mood = 'idle', speed = 0, apron = false, hatColor, scale = 1 }: { shirt?: string; pants?: string; skin?: string; hair?: string; mood?: PersonMood; speed?: number; apron?: boolean; hatColor?: string; scale?: number }) {
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  const st = useRef({ t: Math.random() * 5, ph: 0 });
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const s = st.current;
    s.t += dt;
    const walking = speed > 0.05;
    if (walking) s.ph += dt * (5 + speed * 2);
    const sw = walking ? Math.sin(s.ph) * 0.5 : 0;
    if (armL.current) armL.current.rotation.x = mood === 'clap' ? -1.2 : sw;
    if (armR.current) {
      armR.current.rotation.x = mood === 'wave' ? -2.6 : mood === 'clap' ? -1.2 : mood === 'pet' ? -1.0 + Math.sin(s.t * 5) * 0.25 : -sw;
      armR.current.rotation.z = mood === 'wave' ? Math.sin(s.t * 8) * 0.4 : mood === 'clap' ? 0.5 + Math.abs(Math.sin(s.t * 10)) * 0.3 : 0;
    }
    if (armL.current && mood === 'clap') armL.current.rotation.z = -0.5 - Math.abs(Math.sin(s.t * 10)) * 0.3;
    else if (armL.current) armL.current.rotation.z = 0;
    legs.current.forEach((l, i) => l && (l.rotation.x = walking ? Math.sin(s.ph + i * Math.PI) * 0.5 : 0));
    if (body.current) body.current.position.y = (walking ? Math.abs(Math.sin(s.ph)) * 0.04 : Math.sin(s.t * 2) * 0.01) + (mood === 'happy' ? Math.abs(Math.sin(s.t * 7)) * 0.06 : 0);
    if (head.current) head.current.rotation.z = mood === 'talk' ? Math.sin(s.t * 3) * 0.06 : mood === 'pet' ? 0.15 : 0;
    if (mouth.current) mouth.current.scale.y = mood === 'talk' ? 0.4 + Math.abs(Math.sin(s.t * 12)) : mood === 'happy' || mood === 'clap' ? 1.2 : 0.4;
  });
  return (
    <group scale={scale}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.45, 18]} />
        <meshBasicMaterial color="#6b4a7a" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <group ref={body}>
        {[0.13, -0.13].map((x, i) => (
          <group key={i} ref={(r) => (legs.current[i] = r)} position={[x, 0.85, 0]}>
            <Part geo="cyl" args={[0.11, 0.09, 0.8, 6]} color={pants} position={[0, -0.4, 0]} />
            <Part geo="rbox" args={[0.2, 0.12, 0.3, 0.04]} color="#5b4a63" position={[0, -0.8, 0.05]} />
          </group>
        ))}
        {/* tapered, friendly torso */}
        <Part geo="cyl" args={[0.3, 0.27, 0.66, 12]} color={shirt} position={[0, 1.22, 0]} scale={[1, 1, 0.74]} />
        {/* rounded shoulders */}
        <Part geo="sphere" args={[0.16, 9, 7]} color={shirt} position={[0, 1.5, 0]} scale={[2, 0.75, 1.05]} />
        {/* neck */}
        <Part geo="cyl" args={[0.1, 0.11, 0.16, 8]} color={skin} position={[0, 1.64, 0]} />
        {apron && <Part geo="rbox" args={[0.44, 0.58, 0.04, 0.06]} color={P.pine} map={pineappleTexture()} position={[0, 1.14, 0.2]} />}
        <group ref={armL} position={[0.33, 1.5, 0]}>
          <Part geo="sphere" args={[0.1, 8, 6]} color={shirt} position={[0, -0.02, 0]} />
          <Part geo="cyl" args={[0.075, 0.07, 0.56, 8]} color={shirt} position={[0, -0.32, 0]} />
          <Part geo="sphere" args={[0.085, 8, 6]} color={skin} position={[0, -0.64, 0]} />
        </group>
        <group ref={armR} position={[-0.33, 1.5, 0]}>
          <Part geo="sphere" args={[0.1, 8, 6]} color={shirt} position={[0, -0.02, 0]} />
          <Part geo="cyl" args={[0.075, 0.07, 0.56, 8]} color={shirt} position={[0, -0.32, 0]} />
          <Part geo="sphere" args={[0.085, 8, 6]} color={skin} position={[0, -0.64, 0]} />
        </group>
        <group ref={head} position={[0, 1.86, 0]}>
          <Part geo="ico" args={[0.28, 1]} color={skin} />
          <Part geo="ico" args={[0.3, 1]} color={hair} position={[0, 0.1, -0.05]} scale={[1.02, 0.75, 0.95]} />
          {[1, -1].map((sd) => (
            <Part key={sd} geo="sphere" args={[0.04, 6, 4]} color={P.ink} position={[sd * 0.1, 0.0, 0.25]} outline={false} />
          ))}
          <Part geo="circle" args={[0.035, 10]} color="#ff9fb0" position={[0.17, -0.07, 0.22]} rotation={[0, 0.6, 0]} outline={false} />
          <Part geo="circle" args={[0.035, 10]} color="#ff9fb0" position={[-0.17, -0.07, 0.22]} rotation={[0, -0.6, 0]} outline={false} />
          <mesh ref={mouth} position={[0, -0.1, 0.265]}>
            <circleGeometry args={[0.045, 10, Math.PI, Math.PI]} />
            <meshBasicMaterial color="#8a3a4a" />
          </mesh>
          {hatColor && (
            <group position={[0, 0.27, 0]}>
              <Part geo="cyl" args={[0.38, 0.38, 0.04, 12]} color={hatColor} />
              <Part geo="cyl" args={[0.22, 0.24, 0.3, 10]} color={hatColor} position={[0, 0.16, 0]} />
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

/** The giant, glowing, benevolent Pineapple God of Pineapple Paradise. */
export function PineappleGod({ glow = 1 }: { glow?: number }) {
  const g = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) {
      g.current.position.y = Math.sin(t * 1.2) * 0.25;
      g.current.rotation.y = Math.sin(t * 0.4) * 0.12;
    }
    if (halo.current) halo.current.rotation.z = t * 0.5;
  });
  return (
    <group ref={g}>
      <Part geo="ico" args={[2.2, 1]} color={P.pine} map={pineappleTexture()} position={[0, 3, 0]} scale={[1, 1.3, 1]} emissive="#ffb000" emissiveIntensity={0.25 * glow} />
      <group position={[0, 5.9, 0]}>
        <Crown s={4.2} n={9} />
      </group>
      <group ref={halo} position={[0, 9.2, -0.5]}>
        <Part geo="torus" args={[1.3, 0.12, 6, 24]} color="#fff3a0" emissive="#ffe14a" emissiveIntensity={1.2 * glow} outline={false} />
      </group>
      {/* serene face */}
      <group position={[0, 3.4, 2.05]}>
        {[1, -1].map((sd) => (
          <group key={sd} position={[sd * 0.65, 0.3, 0]}>
            <Part geo="torus" args={[0.22, 0.06, 4, 10, Math.PI]} color={P.ink} outline={false} />
          </group>
        ))}
        <Part geo="torus" args={[0.35, 0.07, 4, 12, Math.PI]} color={P.ink} position={[0, -0.45, 0]} rotation={[0, 0, Math.PI]} outline={false} />
        <Part geo="circle" args={[0.2, 12]} color="#ff9f6b" position={[1.05, -0.2, -0.1]} rotation={[0, 0.4, 0]} outline={false} />
        <Part geo="circle" args={[0.2, 12]} color="#ff9f6b" position={[-1.05, -0.2, -0.1]} rotation={[0, -0.4, 0]} outline={false} />
      </group>
      {/* little arms raised in blessing */}
      {[1, -1].map((sd) => (
        <group key={sd} position={[sd * 2.1, 3.2, 0]} rotation={[0, 0, sd * -0.9]}>
          <Part geo="cyl" args={[0.22, 0.18, 1.6, 6]} color={P.pineDark} position={[0, 0.8, 0]} />
          <Part geo="sphere" args={[0.3, 7, 5]} color={P.pine} position={[0, 1.7, 0]} />
        </group>
      ))}
    </group>
  );
}

/* ---------- Fruit outfits (head + body pieces), sized for the cat rig's head/chest bones ---------- */

export type Fruit = 'cherry' | 'apple' | 'banana' | 'watermelon';

export function FruitHat({ fruit }: { fruit: Fruit }) {
  switch (fruit) {
    case 'cherry':
      return (
        <group position={[0, 0.05, 0]}>
          <Part geo="sphere" args={[0.1, 8, 6]} color="#e8294a" position={[0.08, 0.06, 0]} />
          <Part geo="sphere" args={[0.1, 8, 6]} color="#d81f44" position={[-0.08, 0.04, 0.02]} />
          <Part geo="cyl" args={[0.012, 0.012, 0.3, 4]} color={P.pineLeafDark} position={[0.04, 0.26, 0]} rotation={[0, 0, -0.35]} />
          <Part geo="cyl" args={[0.012, 0.012, 0.3, 4]} color={P.pineLeafDark} position={[-0.04, 0.25, 0]} rotation={[0, 0, 0.35]} />
          <Part geo="cone" args={[0.06, 0.16, 4]} color={P.pineLeaf} position={[0.1, 0.4, 0]} rotation={[0, 0, -1.2]} />
        </group>
      );
    case 'apple':
      return (
        <group position={[0, 0.06, 0]}>
          <Part geo="ico" args={[0.17, 1]} color="#ff5a4e" scale={[1.1, 0.85, 1.1]} />
          <Part geo="cyl" args={[0.015, 0.02, 0.12, 4]} color={P.woodDark} position={[0, 0.17, 0]} />
          <Part geo="cone" args={[0.06, 0.14, 4]} color={P.pineLeaf} position={[0.07, 0.19, 0]} rotation={[0, 0, -1.1]} />
        </group>
      );
    case 'banana':
      return (
        <group position={[0, 0.06, 0]} rotation={[0, 0, 0.2]}>
          {[-1, 0, 1].map((k) => (
            <Part key={k} geo="capsule" args={[0.045, 0.28, 2, 6]} color="#ffe14a" position={[k * 0.08, 0.06, 0]} rotation={[0, 0, k * 0.4 + Math.PI / 2 - 0.2]} />
          ))}
          <Part geo="cyl" args={[0.03, 0.03, 0.07, 5]} color="#7a5a2a" position={[0, 0.18, 0]} />
        </group>
      );
    case 'watermelon':
      return (
        <group position={[0, 0.04, 0]} rotation={[0, 0, 0]}>
          <Part geo="cyl" args={[0.2, 0.2, 0.06, 12, 1, 0, 0, Math.PI]} color="#ff5d73" rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} />
          <Part geo="torus" args={[0.2, 0.03, 4, 12, Math.PI]} color="#3fae4f" position={[0, 0.02, 0]} />
          {[-0.08, 0, 0.08].map((x) => (
            <Part key={x} geo="sphere" args={[0.015, 4, 3]} color={P.ink} position={[x, 0.08, 0.035]} outline={false} />
          ))}
        </group>
      );
  }
}

/** Body piece: a little fruity cape/tutu worn around the chest. */
export function FruitOutfit({ fruit }: { fruit: Fruit }) {
  const color = fruit === 'cherry' ? '#e8294a' : fruit === 'apple' ? '#ff5a4e' : fruit === 'banana' ? '#ffe14a' : '#3fae4f';
  const trim = fruit === 'cherry' ? '#ffd1dc' : fruit === 'apple' ? '#7fd17f' : fruit === 'banana' ? '#a8792a' : '#ff5d73';
  return (
    <group position={[0, 0.02, 0.01]}>
      <Part geo="torus" args={[0.12, 0.035, 5, 14]} color={color} rotation={[Math.PI / 2 + 0.5, 0, 0]} />
      <Part geo="torus" args={[0.15, 0.02, 4, 14]} color={trim} rotation={[Math.PI / 2 + 0.5, 0, 0]} position={[0, -0.02, -0.01]} />
    </group>
  );
}

/** The trophy box for the mysterious prize. */
export function PrizeBox({ open = 0 }: { open?: number }) {
  return (
    <group>
      <Part geo="rbox" args={[0.6, 0.45, 0.6, 0.05]} color={P.lavender} position={[0, 0.225, 0]} />
      <Part geo="box" args={[0.12, 0.47, 0.62]} color={P.pine} position={[0, 0.225, 0]} outline={false} />
      <group position={[0, 0.47 + open * 0.4, 0]} rotation={[open * -0.6, 0, 0]}>
        <Part geo="rbox" args={[0.66, 0.12, 0.66, 0.04]} color={P.lilac} />
        <Part geo="box" args={[0.12, 0.14, 0.68]} color={P.pine} outline={false} />
      </group>
      {open > 0.5 && <Pineapple s={0.5} position={[0, 0.3 + open * 0.3, 0]} bob />}
      <Part geo="octa" args={[0.08, 0]} color="#ffffff" position={[0.25, 0.9, 0.2]} emissive="#ffffff" emissiveIntensity={0.6} outline={false} />
    </group>
  );
}
