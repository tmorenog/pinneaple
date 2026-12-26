import { Canvas, useFrame } from '@react-three/fiber';
import { KittyCat, KCOATS, type Xform } from './characters/KittyCat';
import { useMemo } from 'react';

function Walker() {
  const x = useMemo<Xform>(() => ({ x: -0.9, z: 0, rot: Math.PI / 2 }), []);
  useFrame(({ clock }) => { const t = clock.elapsedTime; x.x = -0.9 + ((t * 0.55) % 1.6); x.rot = Math.PI / 2; });
  return <KittyCat xform={x} hat collar bow boots />;
}

export function App() {
  const s = useMemo<Xform>(() => ({ x: 0.05, z: -0.5, rot: 0.4 }), []);
  const c = useMemo<Xform>(() => ({ x: 0.9, z: -0.3, rot: -0.5 }), []);
  return (
    <Canvas shadows camera={{ position: [0.6, 0.8, 2.4], fov: 30 }} onCreated={({ camera }) => camera.lookAt(0.5, 0.45, -0.3)} style={{ background: '#ffe9a8' }}>
      <hemisphereLight args={['#fff6e0', '#c9a8d8', 1.4]} />
      <directionalLight position={[3, 6, 4]} intensity={2.2} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 10]} /><meshToonMaterial color="#f2c98f" /></mesh>
      <Walker />
      <KittyCat xform={s} hat emote="sit" />
      <KittyCat xform={c} coat={KCOATS.cherry} emote="happy" />
    </Canvas>
  );
}
