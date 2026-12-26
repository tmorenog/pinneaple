// Lucky: a friendly, floppy-eared golden dog with a (much hated) pineapple tie.
import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, pineappleTexture } from '../three/toon';

export type DogMood = 'idle' | 'happy' | 'talk' | 'pant' | 'grumpy' | 'excited';

export function Lucky({ mood = 'idle', speed = 0, tie = true }: { mood?: DogMood; speed?: number; tie?: boolean }) {
  const tail = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Mesh>(null);
  const ears = useRef<(THREE.Group | null)[]>([]);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const st = useRef({ t: 0, ph: 0 });
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const s = st.current;
    s.t += dt;
    const walking = speed > 0.05;
    if (walking) s.ph += dt * (6 + speed * 3);
    const wag = mood === 'grumpy' ? 4 : mood === 'excited' || mood === 'happy' ? 22 : 12;
    if (tail.current) {
      tail.current.rotation.y = Math.sin(s.t * wag) * (mood === 'grumpy' ? 0.15 : 0.6);
      tail.current.rotation.x = mood === 'grumpy' ? 0.3 : -0.6;
    }
    const bounce = mood === 'excited' ? Math.abs(Math.sin(s.t * 9)) * 0.12 : 0;
    if (body.current) body.current.position.y = 0.5 + (walking ? Math.abs(Math.sin(s.ph)) * 0.04 : Math.sin(s.t * (mood === 'pant' ? 10 : 2)) * 0.01) + bounce;
    if (head.current) {
      head.current.rotation.z = mood === 'happy' || mood === 'excited' ? Math.sin(s.t * 3) * 0.15 : mood === 'grumpy' ? -0.12 : 0;
      head.current.rotation.x = mood === 'grumpy' ? 0.2 : -0.05;
    }
    const open = mood === 'talk' ? 0.2 + Math.abs(Math.sin(s.t * 13)) * 0.35 : mood === 'pant' || mood === 'excited' || mood === 'happy' ? 0.35 + Math.sin(s.t * 12) * 0.1 : 0.05;
    if (jaw.current) jaw.current.rotation.x = open;
    if (tongue.current) tongue.current.visible = mood === 'pant' || mood === 'excited' || mood === 'happy';
    ears.current.forEach((e, i) => e && (e.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(s.t * 4 + i) * 0.05 + (mood === 'grumpy' ? 0.35 : 0) + bounce)));
    legs.current.forEach((l, i) => l && (l.rotation.x = walking ? Math.sin(s.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : 0));
  });
  const legP: [number, number, number][] = [[0.15, 0, 0.26], [-0.15, 0, 0.26], [0.15, 0, -0.26], [-0.15, 0, -0.26]];
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.5, 18]} />
        <meshBasicMaterial color="#6b4a7a" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <group ref={body} position={[0, 0.5, 0]}>
        <Part geo="capsule" args={[0.22, 0.42, 3, 8]} color={P.dog} rotation={[Math.PI / 2, 0, 0]} />
        <Part geo="ico" args={[0.17, 1]} color={P.cream} position={[0, -0.04, 0.28]} scale={[1, 1, 0.6]} />
        {legP.map((p, i) => (
          <group key={i} ref={(r) => (legs.current[i] = r)} position={p}>
            <Part geo="cyl" args={[0.07, 0.06, 0.36, 6]} color={P.dog} position={[0, -0.22, 0]} />
            <Part geo="sphere" args={[0.085, 7, 5]} color={P.cream} position={[0, -0.42, 0.03]} scale={[1, 0.7, 1.25]} />
          </group>
        ))}
        <group ref={tail} position={[0, 0.12, -0.42]}>
          <Part geo="cone" args={[0.06, 0.38, 6]} color={P.dog} position={[0, 0, -0.17]} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
        {tie && (
          <group position={[0, 0.06, 0.4]} rotation={[0.25, 0, 0]}>
            <Part geo="box" args={[0.1, 0.07, 0.05]} color={P.pineDark} position={[0, 0.06, 0]} />
            <Part geo="ico" args={[0.075, 0]} color={P.pine} map={pineappleTexture()} position={[0, -0.07, 0.01]} scale={[0.9, 1.5, 0.45]} />
            <Part geo="cone" args={[0.04, 0.08, 4]} color={P.pineLeaf} position={[0, 0.12, 0.01]} thick={1} />
          </group>
        )}
        <group ref={head} position={[0, 0.3, 0.38]}>
          <Part geo="ico" args={[0.22, 1]} color={P.dog} scale={[1.05, 1, 1]} />
          <Part geo="ico" args={[0.12, 1]} color={P.cream} position={[0, -0.06, 0.18]} scale={[1.1, 0.75, 1]} />
          <Part geo="sphere" args={[0.05, 8, 6]} color={P.ink} position={[0, -0.02, 0.3]} scale={[1.2, 0.85, 1]} />
          {[1, -1].map((sd) => (
            <group key={sd} position={[sd * 0.085, 0.06, 0.18]}>
              <Part geo="circle" args={[0.05, 14]} color="#ffffff" position={[0, 0, 0.012]} rotation={[0, sd * 0.3, 0]} outline={false} />
              <Part geo="circle" args={[0.034, 12]} color={P.ink} position={[sd * 0.004, -0.004, 0.02]} rotation={[0, sd * 0.3, 0]} outline={false} />
              <Part geo="circle" args={[0.012, 8]} color="#ffffff" position={[-sd * 0.01, 0.012, 0.026]} rotation={[0, sd * 0.3, 0]} outline={false} />
            </group>
          ))}
          <group ref={jaw} position={[0, -0.12, 0.12]}>
            <Part geo="ico" args={[0.08, 0]} color={P.cream} position={[0, -0.02, 0.06]} scale={[1.1, 0.5, 1]} />
            <mesh ref={tongue} position={[0, -0.05, 0.14]} rotation={[0.5, 0, 0]}>
              <capsuleGeometry args={[0.035, 0.06, 2, 6]} />
              <meshToonMaterial color="#ff7a9a" />
            </mesh>
          </group>
          {[1, -1].map((sd, i) => (
            <group key={sd} ref={(r) => (ears.current[i] = r)} position={[sd * 0.18, 0.1, -0.02]}>
              <Part geo="capsule" args={[0.06, 0.18, 2, 6]} color={P.dogDark} position={[sd * 0.04, -0.12, 0]} scale={[1, 1, 0.45]} />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
