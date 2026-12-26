// Pineapple monsters — Rolo, George, the pineapple soldiers and the Pineapple Overlord are all
// walking pineapples with arms, legs, big googly eyes and a leafy crown. One component, tuned by props.
import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, pineappleTexture } from '../three/toon';
import { Crown } from './Pineapple';

export type MonMood = 'idle' | 'talk' | 'angry' | 'happy' | 'bow';

export function PineMonster({
  mood = 'idle',
  s = 1,
  body = P.pine,
  shades = false,
  rifle = false,
  seed = 0,
}: {
  mood?: MonMood;
  s?: number;
  body?: string;
  shades?: boolean;
  rifle?: boolean;
  seed?: number;
}) {
  const g = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const st = useRef({ t: seed * 1.7 });
  const tex = pineappleTexture();
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const t = (st.current.t += dt);
    if (torso.current) {
      torso.current.position.y = Math.sin(t * 2.4) * 0.03;
      torso.current.rotation.x = mood === 'angry' ? 0.18 : mood === 'bow' ? 0.3 + Math.abs(Math.sin(t * 3)) * 0.5 : Math.sin(t * 1.5) * 0.02;
      torso.current.rotation.z = (mood === 'angry' ? Math.sin(t * 14) * 0.02 : 0);
    }
    const open = mood === 'talk' ? 0.12 + Math.abs(Math.sin(t * 12)) * 0.16 : mood === 'angry' ? 0.22 : 0.04;
    if (jaw.current) jaw.current.scale.y = 0.4 + open * 4;
    const sway = Math.sin(t * 3) * (mood === 'happy' ? 0.6 : 0.18);
    if (armL.current) armL.current.rotation.z = 0.5 + sway + (mood === 'angry' ? 0.5 : 0);
    if (armR.current) armR.current.rotation.z = -0.5 - sway - (mood === 'angry' ? 0.5 : 0);
  });
  return (
    <group ref={g} scale={s}>
      {/* shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.5, 18]} />
        <meshBasicMaterial color="#6b4a7a" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      {/* legs */}
      {[-0.22, 0.22].map((x) => (
        <group key={x}>
          <Part geo="cyl" args={[0.09, 0.09, 0.34, 7]} color={P.pineDark} position={[x, 0.17, 0]} />
          <Part geo="sphere" args={[0.12, 8, 6]} color={P.pineLeafDark} position={[x, 0.02, 0.07]} scale={[1, 0.6, 1.3]} />
        </group>
      ))}
      <group ref={torso} position={[0, 0.34, 0]}>
        {/* pineapple body */}
        <Part geo="ico" args={[0.52, 1]} color={body} map={tex} position={[0, 0.5, 0]} scale={[1, 1.35, 1]} />
        {/* leafy crown */}
        <group position={[0, 1.2, 0]}><Crown s={1.3} /></group>
        {/* arms */}
        <group ref={armL} position={[-0.42, 0.62, 0]}>
          <Part geo="capsule" args={[0.06, 0.3, 2, 6]} color={P.pineDark} position={[-0.12, -0.1, 0]} rotation={[0, 0, 0.4]} />
          <Part geo="sphere" args={[0.1, 8, 6]} color={P.pineLeaf} position={[-0.26, -0.26, 0]} />
          {rifle && <PineRifle />}
        </group>
        <group ref={armR} position={[0.42, 0.62, 0]}>
          <Part geo="capsule" args={[0.06, 0.3, 2, 6]} color={P.pineDark} position={[0.12, -0.1, 0]} rotation={[0, 0, -0.4]} />
          <Part geo="sphere" args={[0.1, 8, 6]} color={P.pineLeaf} position={[0.26, -0.26, 0]} />
        </group>
        {/* face */}
        <group position={[0, 0.62, 0.46]}>
          {shades ? (
            <group>
              <Part geo="box" args={[0.5, 0.14, 0.04]} color={P.ink} position={[0, 0, 0]} outline={false} />
              <Part geo="box" args={[0.2, 0.16, 0.05]} color="#16131d" position={[-0.13, 0, 0.01]} />
              <Part geo="box" args={[0.2, 0.16, 0.05]} color="#16131d" position={[0.13, 0, 0.01]} />
            </group>
          ) : (
            [1, -1].map((sd) => (
              <group key={sd} position={[sd * 0.15, 0.02, 0]}>
                <Part geo="circle" args={[0.1, 14]} color="#ffffff" position={[0, 0, 0.01]} outline={false} />
                <Part geo="circle" args={[0.055, 12]} color={P.ink} position={[sd * (mood === 'angry' ? 0.02 : 0), -0.01, 0.02]} outline={false} />
                <Part geo="circle" args={[0.02, 8]} color="#ffffff" position={[-sd * 0.02, 0.03, 0.03]} outline={false} />
                {mood === 'angry' && <Part geo="box" args={[0.13, 0.03, 0.02]} color={P.pineLeafDark} position={[0, 0.1, 0.03]} rotation={[0, 0, sd * -0.5]} outline={false} />}
              </group>
            ))
          )}
          {/* mouth */}
          <mesh ref={jaw} position={[0, -0.16, 0.02]}>
            <boxGeometry args={[0.2, 0.06, 0.04]} />
            <meshToonMaterial color="#6b3a2a" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** A little rifle made entirely out of pineapple (Chapter 3 soldiers). */
function PineRifle() {
  return (
    <group position={[-0.3, -0.32, 0.08]} rotation={[0, 0, -0.3]}>
      <Part geo="box" args={[0.4, 0.07, 0.07]} color={P.pineDark} />
      <Part geo="box" args={[0.1, 0.14, 0.07]} color={P.pineLeafDark} position={[-0.14, -0.08, 0]} rotation={[0, 0, 0.4]} />
      <Part geo="cone" args={[0.04, 0.1, 5]} color={P.pine} position={[0.24, 0, 0]} rotation={[0, 0, -Math.PI / 2]} outline={false} />
    </group>
  );
}
