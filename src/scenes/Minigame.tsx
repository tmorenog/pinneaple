// Tap minigames: a pineapple toy that zips around, a laser dot, or tissues flying out of the box.
import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGame, game, catXform } from '../store/game';
import { SCENES } from '../data/scenes';
import { audio } from '../engine/audio';
import { Pineapple } from '../characters/Pineapple';
import { Part } from '../three/prims';

function finish(ok: boolean) {
  const r = game().minigameResolve;
  useGame.setState({ minigame: null, minigameResolve: null, walkTarget: null });
  if (r) r(ok);
}

export function MiniTarget() {
  const mg = useGame((s) => s.minigame);
  const g = useRef<THREE.Group>(null);
  const jump = useRef(0);
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = game();
    const m = st.minigame;
    if (!m) return;
    const left = m.timeLeft - dt;
    if (left <= 0) {
      finish(m.hits >= m.needed);
      return;
    }
    // the target drifts and dodges a little
    let [x, z] = m.pos;
    const t = performance.now() / 1000;
    const wob = m.kind === 'laser' ? 0.9 : 0.35;
    x += Math.sin(t * 3.1) * wob * dt;
    z += Math.cos(t * 2.3) * wob * dt;
    const [x0, x1, z0, z1] = SCENES[st.progress.scene].bounds;
    x = THREE.MathUtils.clamp(x, x0 + 0.3, x1 - 0.3);
    z = THREE.MathUtils.clamp(z, z0 + 0.3, z1 - 0.3);
    useGame.setState({ minigame: { ...m, timeLeft: left, pos: [x, z] } });
    // the cat chases it
    useGame.setState({ walkTarget: [x, z], walkResolve: null, walkSpeed: 3.2 });
    jump.current = Math.max(0, jump.current - dt * 3);
    if (g.current) {
      g.current.position.set(x, m.kind === 'tissues' ? 0.6 + Math.sin(t * 4) * 0.25 : 0.02 + jump.current * 0.6, z);
      g.current.rotation.y = t * (m.kind === 'toyChase' ? 4 : 1);
    }
  });
  if (!mg) return null;
  const hit = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const m = game().minigame;
    if (!m) return;
    audio.pop();
    jump.current = 1;
    const hits = m.hits + 1;
    if (hits >= m.needed) {
      useGame.setState({ minigame: { ...m, hits } });
      setTimeout(() => finish(true), 200);
      return;
    }
    // hop somewhere new, away from the cat
    const [x0, x1, z0, z1] = SCENES[game().progress.scene].bounds;
    let nx = 0, nz = 0;
    for (let i = 0; i < 8; i++) {
      nx = x0 + 0.5 + Math.random() * (x1 - x0 - 1);
      nz = z0 + 0.5 + Math.random() * (z1 - z0 - 1);
      if (Math.hypot(nx - catXform.x, nz - catXform.z) > 2) break;
    }
    useGame.setState({ minigame: { ...m, hits, pos: [nx, nz] } });
  };
  return (
    <group ref={g} onClick={hit} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      {/* generous invisible hit area for small screens */}
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.55, 8, 6]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {mg.kind === 'toyChase' && <Pineapple s={0.45} face />}
      {mg.kind === 'laser' && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <circleGeometry args={[0.09, 16]} />
            <meshBasicMaterial color="#ff2a4a" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
            <circleGeometry args={[0.2, 16]} />
            <meshBasicMaterial color="#ff6a7a" transparent opacity={0.35} />
          </mesh>
        </>
      )}
      {mg.kind === 'tissues' && <Part geo="box" args={[0.32, 0.02, 0.32]} color="#fffaf2" rotation={[0.4, 0, 0.3]} />}
    </group>
  );
}
