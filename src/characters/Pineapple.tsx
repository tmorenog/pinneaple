// The humble pineapple: low-poly body with a criss-cross skin and a spiky leaf crown.
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { Part } from '../three/prims';
import { P, pineappleTexture } from '../three/toon';

export function Crown({ s = 1, n = 7, color = P.pineLeaf, dark = P.pineLeafDark }: { s?: number; n?: number; color?: string; dark?: string }) {
  const leaves = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const tilt = 0.45 + (i % 2) * 0.2;
    leaves.push(
      <group key={i} rotation={[0, a, 0]}>
        <Part geo="cone" args={[0.09 * s, 0.5 * s * (i % 2 ? 0.8 : 1), 4]} color={i % 2 ? dark : color} position={[0.06 * s, 0.2 * s, 0]} rotation={[0, 0, -tilt]} thick={1.2} />
      </group>,
    );
  }
  leaves.push(<Part key="c" geo="cone" args={[0.08 * s, 0.6 * s, 4]} color={color} position={[0, 0.28 * s, 0]} thick={1.2} />);
  return <group>{leaves}</group>;
}

export function Pineapple({ s = 1, position, rotation, bob = false, face = false }: { s?: number; position?: [number, number, number]; rotation?: [number, number, number]; bob?: boolean; face?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (bob && g.current) g.current.position.y = (position?.[1] ?? 0) + Math.sin(clock.elapsedTime * 2 + (position?.[0] ?? 0)) * 0.05 * s;
  });
  return (
    <group ref={g} position={position} rotation={rotation}>
      <Part geo="ico" args={[0.3 * s, 1]} color={P.pine} map={pineappleTexture()} position={[0, 0.34 * s, 0]} scale={[1, 1.28, 1]} />
      <group position={[0, 0.66 * s, 0]}>
        <Crown s={s} />
      </group>
      {face && (
        <group position={[0, 0.4 * s, 0.27 * s]}>
          <Part geo="sphere" args={[0.035 * s, 6, 4]} color={P.ink} position={[-0.08 * s, 0.04 * s, 0]} outline={false} />
          <Part geo="sphere" args={[0.035 * s, 6, 4]} color={P.ink} position={[0.08 * s, 0.04 * s, 0]} outline={false} />
          <Part geo="torus" args={[0.05 * s, 0.012 * s, 4, 8, Math.PI]} color={P.ink} position={[0, -0.03 * s, 0]} rotation={[0, 0, Math.PI]} outline={false} />
        </group>
      )}
    </group>
  );
}

/** A tiny collectible pineapple that spins and glints. */
export function MiniPineapple({ position, found }: { position: [number, number, number]; found?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) {
      g.current.rotation.y = clock.elapsedTime * 1.5;
      g.current.position.y = position[1] + Math.sin(clock.elapsedTime * 3) * 0.03;
    }
  });
  if (found) return null;
  return (
    <group ref={g} position={position}>
      <Pineapple s={0.32} />
    </group>
  );
}
