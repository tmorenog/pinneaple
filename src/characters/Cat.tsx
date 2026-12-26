// A low-poly toon cat with big expressive eyes, round paws and a bouncy hand-keyed-style rig.
// Used for the player (black cat + pineapple hat), Cherry (orange tabby) and festival cats.
import * as THREE from 'three';
import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, canvasTexture, pineappleTexture } from '../three/toon';
import { Crown } from './Pineapple';
import type { CatEmote } from '../engine/types';

export interface CatLook {
  fur: string;
  /** Lighter fur for chest / muzzle (optional). */
  chest?: string;
  /** Tabby stripes colour (optional). */
  stripes?: string;
  eye?: string;
  innerEar?: string;
  nose?: string;
}

export const BLACK_CAT: CatLook = { fur: P.cat, eye: P.eye, innerEar: '#5a3a52', nose: '#5c3b4c' };
export const ORANGE_TABBY: CatLook = { fur: '#ffad5c', stripes: '#e3822f', chest: '#ffe1bd', eye: '#6fd36a', innerEar: '#ffb3a7', nose: '#ff8f8f' };

export interface CatProps {
  look?: CatLook;
  emote?: CatEmote;
  /** 0 = standing, >0 walking speed (units/s) */
  speed?: number;
  hat?: boolean;
  collar?: boolean;
  bow?: boolean;
  boots?: boolean;
  /** Something worn on the body (contest outfits). */
  outfit?: ReactNode;
  /** Something worn on the head instead of the pineapple hat. */
  headwear?: ReactNode;
  scale?: number;
  /** Turn the head toward the camera a bit. */
  lookCam?: number;
  /** Hop the hat into place (0..1 reveal). */
  hatPop?: number;
  seed?: number;
}

const stripeTexCache = new Map<string, THREE.Texture>();
function stripeTexture(fur: string, stripe: string) {
  const k = fur + stripe;
  let t = stripeTexCache.get(k);
  if (!t) {
    t = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = fur;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = stripe;
      for (let i = 0; i < 9; i++) {
        const x = i * 30 + 6;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + 14, 128, x, 256);
        ctx.lineTo(x + 11, 256);
        ctx.quadraticCurveTo(x + 24, 128, x + 11, 0);
        ctx.fill();
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    stripeTexCache.set(k, t);
  }
  return t;
}

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

export function Cat({ look = BLACK_CAT, emote = 'idle', speed = 0, hat = false, collar = false, bow = false, boots = false, outfit, headwear, scale = 1, lookCam = 0, hatPop = 1, seed = 0 }: CatProps) {
  const body = useRef<THREE.Group>(null);
  const bodyRot = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<(THREE.Group | null)[]>([]);
  const lids = useRef<(THREE.Mesh | null)[]>([]);
  const eyes = useRef<(THREE.Group | null)[]>([]);
  const ears = useRef<(THREE.Group | null)[]>([]);
  const mouth = useRef<THREE.Mesh>(null);
  const hatG = useRef<THREE.Group>(null);
  const blush = useRef<THREE.Group>(null);
  const st = useRef({ t: seed * 3.1, phase: 0, sit: 0, lie: 0, blinkT: 2 + seed, blink: 0, happy: 0, wide: 0, mouth: 0, earBack: 0, paw: 0, hop: 0, spin: 0, groom: 0, proud: 0 });

  const furMap = useMemo(() => (look.stripes ? stripeTexture(look.fur, look.stripes) : undefined), [look.fur, look.stripes]);
  const fur = look.fur;
  const pawColor = boots ? P.yellow : look.chest && look.stripes ? look.chest : fur;

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = st.current;
    s.t += dt;
    const walking = speed > 0.05;
    if (walking) s.phase += dt * (5 + speed * 2.6);
    const e = emote;
    // pose targets
    const sitT = e === 'sit' || e === 'proud' || e === 'groom' || e === 'meow' || e === 'stare' || e === 'smug' || e === 'sad' ? 1 : 0;
    const lieT = e === 'sleep' ? 1 : 0;
    s.sit = damp(s.sit, walking ? 0 : sitT, 8, dt);
    s.lie = damp(s.lie, walking ? 0 : lieT, 6, dt);
    s.happy = damp(s.happy, e === 'happy' || e === 'proud' || e === 'sleep' ? 1 : 0, 12, dt);
    s.wide = damp(s.wide, e === 'surprised' || e === 'sparkle' || e === 'excited' || e === 'stare' ? 1 : 0, 10, dt);
    s.mouth = damp(s.mouth, e === 'meow' || e === 'surprised' || e === 'excited' ? 1 : 0, 14, dt);
    s.earBack = damp(s.earBack, e === 'sad' ? 1 : e === 'zoomies' ? 0.7 : 0, 8, dt);
    s.paw = damp(s.paw, e === 'paw' ? 1 : 0, 10, dt);
    s.groom = damp(s.groom, e === 'groom' ? 1 : 0, 8, dt);
    s.proud = damp(s.proud, e === 'proud' || e === 'smug' ? 1 : 0, 6, dt);
    const hopping = e === 'excited' || e === 'jump' || e === 'sparkle';
    s.hop = hopping ? Math.abs(Math.sin(s.t * (e === 'jump' ? 6 : 9))) : damp(s.hop, 0, 10, dt);

    // blink
    s.blinkT -= dt;
    if (s.blinkT < 0) {
      s.blink = 1;
      s.blinkT = 2.5 + Math.random() * 3;
    }
    s.blink = Math.max(0, s.blink - dt * 7);

    // body
    const bob = walking ? Math.abs(Math.sin(s.phase)) * 0.05 : Math.sin(s.t * 2) * 0.008;
    if (body.current) {
      body.current.position.y = 0.44 - s.lie * 0.27 - s.sit * 0.03 + bob + s.hop * (e === 'jump' ? 0.45 : 0.22);
      body.current.position.z = -s.sit * 0.1;
    }
    if (bodyRot.current) {
      bodyRot.current.rotation.x = -s.sit * 0.62 - s.proud * 0.08 + (walking ? Math.sin(s.phase * 2) * 0.03 : 0);
      bodyRot.current.rotation.z = walking ? Math.sin(s.phase) * 0.04 : 0;
    }
    // head
    if (head.current) {
      const look = Math.sin(s.t * 0.7 + seed) * 0.15 * (walking ? 0.2 : 1);
      head.current.rotation.x = s.sit * 0.62 - s.proud * 0.3 + s.lie * 0.45 + (e === 'stare' ? 0.15 : 0) + s.groom * (0.35 + Math.sin(s.t * 9) * 0.1) - s.mouth * 0.15;
      head.current.rotation.y = look + lookCam * 0.5 + s.groom * 0.4;
      head.current.rotation.z = (e === 'happy' ? Math.sin(s.t * 5) * 0.12 : 0) + (e === 'smug' ? 0.15 : 0) + (e === 'sad' ? -0.1 : 0);
      head.current.position.y = 0.2 - s.lie * 0.13;
      head.current.position.z = 0.43 + s.lie * 0.04;
    }
    // eyes
    const lidAmount = Math.max(s.blink, e === 'smug' ? 0.45 : 0, e === 'sad' ? 0.35 : 0);
    lids.current.forEach((l) => l && (l.scale.y = Math.max(0.001, lidAmount)));
    eyes.current.forEach((ey) => {
      if (!ey) return;
      ey.scale.y = (1 + s.wide * 0.18) * (1 - s.happy * 0.82);
      ey.scale.x = 1 + s.wide * 0.12;
    });
    if (mouth.current) mouth.current.scale.setScalar(Math.max(0.001, s.mouth * (0.8 + Math.sin(s.t * 14) * 0.2 * (e === 'meow' ? 1 : 0))));
    if (blush.current) blush.current.visible = s.happy > 0.3 || e === 'sparkle';
    // ears
    ears.current.forEach((ear, i) => {
      if (!ear) return;
      const side = i === 0 ? 1 : -1;
      ear.rotation.z = side * (-0.2 - s.earBack * 0.9) + (e === 'surprised' ? side * 0.1 : 0) + Math.sin(s.t * 3 + i) * 0.03;
      ear.rotation.x = -s.earBack * 0.4 + (s.wide > 0.5 ? -0.15 : 0);
    });
    // legs: diagonal trot when walking, tucked when lying, folded back legs when sitting
    legs.current.forEach((leg, i) => {
      if (!leg) return;
      const front = i < 2;
      const side = i % 2 === 0 ? 1 : -1;
      const pair = i === 0 || i === 3 ? 0 : Math.PI;
      let rx = walking ? Math.sin(s.phase + pair) * 0.65 : 0;
      if (front) rx += s.sit * 0.62 - s.lie * 1.35;
      else rx += -s.sit * 0.95 - s.lie * 1.45;
      // paw swipe with the right front paw / grooming paw
      if (i === 1) rx -= s.paw * (1.5 + Math.sin(s.t * 12) * 0.35) + s.groom * 1.9;
      if (hopping && !walking) rx += front ? -0.4 * s.hop : 0.5 * s.hop;
      leg.rotation.x = rx;
      leg.rotation.z = side * (s.lie * 0.1);
    });
    // tail: lazy S-curve sway, high when happy
    const tailUp = e === 'sparkle' || e === 'happy' || e === 'excited' || e === 'proud' ? 1 : e === 'sad' ? -0.6 : 0.3;
    tail.current.forEach((seg, i) => {
      if (!seg) return;
      const w = Math.sin(s.t * (walking ? 6 : 2.2) - i * 0.6) * (0.25 + (e === 'excited' ? 0.25 : 0));
      seg.rotation.y = w * (i === 0 ? 0.6 : 1);
      seg.rotation.x = i === 0 ? 0.3 + tailUp * 0.25 - s.sit * 0.9 - s.lie * 0.8 : (i < 3 ? 0.1 + 0.03 * tailUp : -0.16 - 0.04 * tailUp) - s.lie * 0.1;
    });
    // hat wobble + pop in
    if (hatG.current) {
      const pop = hatPop;
      hatG.current.scale.setScalar(Math.max(0.001, pop < 1 ? pop * (1 + Math.sin(pop * Math.PI) * 0.4) : 1));
      hatG.current.rotation.z = 0.12 + (walking ? Math.sin(s.phase) * 0.06 : Math.sin(s.t * 2) * 0.02) + (e === 'zoomies' ? 0.2 : 0);
      hatG.current.position.y = 0.2 + s.hop * 0.03;
    }
  });

  const legPos: [number, number, number][] = [
    [0.1, -0.05, 0.28],
    [-0.1, -0.05, 0.28],
    [0.115, -0.035, -0.29],
    [-0.115, -0.035, -0.29],
  ];

  return (
    <group scale={scale}>
      {/* soft round contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.4, 18]} />
        <meshBasicMaterial color="#6b4a7a" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <group ref={body} position={[0, 0.44, 0]}>
        <group ref={bodyRot}>
          {/* torso */}
          <Part geo="capsule" args={[0.13, 0.46, 3, 8]} color={fur} map={furMap} rotation={[Math.PI / 2, 0, 0]} scale={[0.95, 1, 1]} />
          {/* deeper chest and a neck leading up to the head */}
          <Part geo="ico" args={[0.155, 1]} color={fur} map={furMap} position={[0, 0.02, 0.2]} scale={[0.92, 1.05, 1]} />
          <Part geo="cyl" args={[0.075, 0.105, 0.2, 7]} color={fur} map={furMap} position={[0, 0.11, 0.33]} rotation={[0.75, 0, 0]} />
          {look.chest && <Part geo="ico" args={[0.11, 1]} color={look.chest} position={[0, 0.0, 0.32]} scale={[0.9, 1.1, 0.55]} />}
          {outfit}
          {/* collar */}
          {collar && (
            <group position={[0, 0.13, 0.37]} rotation={[1.05, 0, 0]}>
              <Part geo="torus" args={[0.095, 0.022, 5, 14]} color={P.pine} rotation={[Math.PI / 2, 0, 0]} />
              <group position={[0, -0.03, 0.1]} rotation={[-0.9, 0, 0]}>
                <Part geo="ico" args={[0.045, 0]} color={P.pine} map={pineappleTexture()} scale={[1, 1.25, 0.8]} />
                <Part geo="cone" args={[0.03, 0.06, 4]} color={P.pineLeaf} position={[0, 0.07, 0]} thick={1} />
              </group>
            </group>
          )}
          {/* legs */}
          {legPos.map((p, i) => (
            <group key={i} ref={(r) => (legs.current[i] = r)} position={p}>
              <Part geo="cyl" args={[0.05, 0.034, 0.34, 6]} color={fur} map={furMap} position={[0, -0.17, 0]} />
              {boots ? (
                <group position={[0, -0.34, 0.01]}>
                  <Part geo="cyl" args={[0.052, 0.058, 0.12, 7]} color={P.yellow} position={[0, 0.05, 0]} />
                  <Part geo="sphere" args={[0.064, 7, 5]} color={P.yellow} position={[0, -0.01, 0.02]} scale={[1, 0.72, 1.25]} />
                </group>
              ) : (
                <Part geo="sphere" args={[0.056, 7, 5]} color={pawColor} position={[0, -0.355, 0.018]} scale={[1, 0.78, 1.2]} />
              )}
            </group>
          ))}
          {/* tail */}
          <group position={[0, 0.06, -0.4]}>
            <TailChain refs={tail} fur={fur} map={furMap} bow={bow} />
          </group>
          {/* head */}
          <group ref={head} position={[0, 0.2, 0.43]}>
            <group scale={0.54}>
            <Part geo="ico" args={[0.25, 1]} color={fur} map={furMap} scale={[1.12, 0.95, 1]} />
            {/* fluffy cheeks */}
            <Part geo="ico" args={[0.11, 0]} color={fur} position={[0.17, -0.07, 0.07]} scale={[1, 0.8, 1]} />
            <Part geo="ico" args={[0.11, 0]} color={fur} position={[-0.17, -0.07, 0.07]} scale={[1, 0.8, 1]} />
            {look.chest && <Part geo="ico" args={[0.1, 0]} color={look.chest} position={[0, -0.1, 0.16]} scale={[1.2, 0.7, 0.8]} />}
            {/* ears */}
            {[1, -1].map((side, i) => (
              <group key={i} ref={(r) => (ears.current[i] = r)} position={[side * 0.14, 0.17, -0.03]}>
                <Part geo="cone" args={[0.11, 0.27, 4]} color={fur} position={[0, 0.12, 0]} rotation={[0, Math.PI / 4, 0]} />
                <Part geo="cone" args={[0.06, 0.2, 4]} color={look.innerEar || '#6a4060'} position={[0, 0.11, 0.05]} rotation={[0.12, Math.PI / 4, 0]} outline={false} />
              </group>
            ))}
            {/* eyes: huge, glossy green */}
            {[1, -1].map((side, i) => (
              <group key={i} position={[side * 0.105, 0.02, 0.215]} rotation={[0, side * 0.32, 0]}>
                <group ref={(r) => (eyes.current[i] = r)}>
                  <Part geo="circle" args={[0.096, 18]} color={look.eye || P.eye} position={[0, 0, 0.012]} outline={false} />
                  <Part geo="circle" args={[0.062, 16]} color={P.eyeDeep} position={[0, -0.01, 0.014]} outline={false} />
                  <Part geo="circle" args={[0.05, 14]} color="#120f16" position={[0, 0, 0.016]} scale={[0.62, 1, 1]} outline={false} />
                  <Part geo="circle" args={[0.024, 10]} color="#ffffff" position={[-side * 0.028, 0.035, 0.019]} outline={false} />
                  <Part geo="circle" args={[0.011, 8]} color="#ffffff" position={[side * 0.03, -0.03, 0.019]} outline={false} />
                </group>
                <mesh ref={(r) => (lids.current[i] = r)} position={[0, 0.088, 0.022]} scale={[1, 0.001, 1]}>
                  <planeGeometry args={[0.2, 0.18]} />
                  <meshBasicMaterial color={fur} />
                </mesh>
              </group>
            ))}
            <group ref={blush} visible={false}>
              <Part geo="circle" args={[0.035, 10]} color="#ff8fb1" position={[0.15, -0.075, 0.2]} rotation={[0, 0.5, 0]} outline={false} opacity={0.8} />
              <Part geo="circle" args={[0.035, 10]} color="#ff8fb1" position={[-0.15, -0.075, 0.2]} rotation={[0, -0.5, 0]} outline={false} opacity={0.8} />
            </group>
            <Part geo="octa" args={[0.026, 0]} color={look.nose || '#5c3b4c'} position={[0, -0.055, 0.245]} scale={[1.3, 0.8, 0.8]} outline={false} />
            <mesh ref={mouth} position={[0, -0.105, 0.228]} scale={0.001}>
              <circleGeometry args={[0.04, 10]} />
              <meshBasicMaterial color="#c2496a" />
            </mesh>
            {/* whiskers */}
            {[1, -1].map((side) => [0, 1].map((k) => (
              <mesh key={`${side}${k}`} position={[side * 0.2, -0.065 - k * 0.025, 0.17]} rotation={[0, 0, side * (0.08 - k * 0.16)]}>
                <boxGeometry args={[0.16, 0.006, 0.006]} />
                <meshBasicMaterial color={look.stripes ? '#fff4e6' : '#8d8496'} />
              </mesh>
            )))}
            {/* pineapple hat (or other headwear) */}
            {hat && (
              <group ref={hatG} position={[0, 0.2, -0.02]} rotation={[-0.08, 0, 0.12]} scale={1.12}>
                <PineappleHat />
              </group>
            )}
            {!hat && headwear && <group position={[0, 0.2, 0]}>{headwear}</group>}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

function TailChain({ refs, fur, map, bow }: { refs: React.MutableRefObject<(THREE.Group | null)[]>; fur: string; map?: THREE.Texture; bow: boolean }) {
  const N = 8;
  const build = (i: number): ReactNode => {
    if (i >= N) return bow ? <TailBow /> : null;
    const r = 0.036 - i * 0.0018;
    return (
      <group ref={(g) => (refs.current[i] = g)} position={i === 0 ? [0, 0, 0] : [0, 0, -0.08]}>
        <Part geo="cyl" args={[r * 0.9, r, 0.09, 6]} color={fur} map={map} position={[0, 0, -0.04]} rotation={[Math.PI / 2, 0, 0]} />
        {i === N - 1 && <Part geo="sphere" args={[r * 0.95, 6, 5]} color={fur} position={[0, 0, -0.09]} />}
        {build(i + 1)}
      </group>
    );
  };
  return <>{build(0)}</>;
}

function TailBow() {
  return (
    <group position={[0, 0, -0.08]}>
      <Part geo="sphere" args={[0.035, 6, 4]} color={P.pineLeaf} />
      <Part geo="cone" args={[0.06, 0.12, 4]} color={P.pineLeaf} position={[0.065, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
      <Part geo="cone" args={[0.06, 0.12, 4]} color={P.pineLeaf} position={[-0.065, 0, 0]} rotation={[0, 0, -Math.PI / 2]} />
      <Part geo="box" args={[0.025, 0.09, 0.02]} color={P.pineLeafDark} position={[0.02, -0.06, 0]} rotation={[0, 0, 0.3]} />
      <Part geo="box" args={[0.025, 0.09, 0.02]} color={P.pineLeafDark} position={[-0.02, -0.06, 0]} rotation={[0, 0, -0.3]} />
    </group>
  );
}

/** The cat's signature hat: a cosy pineapple-skin cap with a leafy crown and ear holes. */
export function PineappleHat() {
  return (
    <group>
      <Part geo="sphere" args={[0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} color={P.pine} map={pineappleTexture()} scale={[1.05, 1.25, 1]} />
      <Part geo="cyl" args={[0.172, 0.172, 0.045, 12]} color={P.pineDark} position={[0, 0.01, 0]} />
      <group position={[0, 0.18, 0]}>
        <Crown s={0.55} n={7} />
      </group>
    </group>
  );
}
