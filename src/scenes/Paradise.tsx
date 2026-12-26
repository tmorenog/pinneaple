// Pineapple Paradise: a golden dreamworld of floating islands, giant pineapples and palms,
// presided over by the enormous Pineapple God. The player cat is hidden here (handled in World);
// this is a cutscene stage framed on the God.
import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P } from '../three/toon';
import { Pineapple, Crown } from '../characters/Pineapple';
import { PineappleGod } from '../characters/People';

function Palm({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + position[0]) * 0.05;
  });
  return (
    <group position={position} scale={s}>
      <Part geo="cyl" args={[0.14, 0.2, 2.4, 7]} color={P.woodDark} position={[0, 1.2, 0]} rotation={[0, 0, 0.08]} />
      <group ref={g} position={[0, 2.4, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Part key={i} geo="cone" args={[0.3, 1.5, 4]} color={i % 2 ? P.pineLeaf : P.pineLeafDark} position={[0, 0.1, 0]} rotation={[0.9, (i / 6) * Math.PI * 2, 0]} thick={1.2} />
        ))}
        <group position={[0, -0.1, 0]} scale={0.6}><Pineapple s={0.6} /></group>
      </group>
    </group>
  );
}

function FloatingIsle({ position, s = 1, delay = 0 }: { position: [number, number, number]; s?: number; delay?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.7 + delay) * 0.3;
  });
  return (
    <group ref={g} position={position} scale={s}>
      <Part geo="cyl" args={[1.1, 0.4, 0.6, 9]} color={P.pineLeaf} position={[0, 0, 0]} />
      <Part geo="cone" args={[0.9, 1.4, 9]} color="#c98a4a" position={[0, -0.8, 0]} />
      <group position={[0, 0.5, 0]} scale={0.8}><Pineapple s={0.8} bob /></group>
    </group>
  );
}

export function Paradise() {
  return (
    <group>
      {/* warm gradient ground / clouds */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshToonMaterial color="#ffd86b" />
      </mesh>
      {/* a soft cloud floor around the center */}
      {[[-4, 0.1, 2], [4, 0.1, 2.5], [-6, 0.2, -2], [6, 0.1, -1], [0, 0.05, 4]].map((p, i) => (
        <Part key={i} geo="ico" args={[1.4 + (i % 2) * 0.4, 1]} color="#fff6d8" position={p as [number, number, number]} scale={[1.6, 0.5, 1.4]} outline={false} opacity={0.9} />
      ))}

      {/* the god, centered and towering */}
      <group position={[0, 0.5, -1]}>
        <PineappleGod />
      </group>

      {/* glowing rays behind the god */}
      {Array.from({ length: 10 }).map((_, i) => (
        <Part key={i} geo="box" args={[0.3, 9, 0.05]} color="#fff3a0" position={[Math.sin((i / 10) * Math.PI * 2) * 0.1, 5, -4]} rotation={[0, 0, (i / 10) * Math.PI * 2]} outline={false} opacity={0.25} emissive="#ffe14a" emissiveIntensity={0.6} />
      ))}

      {/* palms + floating isles frame the scene */}
      <Palm position={[-6.5, 0, 1]} s={1.3} />
      <Palm position={[6.5, 0, 0]} s={1.5} />
      <Palm position={[-4.5, 0, -3]} s={1.0} />
      <Palm position={[4.8, 0, -3.5]} s={1.1} />
      <FloatingIsle position={[-7.5, 5, -3]} s={0.8} delay={0} />
      <FloatingIsle position={[7.8, 6, -4]} s={0.9} delay={1.5} />
      <FloatingIsle position={[-5, 7.5, -6]} s={0.6} delay={3} />

      {/* a little altar of pineapples at the god's feet */}
      <group position={[0, 0, 3]}>
        {[-1.2, -0.4, 0.4, 1.2].map((x, i) => (
          <group key={i} position={[x, 0, Math.abs(x) * 0.2]}>
            <Pineapple s={0.5 + (i % 2) * 0.1} bob />
          </group>
        ))}
        <group position={[0, 0.4, 0.6]} scale={1.2}><Crown s={1} /></group>
      </group>
    </group>
  );
}
