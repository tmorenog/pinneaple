// Set-dressing kit: cutaway room shells, doors, windows, signs, rugs and patterned textures.
import * as THREE from 'three';
import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Part } from '../three/prims';
import { P, canvasTexture, signTexture, toon } from '../three/toon';

const texCache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  let t = texCache.get(key);
  if (!t) {
    t = make();
    texCache.set(key, t);
  }
  return t;
}

/** Wallpaper: soft stripes with tiny pineapples (they are EVERYWHERE). */
export function wallpaper(base: string, stripe: string, pines = true) {
  return cached(`wp${base}${stripe}${pines}`, () => {
    const t = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = stripe;
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 26, 256);
      if (pines) {
        for (let y = 0; y < 256; y += 64)
          for (let x = 45; x < 256; x += 64) {
            const yy = y + ((x / 64) % 2 ? 32 : 0) + 20;
            ctx.fillStyle = P.pine;
            ctx.beginPath();
            ctx.ellipse(x, yy, 6, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = P.pineLeaf;
            ctx.beginPath();
            ctx.moveTo(x - 5, yy - 6);
            ctx.lineTo(x, yy - 16);
            ctx.lineTo(x + 5, yy - 6);
            ctx.fill();
          }
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}

export function planks(base = P.floor, line = '#d9a66b') {
  return cached(`pl${base}${line}`, () => {
    const t = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = line;
      ctx.lineWidth = 4;
      for (let y = 0; y <= 256; y += 42) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
        const off = (y / 42) % 2 ? 60 : 170;
        ctx.beginPath();
        ctx.moveTo(off, y);
        ctx.lineTo(off, y + 42);
        ctx.stroke();
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}

export function tiles(a: string, b: string, n = 4) {
  return cached(`ti${a}${b}${n}`, () => {
    const t = canvasTexture(256, 256, (ctx) => {
      const s = 256 / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 ? a : b;
        ctx.fillRect(x * s, y * s, s, s);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}

export function repeatTex(t: THREE.Texture, rx: number, ry: number) {
  const c = t.clone();
  c.needsUpdate = true;
  c.repeat.set(rx, ry);
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  return c;
}

/** A cutaway room: floor, back wall, side walls, skirting boards. Back wall at z=-3.2. */
export function RoomShell({ wall, stripe, floor = 'wood', floorA, floorB, w = 10.6, d = 6.8, children }: { wall: string; stripe: string; floor?: 'wood' | 'tile'; floorA?: string; floorB?: string; w?: number; d?: number; children?: ReactNode }) {
  const wp = useMemo(() => repeatTex(wallpaper(wall, stripe), 4, 1.6), [wall, stripe]);
  const wpSide = useMemo(() => repeatTex(wallpaper(wall, stripe), 3.2, 1.6), [wall, stripe]);
  const fl = useMemo(() => (floor === 'wood' ? repeatTex(planks(floorA, floorB), 3, 2.6) : repeatTex(tiles(floorA || '#e9f6f2', floorB || '#cfeee5', 4), 3, 2.4)), [floor, floorA, floorB]);
  const hx = w / 2; // half width (side-wall x)
  const bz = -d / 2 + 0.15; // back-wall z
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={toon('#ffffff', { map: fl })}>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 1.8, bz]} receiveShadow material={toon('#ffffff', { map: wp })}>
        <boxGeometry args={[w, 3.6, 0.12]} />
      </mesh>
      {/* side walls */}
      <mesh position={[-hx, 1.8, 0.1]} receiveShadow material={toon('#ffffff', { map: wpSide })}>
        <boxGeometry args={[0.12, 3.6, d]} />
      </mesh>
      <mesh position={[hx, 1.8, 0.1]} receiveShadow material={toon('#ffffff', { map: wpSide })}>
        <boxGeometry args={[0.12, 3.6, d]} />
      </mesh>
      <Part geo="box" args={[w, 0.18, 0.06]} color={P.white} position={[0, 0.09, bz + 0.08]} outline={false} />
      <Part geo="box" args={[0.06, 0.18, d]} color={P.white} position={[-hx + 0.08, 0.09, 0.1]} outline={false} />
      <Part geo="box" args={[0.06, 0.18, d]} color={P.white} position={[hx - 0.08, 0.09, 0.1]} outline={false} />
      {/* chunky top trim gives the diorama a clean edge */}
      <Part geo="box" args={[w + 0.2, 0.16, 0.24]} color={P.woodLight} position={[0, 3.62, bz]} />
      <Part geo="box" args={[0.24, 0.16, d + 0.1]} color={P.woodLight} position={[-hx, 3.62, 0.1]} />
      <Part geo="box" args={[0.24, 0.16, d + 0.1]} color={P.woodLight} position={[hx, 3.62, 0.1]} />
      {children}
    </group>
  );
}

/** A door in a wall. side: 'back' | 'left' | 'right'. */
export function Door({ color = P.wood, label, sign, open = 0, glow, side = 'back' }: { color?: string; label?: string; sign?: string; open?: number; glow?: string; side?: 'back' | 'left' | 'right' }) {
  const rot: [number, number, number] = side === 'left' ? [0, Math.PI / 2, 0] : side === 'right' ? [0, -Math.PI / 2, 0] : [0, 0, 0];
  return (
    <group rotation={rot}>
      <Part geo="box" args={[1.35, 2.35, 0.12]} color={P.white} position={[0, 1.17, 0]} />
      {glow && (
        <mesh position={[0, 1.1, 0.07]}>
          <planeGeometry args={[1.12, 2.15]} />
          <meshBasicMaterial color={glow} />
        </mesh>
      )}
      <group position={[-0.55, 0, 0.09]} rotation={[0, -open * 1.6, 0]}>
        <Part geo="rbox" args={[1.1, 2.15, 0.08, 0.02]} color={color} position={[0.55, 1.1, 0]} />
        <Part geo="box" args={[0.8, 0.7, 0.02]} color={P.woodDark} position={[0.55, 1.6, 0.05]} outline={false} opacity={0.35} />
        <Part geo="box" args={[0.8, 0.7, 0.02]} color={P.woodDark} position={[0.55, 0.65, 0.05]} outline={false} opacity={0.35} />
        <Part geo="sphere" args={[0.06, 6, 4]} color={P.pine} position={[0.95, 1.05, 0.07]} />
        {sign && (
          <mesh position={[0.55, 1.65, 0.06]}>
            <planeGeometry args={[0.7, 0.26]} />
            <meshBasicMaterial map={signTexture(sign, { bg: P.cream, fg: P.ink, border: P.pineDark })} />
          </mesh>
        )}
      </group>
      {label && (
        <mesh position={[0, 2.55, 0.08]}>
          <planeGeometry args={[1.2, 0.3]} />
          <meshBasicMaterial map={signTexture(label, { bg: P.pine, fg: P.ink })} />
        </mesh>
      )}
    </group>
  );
}

/** An archway opening to another room (side walls). */
export function Arch({ label, side }: { label: string; side: 'left' | 'right' }) {
  const rot: [number, number, number] = side === 'left' ? [0, Math.PI / 2, 0] : [0, -Math.PI / 2, 0];
  return (
    <group rotation={rot}>
      <mesh position={[0, 1.15, 0.07]}>
        <planeGeometry args={[1.3, 2.3]} />
        <meshBasicMaterial color="#f7d9a3" />
      </mesh>
      <Part geo="box" args={[0.16, 2.5, 0.2]} color={P.woodLight} position={[-0.72, 1.25, 0.05]} />
      <Part geo="box" args={[0.16, 2.5, 0.2]} color={P.woodLight} position={[0.72, 1.25, 0.05]} />
      <Part geo="box" args={[1.6, 0.18, 0.2]} color={P.woodLight} position={[0, 2.5, 0.05]} />
      <mesh position={[0, 2.85, 0.1]}>
        <planeGeometry args={[1.2, 0.3]} />
        <meshBasicMaterial map={signTexture(label, { bg: P.pine, fg: P.ink })} />
      </mesh>
    </group>
  );
}

/** A window with sky and soft clouds behind it. */
export function Window({ w = 1.6, h = 1.3, sky = P.sky, curtains = P.mint, birds = false }: { w?: number; h?: number; sky?: string; curtains?: string; birds?: boolean }) {
  const b = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (b.current) {
      const t = clock.elapsedTime;
      b.current.position.x = ((t * 0.25) % 1.4) - 0.7;
      b.current.position.y = Math.sin(t * 2) * 0.05;
    }
  });
  return (
    <group>
      <mesh position={[0, 0, 0.07]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={sky} />
      </mesh>
      <mesh position={[-w * 0.18, h * 0.12, 0.075]}>
        <circleGeometry args={[0.18, 10]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-w * 0.05, h * 0.16, 0.076]}>
        <circleGeometry args={[0.22, 10]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {birds && (
        <group ref={b} position={[0, 0, 0.08]}>
          {[0, 0.2].map((x, i) => (
            <mesh key={i} position={[x, -0.1 + i * 0.1, 0]}>
              <planeGeometry args={[0.12, 0.05]} />
              <meshBasicMaterial color={P.ink} />
            </mesh>
          ))}
        </group>
      )}
      <Part geo="box" args={[w + 0.16, 0.1, 0.16]} color={P.white} position={[0, h / 2, 0.08]} />
      <Part geo="box" args={[w + 0.3, 0.12, 0.3]} color={P.white} position={[0, -h / 2, 0.14]} />
      <Part geo="box" args={[0.1, h, 0.16]} color={P.white} position={[-w / 2, 0, 0.08]} />
      <Part geo="box" args={[0.1, h, 0.16]} color={P.white} position={[w / 2, 0, 0.08]} />
      <Part geo="box" args={[0.06, h, 0.1]} color={P.white} position={[0, 0, 0.09]} outline={false} />
      <Part geo="box" args={[0.32, h + 0.3, 0.06]} color={curtains} position={[-w / 2 - 0.2, 0.05, 0.16]} />
      <Part geo="box" args={[0.32, h + 0.3, 0.06]} color={curtains} position={[w / 2 + 0.2, 0.05, 0.16]} />
    </group>
  );
}

/** Flat sign (plane with cartoon lettering). */
export function Sign({ text, w = 1.2, h = 0.4, bg = P.cream, fg = P.ink, border, position, rotation }: { text: string; w?: number; h?: number; bg?: string; fg?: string; border?: string; position?: [number, number, number]; rotation?: [number, number, number] }) {
  const tex = signTexture(text, { bg, fg, border, w: Math.round(512 * Math.min(2, w / h / 2.6)) || 512, h: 192 });
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}

/** Round rug (with a pineapple, obviously). */
export function Rug({ r = 1.4, color = P.coral, inner = P.pink, pine = true }: { r?: number; color?: string; inner?: string; pine?: boolean }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow material={toon(color)}>
        <circleGeometry args={[r, 20]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]} receiveShadow material={toon(inner)}>
        <circleGeometry args={[r * 0.72, 20]} />
      </mesh>
      {pine && (
        <group position={[0, 0.02, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={toon(P.pine)}>
            <circleGeometry args={[r * 0.3, 12]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, -r * 0.42]} material={toon(P.pineLeaf)}>
            <circleGeometry args={[r * 0.16, 3]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** A soft yellow sunbeam patch on the floor. */
export function Sunbeam({ w = 1.6, d = 1.2 }: { w?: number; d?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[0, 0.02, 0]}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial color="#fff6b0" transparent opacity={0.55} depthWrite={false} />
    </mesh>
  );
}

/** Small potted plant (pineapple plant, naturally). */
export function PottedPlant({ s = 1 }: { s?: number }) {
  return (
    <group scale={s}>
      <Part geo="cyl" args={[0.28, 0.22, 0.45, 8]} color={P.coral} position={[0, 0.22, 0]} />
      <Part geo="cyl" args={[0.3, 0.3, 0.07, 8]} color="#ff9f8a" position={[0, 0.46, 0]} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
          <Part geo="cone" args={[0.07, 0.7, 4]} color={i % 2 ? P.pineLeaf : P.pineLeafDark} position={[0.12, 0.8, 0]} rotation={[0, 0, -0.5]} thick={1.2} />
        </group>
      ))}
    </group>
  );
}
