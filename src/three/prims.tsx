// Low-poly building blocks: each Part is a flat-shaded toon mesh with a thin cartoon outline.
import * as THREE from 'three';
import { forwardRef, useMemo, type ReactNode } from 'react';
import { Outlines } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { toon, P } from './toon';
import { useGame } from '../store/game';

export type Geo = 'box' | 'rbox' | 'cyl' | 'cone' | 'ico' | 'sphere' | 'dodeca' | 'torus' | 'capsule' | 'octa' | 'plane' | 'circle' | 'ring';

const geoCache = new Map<string, THREE.BufferGeometry>();
export function getGeo(geo: Geo, args: number[] = []) {
  const key = geo + ':' + args.join(',');
  let g = geoCache.get(key);
  if (g) return g;
  switch (geo) {
    case 'box': g = new THREE.BoxGeometry(...(args as [number, number, number])); break;
    case 'rbox': g = roundedBox(args[0] ?? 1, args[1] ?? 1, args[2] ?? 1, args[3] ?? 0.1); break;
    case 'cyl': g = new THREE.CylinderGeometry(args[0] ?? 0.5, args[1] ?? args[0] ?? 0.5, args[2] ?? 1, args[3] ?? 8, args[4] ?? 1, !!args[5], args[6] ?? 0, args[7] ?? Math.PI * 2); break;
    case 'cone': g = new THREE.ConeGeometry(args[0] ?? 0.5, args[1] ?? 1, args[2] ?? 6); break;
    case 'ico': g = new THREE.IcosahedronGeometry(args[0] ?? 0.5, args[1] ?? 1); break;
    case 'sphere': g = new THREE.SphereGeometry(args[0] ?? 0.5, args[1] ?? 10, args[2] ?? 7, args[3] ?? 0, args[4] ?? Math.PI * 2, args[5] ?? 0, args[6] ?? Math.PI); break;
    case 'dodeca': g = new THREE.DodecahedronGeometry(args[0] ?? 0.5, args[1] ?? 0); break;
    case 'octa': g = new THREE.OctahedronGeometry(args[0] ?? 0.5, args[1] ?? 0); break;
    case 'torus': g = new THREE.TorusGeometry(args[0] ?? 0.5, args[1] ?? 0.12, args[2] ?? 6, args[3] ?? 12, args[4] ?? Math.PI * 2); break;
    case 'capsule': g = new THREE.CapsuleGeometry(args[0] ?? 0.3, args[1] ?? 0.6, args[2] ?? 3, args[3] ?? 8); break;
    case 'plane': g = new THREE.PlaneGeometry(args[0] ?? 1, args[1] ?? 1); break;
    case 'circle': g = new THREE.CircleGeometry(args[0] ?? 0.5, args[1] ?? 16); break;
    case 'ring': g = new THREE.RingGeometry(args[0] ?? 0.3, args[1] ?? 0.5, args[2] ?? 16); break;
  }
  geoCache.set(key, g!);
  return g!;
}

/** A chamfered box: low-poly but friendlier than a hard cube. */
function roundedBox(w: number, h: number, d: number, r: number) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ax = Math.abs(v.x) > w / 2 - 1e-4, ay = Math.abs(v.y) > h / 2 - 1e-4, az = Math.abs(v.z) > d / 2 - 1e-4;
    const n = (ax ? 1 : 0) + (ay ? 1 : 0) + (az ? 1 : 0);
    if (n >= 2) {
      // pull corners/edges in a little
      if (ax) v.x -= Math.sign(v.x) * r * (n === 3 ? 0.7 : 0.5);
      if (ay) v.y -= Math.sign(v.y) * r * (n === 3 ? 0.7 : 0.5);
      if (az) v.z -= Math.sign(v.z) * r * (n === 3 ? 0.7 : 0.5);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

export interface PartProps {
  geo: Geo;
  args?: number[];
  color?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  outline?: boolean;
  thick?: number;
  map?: THREE.Texture;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  side?: THREE.Side;
  visible?: boolean;
  children?: ReactNode;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  name?: string;
  castShadow?: boolean;
}

export const Part = forwardRef<THREE.Mesh, PartProps>(function Part(
  { geo, args, color = P.white, position, rotation, scale, outline = true, thick = 1.6, map, emissive, emissiveIntensity, opacity, side, visible = true, children, onClick, name, castShadow = true },
  ref,
) {
  const g = useMemo(() => getGeo(geo, args), [geo, args?.join(',')]);
  const m = toon(color, { map, emissive, emissiveIntensity, opacity, side });
  const quality = useGame((s) => s.settings.quality);
  const flat = geo === 'plane' || geo === 'circle' || geo === 'ring';
  return (
    <mesh ref={ref} name={name} geometry={g} material={m} position={position} rotation={rotation} scale={scale} visible={visible} onClick={onClick} castShadow={castShadow && !flat} receiveShadow>
      {outline && !flat && quality === 'high' && (opacity ?? 1) >= 1 && <Outlines thickness={thick * 0.0085} color={P.outline} angle={Math.PI} />}
      {children}
    </mesh>
  );
});
