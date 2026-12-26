// A clickable thing in the world. Click → the cat walks over, then the interaction script runs.
import * as THREE from 'three';
import { useRef, useState, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGame, game } from '../store/game';
import { run, type ScriptAPI } from '../engine/script';
import { audio } from '../engine/audio';

export interface HotProps {
  /** Name shown on hover. */
  label: string;
  /** Where the cat walks to before interacting ([x, z]); omit to interact on the spot. */
  walk?: [number, number];
  /** Point the cat turns toward after walking (defaults to the hotspot position). */
  face?: [number, number];
  /** Task id: shows a hint sparkle while it's not done. */
  task?: string;
  /** Hint sparkle height above the hotspot origin. */
  hintY?: number;
  use: (s: ScriptAPI) => Promise<void>;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  children?: ReactNode;
  /** Hide entirely (but keep layout). */
  visible?: boolean;
}

export function Hot({ label, walk, face, task, hintY = 1, use, position = [0, 0, 0], rotation, scale, children, visible = true }: HotProps) {
  const g = useRef<THREE.Group>(null);
  const [over, setOver] = useState(false);
  const hints = useGame((s) => s.settings.hints);
  const done = useGame((s) => (task ? s.progress.tasks.includes(task) : true));
  const busy = useGame((s) => s.busy);
  const wob = useRef(0);
  useFrame((_, dt) => {
    if (!g.current) return;
    wob.current = Math.max(0, wob.current - dt * 3);
    const k = 1 + Math.sin(wob.current * 18) * wob.current * 0.06 + (over && !busy ? 0.035 : 0);
    const base = typeof scale === 'number' ? [scale, scale, scale] : scale || [1, 1, 1];
    g.current.scale.set(base[0] * k, base[1] * (1 + (k - 1) * 1.3), base[2] * k);
  });
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const st = game();
    if (st.busy || st.overlay || st.minigame || st.screen !== 'game') return;
    audio.click();
    wob.current = 1;
    run(async (s) => {
      if (walk) await s.walk(walk[0], walk[1]);
      const f = face || [position[0], position[2]];
      s.face(f[0], f[1]);
      await use(s);
    });
  };
  return (
    <group position={position} rotation={rotation} visible={visible}>
      <group
        ref={g}
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          setOver(true);
          useGame.setState({ hover: label });
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setOver(false);
          if (game().hover === label) useGame.setState({ hover: null });
          document.body.style.cursor = '';
        }}
      >
        {children}
      </group>
      {hints && task && !done && visible && over && <Sparkle y={hintY} />}
    </group>
  );
}

/** Little floating pineapple-yellow sparkle that marks an undone task. */
export function Sparkle({ y = 1 }: { y?: number }) {
  const m = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!m.current) return;
    const t = clock.elapsedTime;
    m.current.position.y = y + Math.sin(t * 3) * 0.06;
    m.current.rotation.y = t * 2;
    const s = 0.8 + Math.sin(t * 6) * 0.2;
    m.current.scale.setScalar(s);
  });
  return (
    <mesh ref={m} position={[0, y, 0]}>
      <octahedronGeometry args={[0.09, 0]} />
      <meshBasicMaterial color="#fff27a" />
    </mesh>
  );
}
