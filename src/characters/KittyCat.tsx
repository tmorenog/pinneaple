// React wrapper around the Kittypet cat rig (src/kitty/cat.js): same skeleton, IK legs, gait,
// tail and face, drawn with toon shading. Accessories are portalled onto the rig's bones.
import * as THREE from 'three';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import { Cat as KCat, COATS } from '../kitty/cat.js';
import type { CatEmote } from '../engine/types';
import { PineappleHat } from './Cat';
import { Part } from '../three/prims';
import { P, pineappleTexture } from '../three/toon';

export const KCOATS = {
  pineCat: { outline: '#0e0b13', base: '#26222e', belly: '#2b2633', eye: '#86e36c', nose: '#3a2a33', seed: 3 },
  cherry: { base: '#f39a4e', stripes: '#c8641f', belly: '#ffe4c4', muzzle: '#ffe4c4', tailTip: '#c8641f', eye: '#79d46a', nose: '#ef8c8c', seed: 23 },
  ...COATS,
} as Record<string, Record<string, unknown>>;

export interface Xform {
  x: number;
  y?: number;
  z: number;
  rot: number;
}

export interface KittyCatProps {
  coat?: Record<string, unknown>;
  emote?: CatEmote;
  /** Live transform (mutated elsewhere every frame), or a fixed one. */
  xform: Xform;
  scale?: number;
  hat?: boolean;
  hatPop?: number;
  collar?: boolean;
  bow?: boolean;
  boots?: boolean;
  backpack?: boolean;
  headwear?: ReactNode;
  outfit?: ReactNode;
  /** Ground height under (x, z). */
  groundY?: (x: number, z: number) => number;
  lookAt?: THREE.Vector3 | null;
  onClick?: () => void;
}

const UP = new THREE.Vector3(0, 1, 0);

function poseFor(e: CatEmote, t: number) {
  const z: Record<string, number> = { sit: 0, lie: 0, crouch: 0, earsBack: 0, headDown: 0, tailUp: 0.55, mouth: 0, groom: 0, eyesShut: 0, lookUp: 0, reach: 0, wiggle: 0, curl: 0, stretch: 0, arch: 0, scratch: 0, sniff: 0, dizzy: 0, spread: 0 };
  switch (e) {
    case 'happy': return { ...z, tailUp: 1, eyesShut: 0.7, lookUp: 0.15 };
    case 'sparkle': return { ...z, tailUp: 1, lookUp: 0.35 };
    case 'surprised': return { ...z, tailUp: 0.95, mouth: 0.7, lookUp: 0.2 };
    case 'excited': return { ...z, tailUp: 1, mouth: 0.5 + Math.sin(t * 12) * 0.3, wiggle: 0.5, lookUp: 0.2 };
    case 'paw': return { ...z, tailUp: 0.8, crouch: 0.15 };
    case 'stare': return { ...z, crouch: 0.35, headDown: 0.15, tailUp: 0.4 };
    case 'sit': return { ...z, sit: 1 };
    case 'meow': return { ...z, sit: 0.9, mouth: 0.6 + Math.sin(t * 14) * 0.35, lookUp: 0.35 };
    case 'proud': return { ...z, sit: 1, lookUp: 0.55, tailUp: 1 };
    case 'sleep': return { ...z, lie: 1, curl: 1, eyesShut: 1, tailUp: 0.3 };
    case 'jump': return { ...z, spread: 1, tailUp: 0.9 };
    case 'groom': return { ...z, sit: 1, groom: 1 };
    case 'zoomies': return { ...z, crouch: 0.3, earsBack: 0.6, tailUp: 0.9 };
    case 'sad': return { ...z, earsBack: 1, headDown: 0.6, tailUp: 0.05, sit: 0.6 };
    case 'smug': return { ...z, sit: 1, eyesShut: 0.45, lookUp: 0.25, tailUp: 0.8 };
    default: return z;
  }
}

export function KittyCat({ coat = KCOATS.pineCat, emote = 'idle', xform, scale = 2.4, hat, hatPop = 1, collar, bow, boots, backpack, headwear, outfit, groundY, lookAt, onClick }: KittyCatProps) {
  const holder = useMemo(() => new THREE.Group(), []);
  const cat = useMemo(() => {
    const c = new KCat(holder, { coat: coat as never, scale, collar: false });
    c.root.position.set(xform.x, xform.y ?? 0, xform.z);
    c.root.rotation.y = xform.rot;
    c.prevYaw = xform.rot;
    // a click anywhere on the cat
    holder.traverse((o) => (o.userData.cat = true));
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holder, coat, scale]);
  useEffect(() => () => { holder.clear(); }, [holder]);
  const last = useRef(new THREE.Vector3(xform.x, xform.y ?? 0, xform.z));
  const vel = useRef(new THREE.Vector3());
  const hatG = useRef<THREE.Group>(null);
  const hop = useRef(0);

  const tailTip = cat.tail[cat.tail.length - 1] as THREE.Object3D;

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    const gy = groundY ? groundY(xform.x, xform.z) : 0;
    // hopping emotes bounce the whole cat
    const hopping = emote === 'excited' || emote === 'jump' || emote === 'sparkle';
    hop.current = hopping ? Math.abs(Math.sin(t * (emote === 'jump' ? 6 : 8.5))) * (emote === 'jump' ? 0.5 : 0.16) : Math.max(0, hop.current - dt * 2);
    const y = (xform.y ?? gy) + hop.current;
    const pos = new THREE.Vector3(xform.x, y, xform.z);
    if (dt > 0) vel.current.copy(pos).sub(last.current).divideScalar(dt).setY(0);
    last.current.copy(pos);
    cat.root.position.copy(pos);
    cat.root.quaternion.setFromAxisAngle(UP, xform.rot);
    cat.mode = hop.current > 0.04 && emote === 'jump' ? 'air' : emote === 'paw' ? 'pose' : 'ground';
    const pose = poseFor(emote, t);
    Object.assign(cat.target, pose);
    cat.lookAt = lookAt ?? null;
    const ctx: Record<string, unknown> = {
      vel: vel.current.length() < 0.02 ? new THREE.Vector3() : vel.current,
      groundAt: (x: number, z: number) => ({ y: groundY ? groundY(x, z) : (xform.y ?? 0), normal: UP }),
    };
    if (cat.mode === 'pose') {
      const b = cat.basis();
      ctx.pawTargets = cat.legs.map((L: { root: number[]; front: boolean; i: number }) =>
        L.i === 1 ? cat.toWorld(L.root[0] * 1.3, 0.1 + Math.abs(Math.sin(t * 9)) * 0.06, 0.2 + Math.sin(t * 9) * 0.03, b) : cat.toWorld(L.root[0], 0, L.front ? 0.135 : -0.13, b),
      );
    }
    cat.update(dt, ctx);
    if (hatG.current) {
      const p = hatPop;
      hatG.current.scale.setScalar(Math.max(0.001, p < 1 ? p * (1 + Math.sin(p * Math.PI) * 0.5) : 1) * 0.25);
      hatG.current.rotation.z = 0.1 + Math.sin(t * 2) * 0.03;
    }
  });

  return (
    <>
      <primitive object={holder} onClick={onClick ? (e: { stopPropagation: () => void }) => { e.stopPropagation(); onClick(); } : undefined} />
      {(hat || headwear) &&
        createPortal(
          <group position={[0, 0.038, -0.008]} rotation={[-0.15, 0, 0]}>
            {hat ? (
              <group ref={hatG} scale={0.25}>
                <PineappleHat />
              </group>
            ) : (
              <group scale={0.36}>{headwear}</group>
            )}
          </group>,
          cat.head,
        )}
      {collar &&
        createPortal(
          <group position={[0, 0.022, 0.018]} scale={0.27}>
            <Part geo="torus" args={[0.15, 0.028, 5, 14]} color={P.pine} rotation={[Math.PI / 2 + 0.7, 0, 0]} />
            <group position={[0, -0.1, 0.15]}>
              <Part geo="ico" args={[0.05, 0]} color={P.pine} map={pineappleTexture()} scale={[1, 1.25, 0.8]} />
              <Part geo="cone" args={[0.03, 0.07, 4]} color={P.pineLeaf} position={[0, 0.075, 0]} thick={1} />
            </group>
          </group>,
          cat.neck,
        )}
      {bow &&
        createPortal(
          <group scale={0.3} position={[0, 0, -0.01]}>
            <TailBow />
          </group>,
          tailTip,
        )}
      {outfit && createPortal(<group scale={0.42}>{outfit}</group>, cat.chest)}
      {backpack &&
        createPortal(
          <group position={[0, 0.085, -0.06]} scale={0.5}>
            <WornBackpack />
          </group>,
          cat.chest,
        )}
      {boots &&
        cat.legs.map((L: { paw: THREE.Object3D }, i: number) =>
          createPortal(
            <group key={i}>
              <Part geo="sphere" args={[0.026, 8, 6]} color={P.yellow} position={[0, 0.004, 0.002]} scale={[1, 1, 0.95]} outline={false} />
              <Part geo="cyl" args={[0.02, 0.024, 0.05, 8]} color={P.yellow} position={[0, 0.035, -0.004]} outline={false} />
            </group>,
            L.paw,
          ),
        )}
    </>
  );
}

/** A cute pineapple backpack that lies flat along the cat's back, straps over the shoulders,
 *  with the packed cat plush tucked inside and its head poking out the top. */
function WornBackpack() {
  return (
    <group>
      {/* main bag — lies flat along the spine, resting on the fur */}
      <Part geo="rbox" args={[0.22, 0.12, 0.3, 0.055]} color={P.pine} map={pineappleTexture()} />
      {/* darker base hugging the back */}
      <Part geo="rbox" args={[0.2, 0.055, 0.28, 0.04]} color={P.pineDark} position={[0, -0.05, 0]} />
      {/* top lid toward the front */}
      <Part geo="rbox" args={[0.225, 0.05, 0.13, 0.03]} color={P.pineDark} position={[0, 0.06, 0.09]} />
      {/* buckle */}
      <Part geo="sphere" args={[0.02, 8, 6]} color={P.pineLeaf} position={[0, 0.058, 0.155]} />
      {/* leafy crown at the back end */}
      <group position={[0, 0.075, -0.13]} rotation={[-0.4, 0, 0]}>
        <Part geo="cone" args={[0.035, 0.1, 4]} color={P.pineLeaf} position={[0, 0.03, 0]} thick={1} />
        <Part geo="cone" args={[0.028, 0.08, 4]} color={P.pineLeafDark} position={[0.035, 0, 0]} rotation={[0, 0, -0.6]} thick={1} />
        <Part geo="cone" args={[0.028, 0.08, 4]} color={P.pineLeafDark} position={[-0.035, 0, 0]} rotation={[0, 0, 0.6]} thick={1} />
      </group>
      {/* shoulder straps looping down the front over the arms */}
      <Part geo="rbox" args={[0.035, 0.22, 0.045, 0.015]} color={P.pineDark} position={[0.085, -0.04, 0.14]} rotation={[0.75, 0, 0.12]} />
      <Part geo="rbox" args={[0.035, 0.22, 0.045, 0.015]} color={P.pineDark} position={[-0.085, -0.04, 0.14]} rotation={[0.75, 0, -0.12]} />
      {/* cat plush tucked inside, head poking out the top */}
      <group position={[0, 0.1, -0.02]} scale={0.95}>
        <Part geo="sphere" args={[0.075, 10, 8]} color={P.cat} />
        <Part geo="cone" args={[0.032, 0.055, 4]} color={P.cat} position={[-0.045, 0.06, 0]} rotation={[0, 0, 0.3]} thick={1} />
        <Part geo="cone" args={[0.032, 0.055, 4]} color={P.cat} position={[0.045, 0.06, 0]} rotation={[0, 0, -0.3]} thick={1} />
        <Part geo="sphere" args={[0.014, 8, 6]} color={P.eye} position={[-0.03, 0.012, 0.062]} />
        <Part geo="sphere" args={[0.014, 8, 6]} color={P.eye} position={[0.03, 0.012, 0.062]} />
        {/* tiny pineapple hat on the plush */}
        <Part geo="ico" args={[0.03, 0]} color={P.pine} map={pineappleTexture()} position={[0, 0.085, 0]} scale={[1, 1.1, 1]} />
      </group>
    </group>
  );
}

function TailBow() {
  return (
    <group>
      <Part geo="sphere" args={[0.035, 6, 4]} color={P.pineLeaf} />
      <Part geo="cone" args={[0.06, 0.12, 4]} color={P.pineLeaf} position={[0.065, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
      <Part geo="cone" args={[0.06, 0.12, 4]} color={P.pineLeaf} position={[-0.065, 0, 0]} rotation={[0, 0, -Math.PI / 2]} />
      <Part geo="box" args={[0.025, 0.09, 0.02]} color={P.pineLeafDark} position={[0.02, -0.06, 0]} rotation={[0, 0, 0.3]} />
      <Part geo="box" args={[0.025, 0.09, 0.02]} color={P.pineLeafDark} position={[-0.02, -0.06, 0]} rotation={[0, 0, -0.3]} />
    </group>
  );
}
