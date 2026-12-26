// Lucky: a detailed Shiba Inu — red/orange coat with cream "urajiro" markings, pricked
// triangular ears, a fox-like muzzle and a tightly curled tail. Still wears the much-hated
// pineapple tie. Props (mood, speed, tie) and moods are unchanged so every caller still works.
import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, pineappleTexture } from '../three/toon';

export type DogMood = 'idle' | 'happy' | 'talk' | 'pant' | 'grumpy' | 'excited';

// Shiba palette
const RED = '#dd7f33';
const RED_DARK = '#b5641f';
const CREAM = '#f8ecd6';

export function Lucky({ mood = 'idle', speed = 0, tie = true }: { mood?: DogMood; speed?: number; tie?: boolean }) {
  const tail = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Mesh>(null);
  const ears = useRef<(THREE.Group | null)[]>([]);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const st = useRef({ t: Math.random() * 3, ph: 0 });
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const s = st.current;
    s.t += dt;
    const walking = speed > 0.05;
    if (walking) s.ph += dt * (6 + speed * 3);
    const wag = mood === 'grumpy' ? 3 : mood === 'excited' || mood === 'happy' ? 20 : 10;
    if (tail.current) {
      // curled tail swishes side to side
      tail.current.rotation.y = Math.sin(s.t * wag) * (mood === 'grumpy' ? 0.1 : 0.45);
      tail.current.rotation.z = mood === 'grumpy' ? -0.2 : 0.1 + Math.sin(s.t * wag) * 0.08;
    }
    const bounce = mood === 'excited' ? Math.abs(Math.sin(s.t * 9)) * 0.12 : 0;
    if (body.current) body.current.position.y = 0.5 + (walking ? Math.abs(Math.sin(s.ph)) * 0.04 : Math.sin(s.t * (mood === 'pant' ? 10 : 2)) * 0.01) + bounce;
    if (head.current) {
      head.current.rotation.z = mood === 'happy' || mood === 'excited' ? Math.sin(s.t * 3) * 0.14 : mood === 'grumpy' ? -0.1 : Math.sin(s.t * 1.5) * 0.03;
      head.current.rotation.x = mood === 'grumpy' ? 0.18 : -0.04;
    }
    const open = mood === 'talk' ? 0.18 + Math.abs(Math.sin(s.t * 13)) * 0.3 : mood === 'pant' || mood === 'excited' || mood === 'happy' ? 0.3 + Math.sin(s.t * 12) * 0.1 : 0.04;
    if (jaw.current) jaw.current.rotation.x = open;
    if (tongue.current) tongue.current.visible = mood === 'pant' || mood === 'excited' || mood === 'happy';
    // erect ears: swivel/twitch rather than flop
    ears.current.forEach((e, i) => e && (e.rotation.z = (i ? 1 : -1) * (0.12 + Math.sin(s.t * 4 + i) * 0.05 + (mood === 'grumpy' ? -0.28 : 0))));
  });
  const legP: [number, number, number][] = [[0.15, 0, 0.24], [-0.15, 0, 0.24], [0.15, 0, -0.24], [-0.15, 0, -0.24]];
  return (
    <group>
      {/* soft shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.52, 20]} />
        <meshBasicMaterial color="#6b4a7a" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <group ref={body} position={[0, 0.5, 0]}>
        {/* torso (red) with a slightly darker saddle on top */}
        <Part geo="capsule" args={[0.23, 0.44, 3, 10]} color={RED} rotation={[Math.PI / 2, 0, 0]} />
        <Part geo="capsule" args={[0.225, 0.3, 3, 8]} color={RED_DARK} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, -0.02]} scale={[1, 1, 1]} outline={false} />
        {/* cream belly + chest ruff (urajiro) */}
        <Part geo="ico" args={[0.18, 1]} color={CREAM} position={[0, -0.08, 0.26]} scale={[1, 0.9, 0.7]} />
        <Part geo="ico" args={[0.16, 1]} color={CREAM} position={[0, -0.14, 0.02]} scale={[1.1, 0.7, 1.3]} outline={false} />
        {/* fluffy chest tufts */}
        {[-0.08, 0, 0.08].map((x, i) => (
          <Part key={i} geo="cone" args={[0.07, 0.14, 5]} color={CREAM} position={[x, -0.02, 0.34]} rotation={[0.9, 0, x * 2]} outline={false} />
        ))}
        {/* legs with cream socks */}
        {legP.map((p, i) => (
          <group key={i} ref={(r) => (legs.current[i] = r)} position={p}>
            <Part geo="cyl" args={[0.075, 0.062, 0.34, 7]} color={RED} position={[0, -0.2, 0]} />
            <Part geo="cyl" args={[0.066, 0.07, 0.14, 7]} color={CREAM} position={[0, -0.36, 0]} outline={false} />
            <Part geo="sphere" args={[0.085, 8, 6]} color={CREAM} position={[0, -0.42, 0.03]} scale={[1, 0.7, 1.25]} />
          </group>
        ))}
        {/* tightly curled tail (segments arcing up over the back), cream underside */}
        <group ref={tail} position={[0, 0.18, -0.44]}>
          <Part geo="capsule" args={[0.07, 0.12, 2, 7]} color={RED} position={[0, 0.06, -0.06]} rotation={[-0.6, 0, 0]} />
          <Part geo="capsule" args={[0.075, 0.12, 2, 7]} color={RED} position={[0, 0.2, -0.04]} rotation={[-1.5, 0, 0]} />
          <Part geo="capsule" args={[0.07, 0.11, 2, 7]} color={RED} position={[0, 0.26, 0.08]} rotation={[-2.5, 0, 0]} />
          <Part geo="capsule" args={[0.06, 0.1, 2, 7]} color={CREAM} position={[0, 0.2, 0.18]} rotation={[-3.4, 0, 0]} outline={false} />
          <Part geo="sphere" args={[0.055, 7, 5]} color={CREAM} position={[0, 0.12, 0.2]} outline={false} />
        </group>
        {/* pineapple tie */}
        {tie && (
          <group position={[0, 0.02, 0.42]} rotation={[0.25, 0, 0]}>
            <Part geo="box" args={[0.1, 0.07, 0.05]} color={P.pineDark} position={[0, 0.08, 0]} />
            <Part geo="ico" args={[0.075, 0]} color={P.pine} map={pineappleTexture()} position={[0, -0.05, 0.01]} scale={[0.9, 1.5, 0.45]} />
            <Part geo="cone" args={[0.04, 0.08, 4]} color={P.pineLeaf} position={[0, 0.14, 0.01]} thick={1} />
          </group>
        )}
        {/* head */}
        <group ref={head} position={[0, 0.32, 0.4]}>
          {/* skull (red) */}
          <Part geo="ico" args={[0.22, 1]} color={RED} scale={[1.08, 1, 1]} />
          {/* cream cheeks (urajiro) */}
          {[1, -1].map((sd) => (
            <Part key={sd} geo="ico" args={[0.1, 1]} color={CREAM} position={[sd * 0.15, -0.05, 0.08]} scale={[1, 0.9, 0.9]} outline={false} />
          ))}
          {/* pointed muzzle */}
          <Part geo="cone" args={[0.12, 0.26, 8]} color={CREAM} position={[0, -0.05, 0.22]} rotation={[Math.PI / 2 + 0.2, 0, 0]} />
          <Part geo="sphere" args={[0.05, 8, 6]} color={P.ink} position={[0, -0.02, 0.36]} scale={[1.2, 0.9, 1]} />
          {/* cream "mikazuki" brow dots */}
          {[1, -1].map((sd) => (
            <Part key={sd} geo="circle" args={[0.03, 10]} color={CREAM} position={[sd * 0.09, 0.14, 0.2]} rotation={[0, sd * 0.3, 0]} outline={false} />
          ))}
          {/* almond eyes */}
          {[1, -1].map((sd) => (
            <group key={sd} position={[sd * 0.095, 0.05, 0.19]} rotation={[0, sd * 0.3, 0]}>
              <Part geo="circle" args={[0.05, 14]} color="#ffffff" position={[0, 0, 0.012]} scale={[1.15, 0.85, 1]} outline={false} />
              <Part geo="circle" args={[0.032, 12]} color={P.ink} position={[sd * 0.004, -0.004, 0.02]} outline={false} />
              <Part geo="circle" args={[0.011, 8]} color="#ffffff" position={[-sd * 0.01, 0.012, 0.026]} outline={false} />
            </group>
          ))}
          {/* jaw + tongue */}
          <group ref={jaw} position={[0, -0.13, 0.14]}>
            <Part geo="ico" args={[0.07, 0]} color={CREAM} position={[0, -0.02, 0.06]} scale={[1.1, 0.5, 1]} outline={false} />
            <mesh ref={tongue} position={[0, -0.05, 0.14]} rotation={[0.5, 0, 0]}>
              <capsuleGeometry args={[0.032, 0.06, 2, 6]} />
              <meshToonMaterial color="#ff7a9a" />
            </mesh>
          </group>
          {/* erect triangular ears: red outer, dark edge, cream inner */}
          {[1, -1].map((sd, i) => (
            <group key={sd} ref={(r) => (ears.current[i] = r)} position={[sd * 0.15, 0.18, -0.02]} rotation={[0, 0, sd * 0.12]}>
              <Part geo="cone" args={[0.085, 0.24, 4]} color={RED_DARK} rotation={[0.1, Math.PI / 4, 0]} />
              <Part geo="cone" args={[0.075, 0.22, 4]} color={RED} position={[0, 0, 0.005]} rotation={[0.1, Math.PI / 4, 0]} outline={false} />
              <Part geo="cone" args={[0.042, 0.16, 4]} color={CREAM} position={[0, -0.01, 0.05]} rotation={[0.1, Math.PI / 4, 0]} outline={false} />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
