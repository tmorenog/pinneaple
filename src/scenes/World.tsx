// The 3D stage: camera, lights, the player cat, click-to-walk and the current location.
import * as THREE from 'three';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { isMobile } from '../ui/Boundary';
import { useGame, game, catXform, moveInput, cameraCtl } from '../store/game';
import { SCENES, SHOTS } from '../data/scenes';
import { KittyCat, KCOATS } from '../characters/KittyCat';
import { LivingRoom, Kitchen, Bedroom, Bathroom } from './House';
import { Paradise } from './Paradise';
import { Town, Festival, Contest } from './Outside';
import { Museum, PlanetPineapple, Chapter2Actors } from './Chapter2';
import { Space, Chapter3Actors } from './Chapter3';
import { MiniTarget } from './Minigame';
import { audio } from '../engine/audio';
import type { SceneId } from '../engine/types';

function CameraRig() {
  const { camera } = useThree();
  const target = useRef(new THREE.Vector3(0, 1, 0));
  const scene = useGame((s) => s.progress.scene);
  const first = useRef(true);
  useFrame((_, dt) => {
    const st = game();
    const cfg = SCENES[st.progress.scene];
    let pos: THREE.Vector3, tgt: THREE.Vector3, fov = cfg.cam.fov;
    const shot = st.shot;
    const sh = shot ? SHOTS[st.progress.scene]?.[shot] : undefined;
    if (shot === 'cat') {
      tgt = new THREE.Vector3(catXform.x, catXform.y + 0.55, catXform.z);
      pos = tgt.clone().add(new THREE.Vector3(0.4, 1.0, 3.0));
      fov = 32;
    } else if (sh) {
      pos = new THREE.Vector3(...sh.pos);
      tgt = new THREE.Vector3(...sh.target);
      fov = sh.fov ?? fov;
    } else {
      pos = new THREE.Vector3(...cfg.cam.pos);
      tgt = new THREE.Vector3(...cfg.cam.target);
      // wide outdoor scenes follow the cat sideways
      if (st.progress.scene === 'town' || st.progress.scene === 'festival') {
        const fx = THREE.MathUtils.clamp(catXform.x * 0.75, -5.5, 5.5);
        pos.x += fx;
        tgt.x += fx;
      } else if (st.progress.scene !== 'paradise' && st.progress.scene !== 'contest') {
        const fx = THREE.MathUtils.clamp(catXform.x * 0.18, -0.8, 0.8);
        pos.x += fx;
        tgt.x += fx;
      }
      // player camera rotation (free-roam only): orbit the camera around the look target,
      // clamped so you can look around without spinning behind the open-fronted room.
      if (!st.busy && !st.overlay) {
        const range = (st.progress.scene === 'town' || st.progress.scene === 'festival') ? 0.8 : 0.55;
        cameraCtl.yaw = THREE.MathUtils.clamp(cameraCtl.yaw + cameraCtl.spin * dt * 1.1, -range, range);
      }
      if (cameraCtl.yaw !== 0) {
        const off = pos.clone().sub(tgt);
        const a = cameraCtl.yaw, cos = Math.cos(a), sin = Math.sin(a);
        pos = tgt.clone().add(new THREE.Vector3(off.x * cos - off.z * sin, off.y, off.x * sin + off.z * cos));
      }
    }
    const k = first.current ? 1 : 1 - Math.exp(-3.2 * dt);
    first.current = false;
    camera.position.lerp(pos, k);
    target.current.lerp(tgt, k);
    const pc = camera as THREE.PerspectiveCamera;
    pc.fov += (fov - pc.fov) * k;
    pc.updateProjectionMatrix();
    if (st.shake > 0 && !st.settings.reduceMotion) {
      camera.position.x += (Math.random() - 0.5) * 0.12 * st.shake;
      camera.position.y += (Math.random() - 0.5) * 0.12 * st.shake;
    }
    camera.lookAt(target.current);
  });
  // snap the camera when the location changes; reset the player's orbit per scene
  useMemo(() => {
    first.current = true;
    cameraCtl.yaw = 0;
    cameraCtl.spin = 0;
  }, [scene]);
  return null;
}

/** Moves the player toward the walk target, inside the room's walkable area. */
function PlayerController() {
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = game();
    const [x0, x1, z0, z1] = SCENES[st.progress.scene].bounds;

    // --- direct walk input (WASD / arrow keys / mobile joystick) ---
    // It overrides tap-to-walk so the player can steer freely, Roblox-style.
    const mix = moveInput.keyx || moveInput.joyx;
    const miz = moveInput.keyz || moveInput.joyz;
    const canSteer = !st.busy && !st.overlay && !st.minigame && !st.shot;
    if (canSteer && (mix !== 0 || miz !== 0)) {
      if (st.walkTarget) useGame.setState({ walkTarget: null, walkResolve: null });
      // rotate the input by the camera yaw so "forward" always means into the screen
      const a = cameraCtl.yaw, c = Math.cos(a), s = Math.sin(a);
      let vx = mix * c - miz * s, vz = mix * s + miz * c;
      const mag = Math.hypot(vx, vz);
      if (mag > 1) { vx /= mag; vz /= mag; }
      const sp = st.walkSpeed * (mag > 0.98 ? 1 : Math.max(0.35, mag)); // joystick is analog
      if (catXform.y > 0.01) { catXform.y = 0; audio.boing(); }
      catXform.x = THREE.MathUtils.clamp(catXform.x + vx * sp * dt, x0, x1);
      catXform.z = THREE.MathUtils.clamp(catXform.z + vz * sp * dt, z0, z1);
      catXform.moving = true;
      catXform.speed = sp;
      if (st.catEmote === 'sleep') useGame.setState({ catEmote: 'idle' });
      const want = Math.atan2(vx, vz);
      let dr = want - catXform.rot;
      while (dr > Math.PI) dr -= Math.PI * 2;
      while (dr < -Math.PI) dr += Math.PI * 2;
      catXform.rot += dr * Math.min(1, dt * 12);
      return;
    }

    const tgt = st.walkTarget;
    if (!tgt) {
      catXform.moving = false;
      catXform.speed = 0;
      return;
    }
    const tx = THREE.MathUtils.clamp(tgt[0], x0, x1);
    const tz = THREE.MathUtils.clamp(tgt[1], z0, z1);
    const dx = tx - catXform.x, dz = tz - catXform.z;
    const d = Math.hypot(dx, dz);
    if (catXform.y > 0.01 && d > 0.05) {
      // hop down from a perch before walking
      catXform.y = 0;
      audio.boing();
    }
    const sp = st.walkSpeed;
    if (d < 0.04) {
      catXform.moving = false;
      catXform.speed = 0;
      const r = st.walkResolve;
      useGame.setState({ walkTarget: null, walkResolve: null });
      if (r) r();
      return;
    }
    const step = Math.min(d, sp * dt);
    catXform.x += (dx / d) * step;
    catXform.z += (dz / d) * step;
    catXform.moving = true;
    catXform.speed = sp;
    // the cat wakes up the moment it starts walking
    if (st.catEmote === 'sleep') useGame.setState({ catEmote: 'idle' });
    const want = Math.atan2(dx, dz);
    let dr = want - catXform.rot;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    catXform.rot += dr * Math.min(1, dt * 10);
  });
  return null;
}

function Player() {
  const emote = useGame((s) => s.catEmote);
  const items = useGame((s) => s.progress.items);
  const flags = useGame((s) => s.progress.flags);
  const stageHatPop = useGame((s) => s.stage.hatPop as number | undefined);
  const scene = useGame((s) => s.progress.scene);
  const hidden = useGame((s) => !!s.stage.hideCat);
  const worn = (id: string) => items.includes(id) && !flags['off_' + id];
  const hatPop = stageHatPop ?? (worn('hat') ? 1 : 0);
  if (scene === 'paradise' || hidden) return null;
  return (
    <KittyCat
      coat={KCOATS.pineCat}
      xform={catXform}
      emote={emote}
      hat={hatPop > 0}
      hatPop={hatPop}
      collar={worn('collar')}
      bow={worn('bow')}
      boots={worn('boots')}
      backpack={items.includes('backpack')}
      groundY={() => catXform.y}
      onClick={() => {
        if (game().busy) return;
        useGame.setState({ overlay: 'catmenu' });
      }}
    />
  );
}

/** Invisible floor that turns taps into walk targets. */
function Ground({ scene }: { scene: SceneId }) {
  const [x0, x1, z0, z1] = SCENES[scene].bounds;
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const st = game();
    if (st.busy || st.overlay || st.minigame) return;
    useGame.setState({ walkTarget: [e.point.x, e.point.z], walkResolve: null, walkSpeed: 2.4 });
    marker.current = { x: THREE.MathUtils.clamp(e.point.x, x0, x1), z: THREE.MathUtils.clamp(e.point.z, z0, z1), t: 0.6 };
  };
  const marker = useRef({ x: 0, z: 0, t: 0 });
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const m = marker.current;
    m.t = Math.max(0, m.t - dt);
    if (ring.current) {
      ring.current.visible = m.t > 0;
      ring.current.position.set(m.x, 0.02, m.z);
      ring.current.scale.setScalar(0.5 + (0.6 - m.t));
      (ring.current.material as THREE.MeshBasicMaterial).opacity = m.t * 1.4;
    }
  });
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.001, (z0 + z1) / 2]} onClick={click}>
        <planeGeometry args={[x1 - x0 + 3, z1 - z0 + 3]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.18, 0.26, 20]} />
        <meshBasicMaterial color="#fff27a" transparent depthWrite={false} />
      </mesh>
    </>
  );
}

function Lights({ scene }: { scene: SceneId }) {
  const night = scene === 'contest';
  const house = scene === 'living' || scene === 'kitchen' || scene === 'bedroom' || scene === 'bathroom';
  const quality = useGame((s) => s.settings.quality);
  // Cozy, dimmer, warmer light inside the house; brighter outdoors.
  const hemiSky = night ? '#c8b8ff' : house ? '#ffd79a' : '#fff4dc';
  const hemiGround = night ? '#5a3f8a' : house ? '#7a5245' : '#c7a6d9';
  const hemiInt = night ? 1.0 : house ? 0.5 : 1.35;
  const dirInt = night ? 1.2 : house ? 0.85 : 2.3;
  const dirColor = night ? '#ffe7b0' : house ? '#ffd392' : '#fff1d6';
  return (
    <>
      <hemisphereLight args={[hemiSky, hemiGround, hemiInt]} />
      <directionalLight
        position={[5, 10, 6]}
        intensity={dirInt}
        color={dirColor}
        castShadow={quality === 'high'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0006}
      />
      {/* a warm cozy glow bulb inside the house, like the pendant lamp is lit */}
      {house && <pointLight position={[0, 2.5, 0.4]} intensity={4.5} distance={8} decay={1.5} color="#ffc368" />}
    </>
  );
}

/** iOS Safari releases WebGL contexts lazily; force-free ours the instant the canvas unmounts
 *  so the next screen (or a reload) can get a context. */
function ContextReaper() {
  const gl = useThree((s) => s.gl);
  useEffect(
    () => () => {
      try {
        gl.forceContextLoss();
        gl.dispose();
      } catch {
        /* ignore */
      }
    },
    [gl],
  );
  return null;
}

function SceneSwitch({ scene }: { scene: SceneId }) {
  switch (scene) {
    case 'living': return <LivingRoom />;
    case 'kitchen': return <Kitchen />;
    case 'bedroom': return <Bedroom />;
    case 'bathroom': return <Bathroom />;
    case 'paradise': return <Paradise />;
    case 'town': return <Town />;
    case 'festival': return <Festival />;
    case 'contest': return <Contest />;
    case 'museum': return <Museum />;
    case 'planetpineapple': return <PlanetPineapple />;
    case 'space': return <Space />;
  }
}

export function World() {
  const scene = useGame((s) => s.progress.scene);
  const quality = useGame((s) => s.settings.quality);
  const sky = SCENES[scene].sky;
  // on mobile, keep GPU memory small so iOS is less likely to refuse or drop the context
  const hiQuality = quality === 'high' && !isMobile;
  // Render at the device's real pixel density so edges aren't pixelly. Mobile is capped so the
  // framebuffer stays small enough for iOS Safari (low quality forces 1 as a safety valve).
  const screenDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const dpr: number | [number, number] = isMobile
    ? quality === 'low' ? 1 : Math.min(screenDpr, 2)
    : quality === 'high' ? [1, 2] : [1, 1.5];
  return (
    <Canvas
      shadows={hiQuality}
      dpr={dpr}
      camera={{ position: [0, 8, 12], fov: 34, near: 0.1, far: 200 }}
      gl={{ antialias: !isMobile, failIfMajorPerformanceCaveat: false, powerPreference: 'default' }}
      style={{ background: sky }}
      onPointerMissed={() => useGame.setState({ hover: null })}
      onCreated={({ gl }) => {
        // iOS can drop the WebGL context under memory pressure; progress is saved at every
        // beat, so the simplest reliable recovery is a reload (it resumes from the save).
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          // Only treat this as a real loss (iOS memory pressure) while we're actually in the game.
          // Intentional teardown (ContextReaper on leaving the game screen) also fires this — ignore it.
          if (game().screen !== 'game') return;
          game().save();
          setTimeout(() => { if (game().screen === 'game') location.reload(); }, 400);
        });
      }}
    >
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, 30, 70]} />
      <ContextReaper />
      <Lights scene={scene} />
      <CameraRig />
      <PlayerController />
      <Suspense fallback={null}>
        <SceneSwitch scene={scene} />
        <Chapter2Actors />
        <Chapter3Actors />
        <Player />
        <MiniTarget />
      </Suspense>
      <Ground scene={scene} />
    </Canvas>
  );
}
