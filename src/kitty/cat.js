// Ported from Kittypet — The Climb, restyled with cel shading and outlines.
// Procedural 3D cat: smooth anatomy, 2-bone IK legs with digitigrade feet, procedural gait,
// climbing paw placement, spring tail, blinking eyes, twitching ears and blended poses.
import * as THREE from 'three';
import { Tube, sampleCurve } from './tube.js';
import { furMaterial, furShells, furShellsForMesh } from './fur.js';
import { toonMat, addOutlines, shadeOf } from './toonmat.js';

const Y = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smoothstep = (t) => t * t * (3 - 2 * t);


// 2-bone IK. Returns the joint position.
export function solveIK(a, target, l1, l2, hint, out) {
  const d0 = tmpV.subVectors(target, a);
  let d = d0.length();
  const dir = d0.clone().divideScalar(d || 1);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), (l1 + l2) * 0.999);
  const x = (l1 * l1 + d * d - l2 * l2) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const perp = tmpV2.copy(hint).addScaledVector(dir, -hint.dot(dir));
  if (perp.lengthSq() < 1e-6) perp.set(0, 0, 1);
  perp.normalize();
  return out.copy(a).addScaledVector(dir, x).addScaledVector(perp, h);
}


const LEGS = [
  { name: 'LF', front: true, side: 1, root: [0.05, 0.19, 0.135] },
  { name: 'RF', front: true, side: -1, root: [-0.05, 0.19, 0.135] },
  { name: 'LH', front: false, side: 1, root: [0.056, 0.198, -0.14] },
  { name: 'RH', front: false, side: -1, root: [-0.056, 0.198, -0.14] },
];
const GAITS = {
  // walk/stalk: a real cat's 4-beat walk (left hind, left fore, right hind, right fore), at least
  // two paws on the ground at all times; legs: LF, RF, LH, RH
  walk: { off: [0.25, 0.75, 0.0, 0.5], duty: 0.62 },
  trot: { off: [0.0, 0.5, 0.5, 0.0], duty: 0.5 },
  gallop: { off: [0.5, 0.6, 0.0, 0.1], duty: 0.26 },
  // bound: front paws reach one after the other during the push, hind paws hop up together after
  climb: { off: [0.62, 0.5, 0.07, 0.02], duty: 0.62 },
};

// Coat textures are painted in tube UV space: x = around the body (0.5 = belly), y = along it.
// Blend a tube's normals near one end toward the radial direction of the body part it joins,
// hiding the shading crease where two surfaces meet.
function blendRingNormals(tube, fromStart, k, center, axis) {
  const P = tube.geo.attributes.position.array, N = tube.geo.attributes.normal.array;
  const S = tube.segs, R = tube.rings;
  for (let j = 0; j < k; j++) {
    const ring = fromStart ? j : R - 1 - j;
    const t = 1 - j / k;
    const w = t * t * (3 - 2 * t);
    for (let s = 0; s <= S; s++) {
      const i = (ring * (S + 1) + s) * 3;
      let vx = P[i] - center.x, vy = P[i + 1] - center.y, vz = P[i + 2] - center.z;
      if (axis) { const d = vx * axis.x + vy * axis.y + vz * axis.z; vx -= axis.x * d; vy -= axis.y * d; vz -= axis.z * d; }
      const vl = Math.hypot(vx, vy, vz) || 1;
      let nx = N[i] * (1 - w) + (vx / vl) * w, ny = N[i + 1] * (1 - w) + (vy / vl) * w, nz = N[i + 2] * (1 - w) + (vz / vl) * w;
      const nl = Math.hypot(nx, ny, nz) || 1;
      N[i] = nx / nl; N[i + 1] = ny / nl; N[i + 2] = nz / nl;
    }
  }
  tube.geo.attributes.normal.needsUpdate = true;
}

function coatTexture(coat, kind) {
  const W = 256, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = coat.base;
  ctx.fillRect(0, 0, W, H);
  const rnd = (() => { let x = coat.seed || 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  // soft fur noise
  for (let i = 0; i < (coat.noise ?? 0); i++) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    const nx = rnd() * W, ny = rnd() * H, nh = 4 + rnd() * 6;
    ctx.fillRect(nx, ny, 1.5, nh);
    if (nx > W - 2) ctx.fillRect(nx - W, ny, 1.5, nh);
  }
  if (coat.patches) {
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = coat.patches[i % coat.patches.length];
      ctx.globalAlpha = 0.9;
      const ex = rnd() * W, ey = rnd() * H, rx = 20 + rnd() * 45, ry = 25 + rnd() * 60, rot = rnd() * 3;
      for (const dx of [-W, 0, W]) { ctx.beginPath(); ctx.ellipse(ex + dx, ey, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  if (coat.stripes) {
    ctx.strokeStyle = coat.stripes;
    ctx.lineCap = 'round';
    const n = kind === 'leg' ? 7 : 16;
    for (let i = 0; i < n; i++) {
      const y = (i + 0.5) * (H / n) + (rnd() - 0.5) * 10;
      ctx.lineWidth = 4 + rnd() * 7;
      ctx.globalAlpha = 0.45 + rnd() * 0.2;
      for (const side of [0, 1]) {
        // a stripe runs from the spine (x=0 / x=W) toward the belly and fades out
        ctx.beginPath();
        const x0 = side ? W : 0, dir = side ? -1 : 1;
        ctx.moveTo(x0, y);
        const len = 45 + rnd() * 45; ctx.bezierCurveTo(x0 + dir * len * 0.35, y + (rnd() - 0.5) * 18, x0 + dir * len * 0.7, y + (rnd() - 0.5) * 18, x0 + dir * len, y + (rnd() - 0.5) * 14);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  if (coat.belly && kind !== 'tail') {
    const g = ctx.createLinearGradient(0, 0, W, 0);
    const b = coat.belly;
    const wide = coat.bellyWidth || 0.16;
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(Math.max(0, 0.5 - wide * 1.6), 'rgba(0,0,0,0)');
    g.addColorStop(0.5 - wide, b);
    g.addColorStop(0.5 + wide, b);
    g.addColorStop(Math.min(1, 0.5 + wide * 1.6), 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    if (kind === 'body') ctx.fillRect(0, H * 0.12, W, H * (coat.bellyNeck ? 0.88 : 0.7));
    else ctx.fillRect(0, 0, W, H);
  }
  if (kind === 'leg' && coat.socks) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(coat.socksHeight ?? 0.62, 'rgba(0,0,0,0)');
    g.addColorStop((coat.socksHeight ?? 0.62) + 0.08, coat.socks);
    g.addColorStop(1, coat.socks);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (kind === 'tail' && coat.tailBands) {
    // bands from base (v=0) to tip (v=1); the last band is the long tip
    const n = coat.tailBands.length;
    const stops = [0, 0.3, 0.45, 0.62, 1];
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = coat.tailBands[i];
      const y0 = stops[i] * H, y1 = stops[Math.min(i + 1, stops.length - 1)] * H;
      ctx.fillRect(0, y0, W, y1 - y0 + 1);
    }
    for (let i = 0; i < (coat.noise ?? 0); i++) {
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(rnd() * W, rnd() * H, 1.5, 4 + rnd() * 8);
    }
  }
  if (kind === 'tail' && coat.tailTip) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.75, 'rgba(0,0,0,0)');
    g.addColorStop(0.9, coat.tailTip);
    g.addColorStop(1, coat.tailTip);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export const COATS = {
  // Socks: sleek all-black cat with green eyes
  socks: { base: '#1a181f', belly: '#1d1a23', sheen: '#5d5f78', sheenAmt: 0.55, eye: '#6fd84a', nose: '#2b2228', seed: 3 },
  silverTabby: { base: '#8e8a8a', stripes: '#3f3a39', belly: '#cfcac5', sheen: '#ffffff', eye: '#e8b347', nose: '#c98a90', tailTip: '#3f3a38', seed: 11, muzzle: '#cfcac5' },
  gingerTabby: { base: '#d98a46', stripes: '#a4541f', belly: '#f2d2ac', sheen: '#fff0d8', eye: '#c9c65a', nose: '#e2928f', tailTip: '#a4541f', seed: 23, muzzle: '#f2d2ac' },
  brownTabby: { base: '#8c6a4c', stripes: '#3b2a1f', belly: '#cdb398', sheen: '#ffe8d0', eye: '#9fc24f', nose: '#b9787a', tailTip: '#2e2119', seed: 31, muzzle: '#cdb398' },
  tortie: { base: '#3a2a26', patches: ['#c4733b', '#5b3a2b', '#e09a55'], belly: null, sheen: '#ffd9b8', eye: '#e5a63e', nose: '#4b3333', seed: 41 },
  whiteGrey: { base: '#eeeae6', patches: ['#7c7a80', '#8f8d93'], belly: '#f6f3f0', sheen: '#ffffff', eye: '#7fb8e6', nose: '#e7a0a8', seed: 53, muzzle: '#f6f3f0' },
  // Moonwing: fluffy, split down the middle, orange on one side and slate blue-grey on the
  // other, odd eyes (blue / amber), banded tail with a big cream tip
  moonwing: { base: '#ffffff', split: ['#f39a2c', '#5d6189'], belly: null, sheen: '#ffffff', eye: '#6aa3c9', eye2: '#f2a23a', nose: '#3a2e3c', seed: 77, tailBands: ['#7f84b0', '#f39a2c', '#7f84b0', '#f4eedd'], socks: '#e2e1f3', socksHeight: 0.8 },
  calico: { base: '#f3eee6', patches: ['#d98a46', '#2a2420', '#e2a062'], belly: '#f7f3ec', sheen: '#ffffff', eye: '#d9a63a', nose: '#e7a0a8', seed: 89, muzzle: '#f7f3ec' },
  cream: { base: '#e6c9a0', stripes: '#c49a6c', belly: '#f5e6cf', sheen: '#fff6e8', eye: '#8bbf5a', nose: '#e2a39a', tailTip: '#c49a6c', seed: 97, muzzle: '#f5e6cf' },
  smoke: { base: '#55535c', belly: '#76747e', sheen: '#c9c8d6', sheenAmt: 0.4, eye: '#e2b23f', nose: '#3e3a40', seed: 101 },
  lilac: { base: '#a8a0ad', stripes: '#7d7482', belly: '#dcd5df', sheen: '#ffffff', eye: '#8fd0e8', nose: '#c99aa6', tailTip: '#7d7482', seed: 107, muzzle: '#dcd5df' },
  tuxedo: { base: '#1d1b22', belly: '#f1eee9', bellyWidth: 0.2, bellyNeck: true, socks: '#f1eee9', sheen: '#8a8aa8', eye: '#8be06a', nose: '#e7a0a8', seed: 61, muzzle: '#f1eee9' },
};

export class Cat {
  constructor(scene, { coat = COATS.socks, scale = 1, collar = false } = {}) {
    this.scene = scene;
    this.scale = scale;
    this.coat = coat;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.body = new THREE.Group();
    this.root.add(this.body);
    const phys = (o) => toonMat({ side: THREE.FrontSide, ...o });
    this.bodyMat = phys({ map: coatTexture(coat, 'body') });
    this.legMat = phys({ map: coatTexture(coat, 'leg') });
    const tailTex = coatTexture(coat, 'tail');
    tailTex.repeat.set(1, 1);
    this.tailMat = phys({ map: tailTex });
    this.furMat = phys({ color: coat.base, side: THREE.FrontSide });
    this.muzzleMat = coat.muzzle ? phys({ color: coat.muzzle, side: THREE.FrontSide }) : this.furMat;
    this.pawMat = phys({ color: coat.socks || coat.base, side: THREE.FrontSide });
    this.pinkMat = toonMat({ color: coat.base === COATS.socks.base ? '#4a3640' : '#e7a0a8', roughness: 0.9 });
    const furMat = this.furMat;
    const add = (parent, geo, mat, pos, scl) => {
      const m = new THREE.Mesh(geo, mat);
      if (pos) m.position.set(...pos);
      if (scl) m.scale.set(...scl);
      m.castShadow = true;
      parent.add(m);
      return m;
    };

    // spine nodes (animated), the skin is a seamless tube through them
    this.hips = new THREE.Group();
    this.hips.position.set(0, 0.208, -0.12);
    this.chest = new THREE.Group();
    this.chest.position.set(0, 0.218, 0.11);
    this.body.add(this.hips, this.chest);
    this.torsoTube = new Tube(26, 22, this.bodyMat);
    this.tailTube = new Tube(26, 12, this.tailMat);
    scene.add(this.torsoTube.mesh, this.tailTube.mesh);
    // shell fur over the seamless skin
    const sleek = coat === COATS.socks;
    const tip = sleek ? coat.sheen : null;
    this.furMats = [
      furMaterial(this.bodyMat, { length: (sleek ? 0.0045 : 0.0065) * scale, density: 420, densityV: 400, tipTint: tip }),
      furMaterial(this.tailMat, { length: (sleek ? 0.006 : 0.009) * scale, density: 240, densityV: 600, tipTint: tip }),
      furMaterial(this.legMat, { length: (sleek ? 0.003 : 0.0045) * scale, density: 180, densityV: 260, tipTint: tip }),
    ];
    this.shells = [furShells(scene, this.torsoTube, this.furMats[0]), furShells(scene, this.tailTube, this.furMats[1])].filter(Boolean);

    // neck + head
    this.neck = new THREE.Group();
    this.neck.position.set(0, 0.04, 0.05);
    this.chest.add(this.neck);
    this.head = new THREE.Group();
    this.head.position.set(0, 0.065, 0.055);
    this.head.scale.setScalar(1.14);
    this.neck.add(this.head);
    const H = this.head;
    // a slightly wedge-shaped, small head like a sleek real cat
    add(H, new THREE.SphereGeometry(0.052, 32, 24), furMat, [0, 0.006, -0.004], [1.04, 0.9, 1.0]);
    add(H, new THREE.SphereGeometry(0.03, 20, 16), furMat, [0.024, -0.017, 0.016], [0.95, 0.82, 0.95]);
    add(H, new THREE.SphereGeometry(0.03, 20, 16), furMat, [-0.024, -0.017, 0.016], [0.95, 0.82, 0.95]);
    add(H, new THREE.SphereGeometry(0.023, 16, 12), this.muzzleMat, [0.011, -0.024, 0.046], [1, 0.8, 0.95]);
    add(H, new THREE.SphereGeometry(0.023, 16, 12), this.muzzleMat, [-0.011, -0.024, 0.046], [1, 0.8, 0.95]);
    add(H, new THREE.SphereGeometry(0.02, 16, 12), furMat, [0, -0.002, 0.044], [0.9, 0.7, 1.1]); // nose bridge
    this.jaw = add(H, new THREE.SphereGeometry(0.018, 12, 10), this.muzzleMat, [0, -0.037, 0.036], [1, 0.6, 1.1]);
    add(H, new THREE.SphereGeometry(0.0075, 10, 8), toonMat({ color: coat.nose || '#3a2a30', roughness: 0.5 }), [0, -0.011, 0.066], [1.3, 0.75, 0.8]);
    // eyes: large round eyes with big, cute round pupils and wet highlights
    const eyeMat = new THREE.MeshPhysicalMaterial({ color: coat.eye, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, emissive: coat.eye, emissiveIntensity: 0.3 });
    const eyeMat2 = coat.eye2 ? new THREE.MeshPhysicalMaterial({ color: coat.eye2, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, emissive: coat.eye2, emissiveIntensity: 0.3 }) : eyeMat;
    const pupilMat = new THREE.MeshStandardMaterial({ color: '#030303', roughness: 0.2 });
    const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.lids = [];
    this.pupils = [];
    for (const sd of [1, -1]) {
      const eg = new THREE.Group();
      eg.position.set(sd * 0.024, 0.01, 0.043);
      eg.rotation.set(0, sd * 0.42, sd * -0.18);
      eg.scale.setScalar(coat.eyeScale ?? 1);
      H.add(eg);
      add(eg, new THREE.SphereGeometry(0.0158, 20, 16), sd > 0 ? eyeMat : eyeMat2, [0, 0, 0], [1.12, 0.82, 0.62]);
      this.pupils.push(add(eg, new THREE.SphereGeometry(0.016, 20, 16), pupilMat, [0, 0, 0.003], coat.pupil || [0.9, 0.74, 0.62]));
      add(eg, new THREE.SphereGeometry(0.0034, 10, 8), shineMat, [sd * 0.0045, 0.0045, 0.0106]);
      add(eg, new THREE.SphereGeometry(0.0017, 8, 6), shineMat, [-sd * 0.004, -0.004, 0.0104]);
      const lid = add(eg, new THREE.SphereGeometry(0.0174, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), furMat, [0, 0, 0], [1.15, 0.05, 0.72]);
      this.lids.push(lid);
    }
    // ears: tall, thin-walled, pink-grey inside with tufts
    this.ears = [];
    for (const sd of [1, -1]) {
      const ep = new THREE.Group();
      ep.position.set(sd * 0.03, 0.04, -0.01);
      H.add(ep);
      const eg = new THREE.ConeGeometry(0.028, 0.064, 16, 1, true);
      eg.translate(0, 0.032, 0);
      add(ep, eg, this.furMat, [0, 0, 0], [1, 1, 0.5]).material = phys({ color: coat.base, side: THREE.DoubleSide });
      const ig = new THREE.ConeGeometry(0.019, 0.046, 12);
      ig.translate(0, 0.024, 0);
      add(ep, ig, this.pinkMat, [0, 0.003, 0.0055], [1, 1, 0.22]);
      ep.rotation.set(-0.12, 0, sd * -0.28);
      ep.userData.side = sd;
      this.ears.push(ep);
    }
    // whiskers & eyebrow whiskers
    const wpos = [];
    for (const sd of [1, -1]) {
      for (let i = 0; i < 4; i++) wpos.push(sd * 0.02, -0.02 + i * 0.003, 0.056, sd * (0.095 + i * 0.004), -0.03 + i * 0.012, 0.05 - i * 0.01);
      wpos.push(sd * 0.022, 0.027, 0.045, sd * 0.05, 0.06, 0.055);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
    this.whiskers = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#f4f1ea', transparent: true, opacity: 0.7 }));
    H.add(this.whiskers);
    // collar
    this.collar = new THREE.Group();
    const cm = add(this.collar, new THREE.TorusGeometry(0.041, 0.0065, 8, 28), toonMat({ color: '#d8414a', roughness: 0.6 }));
    cm.rotation.x = Math.PI / 2 + 0.7;
    add(this.collar, new THREE.SphereGeometry(0.01, 12, 10), toonMat({ color: '#f2c94c', roughness: 0.3, metalness: 0.7 }), [0, -0.03, 0.038]);
    this.collar.position.set(0, 0.022, 0.018);
    this.neck.add(this.collar);
    this.collar.visible = collar;

    // tail: chain of nodes driving a smooth tube
    this.tail = [];
    let parent = this.hips;
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      g.position.set(0, i === 0 ? 0.025 : 0, i === 0 ? -0.07 : -0.024);
      parent.add(g);
      this.tail.push(g);
      parent = g;
    }

    // legs (world-space IK, skinned with tubes)
    this.legs = LEGS.map((L, i) => {
      const tube = new Tube(14, 14, this.legMat, { capEnd: true });
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.023, 18, 12), this.pawMat);
      paw.castShadow = true;
      scene.add(tube.mesh, paw);
      const sh = furShells(scene, tube, this.furMats[2]);
      if (sh) this.shells.push(sh);
      // toe beans/toes as small bumps on the front of the paw
      for (const tx of [-0.013, -0.0048, 0.0048, 0.013]) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), this.pawMat);
        toe.position.set(tx, -0.003, 0.018 - Math.abs(tx) * 0.35);
        toe.scale.set(1, 0.8, 1);
        toe.castShadow = true;
        paw.add(toe);
      }
      return {
        ...L, i, tube, paw,
        knee: new THREE.Vector3(), ankle: new THREE.Vector3(), rootW: new THREE.Vector3(), pawPos: new THREE.Vector3(),
        pos: new THREE.Vector3(), lift: new THREE.Vector3(), planted: true, inited: false,
        l1: L.front ? 0.09 : 0.096, l2: L.front ? 0.084 : 0.094,
        phaseWasStance: true, contact: new THREE.Vector3(), normal: new THREE.Vector3(0, 1, 0),
        onPlant: null, sample: { points: [] }, outward: new THREE.Vector3(),
      };
    });
    this.torsoSample = { points: [] };
    this.tailSample = { points: [] };

    this.mode = 'ground';
    this.phase = 0;
    this.time = Math.random() * 10;
    this.blinkT = 2;
    this.p = { crouch: 0, sit: 0, lie: 0, earsBack: 0, headDown: 0, tailUp: 0.5, eat: 0, scratch: 0, stretch: 0, dizzy: 0, tremble: 0, wiggle: 0, airPose: 0, spread: 0, kick: 0, mouth: 0, curl: 0, reach: 0, lookUp: 0, groom: 0, sniff: 0, hiss: 0, eyesShut: 0, arch: 0 };
    this.target = { ...this.p };
    this.lookAt = null;
    this.earTarget = null;
    this.breath = 0;
    this.breathScale = 1;
    this.breathRate = 1;
    this.prevYaw = 0;
    this.tailSide = 0;
    this.visible = true;
    this.headVisible = true;
    this.root.scale.setScalar(scale);
    // cats keep their own look: no snow settling on fur
    const mark = (m) => { if (m) m.userData.noWeather = true; };
    this.head.traverse((o) => { if (o.material) mark(o.material); });
    this.body.traverse((o) => { if (o.material) mark(o.material); });
    [this.bodyMat, this.legMat, this.tailMat, this.furMat, this.muzzleMat, this.pawMat, this.pinkMat, ...this.furMats].forEach(mark);
    // short fur on the head parts (skull, cheeks, muzzle, jaw, outer ears)
    const headFur = new Map();
    this.head.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      if (o.material !== this.furMat && o.material !== this.muzzleMat && o.material !== this.bodyMat) return;
      if (!headFur.has(o.material)) headFur.set(o.material, furMaterial(o.material, { length: (sleek ? 0.0028 : 0.0038), density: 140, densityV: 120, tipTint: tip }));
      furShellsForMesh(o, headFur.get(o.material));
    });
    headFur.forEach(mark);
    if (coat.split) this.applySplit(scene, headFur);
    // cel-shaded outlines (shells off): head/body parts, the animated skin tubes and the paws
    this.whiskers.userData.noOutline = true;
    this.lids.forEach((l) => (l.userData.noOutline = true));
    this.pupils.forEach((pp) => pp.parent.traverse((o) => (o.userData.noOutline = true))); // eyes stay exactly as in Kittypet
    const oc = coat.outline || shadeOf(coat.base, coat.base < '#444444' ? 0.6 : 0.62);
    addOutlines(this.root, 0.0024, oc);
    addOutlines(this.torsoTube.mesh, 0.0055 * scale / 2.4, oc);
    addOutlines(this.tailTube.mesh, 0.0045 * scale / 2.4, oc);
    for (const L of this.legs) { addOutlines(L.tube.mesh, 0.0045 * scale / 2.4, oc); addOutlines(L.paw, 0.0024, oc); }
  }

  // Cartoon "seeing birds" after a hard landing: three little birds circle above the head.
  updateDizzyBirds(dt) {
    const d = this.p.dizzy;
    if (d < 0.05 && !this.birds) return;
    if (!this.birds) {
      const g = new THREE.Group();
      const body = toonMat({ color: '#ffd84a', roughness: 0.6, emissive: '#5a4300', emissiveIntensity: 0.25 });
      const beak = toonMat({ color: '#ff8a3d', roughness: 0.5 });
      const eye = new THREE.MeshBasicMaterial({ color: '#1a1420' });
      this.birdList = [];
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Group();
        const torso = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), body);
        torso.scale.set(1, 0.9, 1.25);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), body);
        head.position.set(0, 0.009, 0.011);
        const bk = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.008, 8), beak);
        bk.rotation.x = Math.PI / 2;
        bk.position.set(0, 0.008, 0.021);
        b.add(torso, head, bk);
        for (const sx of [-1, 1]) {
          const e = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 6, 5), eye);
          e.position.set(sx * 0.0045, 0.012, 0.017);
          const w = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 6), body);
          w.scale.set(1.2, 0.25, 0.8);
          w.position.set(sx * 0.011, 0.003, -0.002);
          w.userData.sx = sx;
          b.add(e, w);
          b.userData.wings = (b.userData.wings || []).concat(w);
        }
        g.add(b);
        this.birdList.push(b);
      }
      this.head.add(g);
      g.position.set(0, 0.085, -0.005);
      this.birds = g;
    }
    this.birdT = (this.birdT || 0) + dt;
    const show = THREE.MathUtils.clamp((d - 0.05) * 2, 0, 1);
    this.birds.visible = show > 0.01;
    this.birds.scale.setScalar(show);
    this.birdList.forEach((b, i) => {
      const a = this.birdT * 3.2 + (i / 3) * Math.PI * 2;
      b.position.set(Math.cos(a) * 0.055, Math.sin(this.birdT * 6 + i * 2) * 0.008, Math.sin(a) * 0.055);
      b.rotation.y = -a; // face along the circle
      for (const w of b.userData.wings) w.rotation.z = w.userData.sx * Math.sin(this.birdT * 28 + i) * 0.7;
    });
  }

  // Two-tone coat split down the spine: every fur/skin material is tinted by which side of
  // the cat's body it is on (computed in the body's own space, so it follows every pose).
  applySplit(scene, headFur) {
    const U = {
      uSplitA: { value: new THREE.Color(this.coat.split[0]) },
      uSplitB: { value: new THREE.Color(this.coat.split[1]) },
      uBodyInv: { value: new THREE.Matrix4() },
    };
    this.splitU = U;
    const mats = new Set([this.bodyMat, this.legMat, this.furMat, this.muzzleMat, ...this.furMats.filter((m, i) => i !== 1), ...headFur.values()]);
    this.head.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.material.color.equals(new THREE.Color(this.coat.base)) && o.material !== this.pinkMat) mats.add(o.material); });
    for (const m of mats) {
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev.call(m, sh, r);
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vSplitW;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvSplitW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vSplitW; uniform vec3 uSplitA; uniform vec3 uSplitB; uniform mat4 uBodyInv;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            { vec3 bp = (uBodyInv * vec4(vSplitW, 1.0)).xyz;
              float s = smoothstep(-0.004, 0.004, bp.x + sin(bp.z * 160.0 + bp.y * 90.0) * 0.003);
              diffuseColor.rgb *= mix(uSplitA, uSplitB, s); }`);
      };
      m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + '|split';
      m.needsUpdate = true;
    }
  }

  meshes() {
    const m = [this.torsoTube.mesh, this.tailTube.mesh];
    for (const L of this.legs) m.push(L.tube.mesh, L.paw);
    return m.concat(this.shells);
  }

  setVisible(v) {
    this.visible = v;
    this.root.visible = v;
    for (const m of this.meshes()) m.visible = v;
  }

  // first-person: hide the head (and its shadow stays via a shadow-only copy is overkill; we just hide it)
  setHeadVisible(v) {
    this.headVisible = v;
    this.head.visible = v;
    this.collar.children.forEach((c) => (c.visible = v));
  }

  dispose() {
    this.scene.remove(this.root);
    for (const m of this.meshes()) this.scene.remove(m);
  }

  basis() {
    const q = this.root.quaternion;
    return {
      fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(q),
      up: new THREE.Vector3(0, 1, 0).applyQuaternion(q),
      side: new THREE.Vector3(1, 0, 0).applyQuaternion(q),
    };
  }

  toWorld(x, y, z, b) {
    const s = this.scale;
    return this.root.position.clone().addScaledVector(b.side, x * s).addScaledVector(b.up, y * s).addScaledVector(b.fwd, z * s);
  }

  snapLegs() {
    for (const L of this.legs) L.inited = false;
  }

  // ctx: { vel, groundAt(x,z,yHint) -> {y, normal}, wall:{point,normal}, hang:[pL,pR], stamina, dt }
  update(dt, ctx = {}) {
    if (this.splitU) this.splitU.uBodyInv.value.copy(this.body.matrixWorld).invert();
    this.time += dt;
    const p = this.p, T = this.target;
    for (const k in p) p[k] = damp(p[k], T[k], k === 'airPose' || k === 'spread' ? 8 : 6, dt);
    if (this.leapT != null) { this.leapT += dt; if (this.leapT > 0.8 || this.mode !== 'air') this.leapT = null; }
    const b = this.basis();
    const s = this.scale;
    const vel = ctx.vel || new THREE.Vector3();
    const mode = this.mode;

    // ---- yaw rate (for tail balance & turn stepping) ----
    const yaw = Math.atan2(b.fwd.x, b.fwd.z);
    let dyaw = yaw - this.prevYaw;
    if (dyaw > Math.PI) dyaw -= Math.PI * 2;
    if (dyaw < -Math.PI) dyaw += Math.PI * 2;
    this.prevYaw = yaw;
    const yawRate = dt > 0 ? dyaw / dt : 0;

    // ---- breathing ----
    this.breathRate = damp(this.breathRate, ctx.stamina !== undefined && ctx.stamina < 25 ? 3.2 : 1, 2, dt);
    this.breath += dt * this.breathRate * 2.2;
    const br = Math.sin(this.breath) * (this.breathRate > 2 ? 0.05 : 0.02);
    this.breathScale = 1 + br;

    // ---- body pose: height & pitch from the pose blend ----
    const crouchDrop = p.crouch * 0.085;
    const sitPitch = -p.sit * 0.62;
    let bodyY = 0 - crouchDrop - p.lie * 0.15 - p.sit * 0.02 + p.arch * 0.018;
    let pitch = sitPitch + p.eat * 0.25 + p.stretch * 0.42 - p.scratch * 0.55;
    // spine flex
    this.hips.position.set(Math.sin(this.time * 11) * 0.02 * p.wiggle, 0.208 - p.sit * 0.1 + p.arch * 0.012 + p.stretch * 0.035, -0.12 + p.sit * 0.04 + p.arch * 0.03);
    this.hips.rotation.set(-sitPitch * 0.9 + p.stretch * -0.4, Math.sin(this.time * 11) * 0.12 * p.wiggle, Math.sin(this.time * 11) * 0.32 * p.wiggle);
    this.chest.position.set(0, 0.218 + p.sit * 0.022 - p.stretch * 0.1 + p.arch * 0.01, 0.11 + p.reach * 0.035 - p.arch * 0.03);
    // climbing: the spine bunches up and arches during the gather, stretches long during the push
    const cl = this.climbBlend = damp(this.climbBlend || 0, mode === 'climb' && ctx.climbCycle != null ? 1 : 0, 6, dt);
    if (cl > 0.001) {
      const c = (ctx.climbCycle ?? this.lastClimbC ?? 0) % 1;
      if (ctx.climbCycle != null) this.lastClimbC = c;
      const compress = 0.5 + 0.5 * Math.sin(c * Math.PI * 2 + Math.PI);
      this.hips.position.z += compress * 0.035 * cl;
      this.hips.position.y += compress * 0.02 * cl;
      this.hips.rotation.x += -compress * 0.25 * cl;
      this.chest.position.y += (1 - compress) * 0.012 * cl;
      this.chest.position.z += (1 - compress) * 0.012 * cl;
      this.climbRoll = Math.sin(c * Math.PI * 2) * 0.09 * cl;
      this.climbTail = -Math.sin(c * Math.PI * 2) * 0.7 * cl;
    } else { this.climbRoll = 0; this.climbTail = 0; }

    // ---- head look ----
    let hy = 0, hp = 0;
    if (this.lookAt) {
      const headW = this.head.getWorldPosition(new THREE.Vector3());
      const d = this.lookAt.clone().sub(headW);
      const lf = d.dot(b.fwd), ls = d.dot(b.side), lu = d.dot(b.up);
      hy = THREE.MathUtils.clamp(Math.atan2(ls, Math.max(lf, 0.05)), -1.1, 1.1);
      hp = THREE.MathUtils.clamp(-Math.atan2(lu, Math.hypot(lf, ls)), -0.9, 0.8);
    }
    hp += p.groom * 0.55 + p.sniff * 0.9 + p.headDown * 0.7 + p.eat * (0.9 + Math.sin(this.time * 12) * 0.12) - p.lookUp * 0.9 + p.sit * 0.66 - p.scratch * 0.2;
    hy += Math.sin(this.time * 2.3) * 0.25 * p.dizzy + p.groom * (0.5 + Math.sin(this.time * 7) * 0.08);
    this.jawLick = p.groom * Math.max(0, Math.sin(this.time * 7));
    this.neck.rotation.x = damp(this.neck.rotation.x, hp * 0.5 - 0.15, 8, dt);
    this.neck.rotation.y = damp(this.neck.rotation.y, hy * 0.5, 8, dt);
    this.head.rotation.x = damp(this.head.rotation.x, hp * 0.5, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, hy * 0.5, 8, dt);
    this.head.rotation.z = Math.sin(this.time * 1.7) * 0.2 * p.dizzy;
    this.updateDizzyBirds(dt);
    this.jaw.position.y = -0.037 - (this.jawLick || 0) * 0.008 - p.mouth * 0.012 - p.eat * Math.max(0, Math.sin(this.time * 12)) * 0.008;

    // ---- blink ----
    this.blinkT -= dt;
    let lid = 0.05 + p.lie * 0.6 + p.dizzy * 0.35 + (ctx.stamina !== undefined && ctx.stamina < 15 ? 0.3 : 0);
    if (this.blinkT < 0.12) lid = 1;
    lid = Math.max(lid, p.eyesShut);
    if (this.blinkT < 0) this.blinkT = 1.5 + Math.random() * 4;
    for (const l of this.lids) l.scale.y = Math.min(1, lid);

    // ---- ears ----
    this.earTwitch = (this.earTwitch || 0) - dt;
    this.ears.forEach((e, i) => {
      const sd = e.userData.side;
      let yawE = 0;
      if (this.earTarget) {
        const hw = this.head.getWorldPosition(new THREE.Vector3());
        const d = this.earTarget.clone().sub(hw);
        yawE = THREE.MathUtils.clamp(Math.atan2(d.dot(b.side), d.dot(b.fwd)) * 0.6, -0.9, 0.9);
      }
      let tw = 0;
      if (this.earTwitch < 0 && Math.random() < 0.01) this.earTwitch = 0.25;
      if (this.earTwitch > 0 && i === Math.floor(this.time) % 2) tw = Math.sin(this.earTwitch * 60) * 0.25;
      const back = p.earsBack;
      e.rotation.x = damp(e.rotation.x, -0.15 - back * 0.9 + (mode === 'air' ? -0.6 : 0), 10, dt);
      e.rotation.z = damp(e.rotation.z, sd * (-0.32 - back * 0.7), 10, dt);
      e.rotation.y = damp(e.rotation.y, yawE + tw + (mode === 'air' ? Math.sin(this.time * 30) * 0.15 : 0), 12, dt);
    });

    // ---- body placement depends on mode ----
    let up = b.up;
    if (mode === 'climb' || mode === 'hang') bodyY -= 0.05;
    this.body.position.y = damp(this.body.position.y, bodyY, 12, dt);

    // ---- legs ----
    this.root.updateMatrixWorld(true);
    this.updateLegs(dt, ctx, b, vel, yawRate);

    // body pitch from feet in ground mode (slopes / steps)
    if (mode === 'ground') {
      const fr = (this.legs[0].pos.clone().add(this.legs[1].pos)).multiplyScalar(0.5);
      const hi = (this.legs[2].pos.clone().add(this.legs[3].pos)).multiplyScalar(0.5);
      const dh = fr.clone().sub(hi).dot(up);
      const dl = Math.max(0.1, fr.clone().sub(hi).dot(b.fwd));
      pitch += THREE.MathUtils.clamp(-Math.atan2(dh, dl), -0.6, 0.6) * (1 - p.sit) * (1 - p.lie);
      // gait bob
      const sp = vel.length();
      this.body.position.y += Math.abs(Math.sin(this.phase * Math.PI * 2)) * Math.min(sp, 3) * 0.006;
    }
    this.body.rotation.x = damp(this.body.rotation.x, pitch + (mode === 'air' ? THREE.MathUtils.clamp(-vel.y * 0.12, -0.7, 0.7) : 0), 10, dt);
    this.body.rotation.z = Math.sin(this.time * 40) * 0.01 * p.tremble + (this.climbRoll || 0);

    // ---- tail ----
    this.tailSide = damp(this.tailSide, THREE.MathUtils.clamp(-yawRate * 0.15 + (ctx.balance || 0) + (this.climbTail || 0), -1, 1), 4, dt);
    const sp = vel.length();
    const tailBase = mode === 'climb' ? -0.2 : mode === 'air' ? 0.2 + p.spread * 0.6 : (p.tailUp - 0.5) * 1.6 + Math.min(sp, 3) * 0.1;
    this.tail.forEach((g, i) => {
      const t = i / this.tail.length;
      const wave = Math.sin(this.time * (1.6 + p.crouch * 5) - i * 0.45) * (0.08 + t * 0.12 + p.crouch * 0.06);
      const curl = (p.lie + p.sit) * 0.35 + p.curl * 0.3;
      let rx = i === 0 ? -tailBase - 0.25 : (0.1 + p.crouch * 0.04 - (p.tailUp - 0.5) * 0.12) * (1 - curl) + (mode === 'air' ? Math.sin(this.time * 20 + i) * 0.1 : 0);
      if (i > 0 && p.tailUp > 0.8) rx -= 0.04 * (i > 7 ? -2 : 1);
      let ry = wave + this.tailSide * 0.18 + curl * 0.32 * (i > 2 ? 1 : 0);
      g.rotation.x = damp(g.rotation.x, rx, 10, dt);
      g.rotation.y = damp(g.rotation.y, ry, 10, dt);
    });
    this.updateSkin(b);
    // fur flows back against motion and with the wind
    const flow = this.furMats[0].userData.fur.uFlow.value;
    flow.set(-vel.x * 0.35 + 0.15, 0, -vel.z * 0.35);
    for (const fm of this.furMats) fm.userData.fur.uFlow.value.copy(flow);
  }

  legRootWorld(L, b) {
    const node = L.front ? this.chest : this.hips;
    const local = new THREE.Vector3(L.root[0], 0, L.front ? 0.025 : -0.02);
    local.y = (L.front ? -0.03 : -0.01);
    return node.localToWorld(local);
  }

  updateLegs(dt, ctx, b, vel, yawRate) {
    const s = this.scale;
    const p = this.p;
    const mode = this.mode;
    const speed = vel.length();
    // choose gait
    let gait = GAITS.walk;
    if (mode === 'climb') gait = GAITS.climb;
    else if (speed > 3.4) gait = GAITS.gallop;
    else if (speed > 0.8) gait = GAITS.trot;
    // stride = distance covered per full step cycle. Short, quick steps suit the short legs:
    // long strides made the hind legs over-reach and the body sag and wobble.
    const stride = mode === 'climb' ? Math.min(0.17 + speed * 0.17, 0.75) * s * 2 : speed > 3.4 ? (speed / 2.0) * s // gallop: big bounds at ~3 per second, not a fast patter
      : (speed > 0.8 ? 0.82 : 0.5) * s; // fixed step length the legs can really reach: leg speed follows body speed, paws never slide
    const effSpeed = Math.max(speed, Math.abs(yawRate) * 0.08, ctx.forceStep ? 0.3 : 0);
    const climbDriven = mode === 'climb' && ctx.climbCycle != null;
    const moving = climbDriven || effSpeed > 0.04;
    if (climbDriven) this.phase = ctx.climbCycle % 1;
    else if (moving) this.phase = (this.phase + (effSpeed / stride) * dt) % 1;
    // slow walks: keep each paw's swing short and snappy (~0.3 s) and let it rest on the ground longer,
    // instead of floating through the air for a whole second
    if (mode === 'ground' && (gait === GAITS.walk || gait === GAITS.trot)) {
      const isWalk = gait === GAITS.walk;
      gait = { off: gait.off, duty: THREE.MathUtils.clamp(1 - 0.36 * (effSpeed / stride), gait.duty, 0.78) };
      this._walkGait = isWalk ? gait : null;
    } else this._walkGait = null;

    for (const L of this.legs) {
      const rootW = this.legRootWorld(L, b);
      let target = null;
      const lowS = ctx.stamina !== undefined && ctx.stamina < 20;

      if (mode === 'ground' || mode === 'climb') {
        // home position under the shoulder/hip
        const splay = mode === 'climb' ? 1.9 : 1 + p.lie * 0.3;
        const fwdOff = (L.front ? 0.135 : -0.13) + (L.front ? p.reach * 0.06 : 0) + (!L.front ? p.crouch * 0.035 + p.sit * 0.13 : 0) + (L.front ? -p.sit * 0.145 + p.lie * 0.07 : p.lie * 0.08);
        let home = this.root.position.clone()
          .addScaledVector(b.side, L.root[0] * splay * s)
          .addScaledVector(b.fwd, fwdOff * s);
        let plane = null;
        if (mode === 'climb' && ctx.wall) {
          plane = ctx.wall;
          home.sub(tmpV.copy(plane.normal).multiplyScalar(home.clone().sub(plane.point).dot(plane.normal)));
        } else if (ctx.groundAt) {
          const g = ctx.groundAt(home.x, home.z, this.root.position.y + 0.3);
          if (g !== null && Math.abs(g - this.root.position.y) < 0.45) home.y = g;
          else home.y = this.root.position.y;
        }
        let lead = vel.clone().multiplyScalar((gait.duty / Math.max(effSpeed / stride, 0.5)) * 0.5);
        if (climbDriven && ctx.climbVel && ctx.climbVel.lengthSq() > 1e-4) lead = ctx.climbVel.clone().setLength(0.17 * s * 0.6);
        const leadMax = Math.min(stride * 0.6, (this._walkGait ? 0.23 : 0.34) * s); // walking: paws land just ahead, under the body
        if (lead.length() > leadMax) lead.setLength(leadMax);
        const swingTarget = home.clone().add(lead);
        if (plane) {
          swingTarget.sub(tmpV.copy(plane.normal).multiplyScalar(swingTarget.clone().sub(plane.point).dot(plane.normal)));
          // grip brick courses: snap height to the mortar lines (0.075 m)
          if (Math.abs(plane.normal.y) < 0.3 && ctx.snapBricks) swingTarget.y = Math.round(swingTarget.y / 0.075) * 0.075 + 0.005;
        } else if (ctx.groundAt) {
          const g = ctx.groundAt(swingTarget.x, swingTarget.z, this.root.position.y + 0.3);
          if (g !== null && Math.abs(g - this.root.position.y) < 0.45) swingTarget.y = g;
          else swingTarget.y = home.y;
        }
        if (!L.inited) { L.pos.copy(home); L.inited = true; L.planted = true; }

        const ph = (this.phase + gait.off[L.i]) % 1;
        const stance = ph < gait.duty;
        const reachLim = Math.min(stride * 0.9 + 0.09 * s, (this._walkGait ? 0.25 : 0.38) * s);
        const tooFar = L.pos.distanceTo(home) > reachLim;
        if (!moving) {
          if (L.pos.distanceTo(home) > 0.05 * s && !L.settling) {
            const others = this.legs.filter((o) => o.settling).length;
            if (others === 0) { L.settling = 0.0001; L.lift.copy(L.pos); L.settleTarget = home.clone(); }
          }
          if (L.settling) {
            L.settling += dt * 6;
            const t = Math.min(1, L.settling);
            L.pos.lerpVectors(L.lift, L.settleTarget, smoothstep(t)).addScaledVector(plane ? plane.normal : b.up, Math.sin(t * Math.PI) * 0.03 * s);
            if (t >= 1) { L.settling = 0; if (L.onPlant) L.onPlant(L); }
          }
        } else {
          L.settling = 0;
          if (stance) {
            if (!L.phaseWasStance) { if (L.onPlant) L.onPlant(L); }
            L.phaseWasStance = true;
            // a planted paw that has been left behind glides along at the edge of its reach
            // (no quick extra steps, so the legs keep the slow stride rhythm)
            if (tooFar) {
              if (mode === 'ground' && speed < 3.4) L.pos.sub(home).setLength(reachLim).add(home);
              else L.pos.lerp(home, 1 - Math.exp(-20 * dt));
            }
          } else {
            if (L.phaseWasStance) { L.lift.copy(L.pos); L.phaseWasStance = false; }
            const t = (ph - gait.duty) / (1 - gait.duty);
            const liftH = (mode === 'climb' ? 0.035 : 0.05 + Math.min(speed, 4) * 0.012) * s;
            L.pos.lerpVectors(L.lift, swingTarget, smoothstep(t));
            // paws pop up off the ground right away and come down late, so they never skim or drag
            L.pos.addScaledVector(plane ? plane.normal : b.up, (mode === 'ground' ? Math.pow(Math.sin(t * Math.PI), 0.45) : Math.sin(t * Math.PI)) * liftH * (mode === 'ground' && !L.front ? 1.25 : 1));
            if (mode === 'ground' && gait === this._walkGait) {
              if (L.front) {
                // fore paw: wrist folds and the paw tucks up and back under the elbow, then the
                // leg unfolds and reaches out ahead before planting
                const tuck = Math.sin(Math.min(t / 0.6, 1) * Math.PI);
                const reach = Math.sin(THREE.MathUtils.clamp((t - 0.45) / 0.55, 0, 1) * Math.PI);
                L.pos.addScaledVector(b.up, tuck * 0.045 * s).addScaledVector(b.fwd, -tuck * 0.05 * s + reach * 0.035 * s);
              } else {
                // hind paw: hock flexes, the paw stays back a moment then swings through under the body
                const flex = Math.sin(Math.min(t / 0.5, 1) * Math.PI);
                L.pos.addScaledVector(b.up, flex * 0.03 * s).addScaledVector(b.fwd, -flex * 0.03 * s);
              }
            }
            // searching paw when exhausted
            if (lowS && mode === 'climb') L.pos.addScaledVector(b.side, Math.sin(this.time * 25 + L.i) * 0.012);
          }
        }
        target = L.pos.clone();
        // poses override parts of the gait
        if (p.scratch > 0.05 && L.front) {
          const sc = this.toWorld(L.root[0] * 1.2, 0.33 + Math.sin(this.time * 9 + L.i * Math.PI) * 0.07, 0.26, b);
          target.lerp(sc, p.scratch);
        }
        if (p.eat > 0.05 && L.front) {
          target.lerp(this.toWorld(L.root[0] * 1.1, 0, 0.2, b), p.eat * 0.6);
        }
        if (p.groom > 0.05 && L.i === 0) {
          const mouth = this.head.localToWorld(new THREE.Vector3(0.012, -0.05 - Math.sin(this.time * 7) * 0.012, 0.03));
          target.lerp(mouth, p.groom);
        }
        if (p.stretch > 0.05 && L.front) target.lerp(this.toWorld(L.root[0], 0, 0.36, b), p.stretch);
        if (p.lie > 0.05) {
          const tuck = this.toWorld(L.root[0] * 1.15, 0.01, L.front ? 0.2 : -0.02, b);
          target.lerp(tuck, p.lie);
        }
        if (p.wiggle > 0.5 && !L.front && mode === 'ground') {
          target.addScaledVector(b.up, Math.max(0, Math.sin(this.time * 11 + (L.side > 0 ? 0 : Math.PI))) * 0.018 * s * (p.wiggle - 0.5) * 2);
        }
        if (p.reach > 0.05 && L.front && mode === 'ground') {
          target.lerp(this.toWorld(L.root[0] * 1.1, 0.25 + Math.sin(this.time * 4 + L.i) * 0.05, 0.25, b), p.reach);
        }
      } else if (mode === 'air') {
        const sp = p.spread;
        const fwdT = L.front ? this.toWorld(L.root[0] * 1.2, 0.12, 0.34, b) : this.toWorld(L.root[0] * 1.2, 0.17, -0.36, b);
        const spread = this.toWorld(L.root[0] * 3.2, 0.2 + Math.sin(this.time * 14 + L.i) * 0.03, L.front ? 0.22 : -0.2, b);
        const tuck = this.toWorld(L.root[0], 0.08, L.front ? 0.15 : -0.1, b);
        target = tuck.clone().lerp(fwdT, p.airPose).lerp(spread, sp);
        // pounce launch: hind legs spring back to push off, front legs tilt back then shoot forward
        if (this.leapT != null) {
          const t = this.leapT;
          if (L.front) {
            const back = this.toWorld(L.root[0] * 1.1, 0.04, 0.0, b);
            const shoot = this.toWorld(L.root[0] * 1.0, 0.16, 0.44, b);
            const k1 = smoothstep(Math.min(1, t / 0.1)), k2 = smoothstep(THREE.MathUtils.clamp((t - 0.1) / 0.14, 0, 1));
            const k3 = smoothstep(THREE.MathUtils.clamp((t - 0.45) / 0.25, 0, 1));
            target = target.clone().lerp(back, k1 * (1 - k2)).lerp(shoot, k2 * (1 - k3));
          } else {
            const push = this.toWorld(L.root[0] * 0.9, -0.04, -0.46, b);
            const k1 = smoothstep(Math.min(1, t / 0.08));
            const k3 = smoothstep(THREE.MathUtils.clamp((t - 0.25) / 0.3, 0, 1));
            target = target.clone().lerp(push, k1 * (1 - k3));
          }
        }
        // panicked flailing: legs kick up and down, diagonal pairs opposite
        if (p.kick > 0.01) {
          const ph = this.time * 17 + (L.i === 0 || L.i === 3 ? 0 : Math.PI);
          target.addScaledVector(b.up, Math.sin(ph) * 0.07 * p.kick * s).addScaledVector(b.fwd, Math.cos(ph) * 0.04 * p.kick * s * (L.front ? 1 : -1));
        }
        L.pos.copy(target);
        L.inited = false;
      } else if (mode === 'hang') {
        if (L.front && ctx.hang) {
          target = ctx.hang[L.side > 0 ? 0 : 1].clone();
        } else {
          // hind paws scrabble against the wall
          const scr = Math.sin(this.time * (ctx.scrabble ? 18 : 3) + L.i * 2) * (ctx.scrabble ? 0.05 : 0.01);
          target = this.toWorld(L.root[0] * 1.6, 0.0, -0.16 + scr, b);
          if (ctx.wall) target.sub(tmpV.copy(ctx.wall.normal).multiplyScalar(target.clone().sub(ctx.wall.point).dot(ctx.wall.normal)));
        }
        L.pos.copy(target);
        L.inited = false;
      } else {
        // 'pose' mode: targets provided externally
        target = (ctx.pawTargets && ctx.pawTargets[L.i]) || this.toWorld(L.root[0], 0, L.front ? 0.135 : -0.13, b);
        L.pos.copy(target);
        L.inited = false;
      }
      this.placeLeg(L, rootW, target, b);
    }
  }

  placeLeg(L, rootW, target, b) {
    const s = this.scale;
    let up = b.up;
    const climbing = this.mode === 'climb' || this.mode === 'hang';
    // digitigrade foot: wrist/hock sits above and behind the paw
    const footUp = climbing ? up : (this.mode === 'air' ? up : Y);
    const ankle = target.clone().addScaledVector(footUp, (L.front ? 0.03 : 0.064) * s).addScaledVector(b.fwd, (L.front ? -0.004 : -0.03) * s);
    const hint = b.fwd.clone().multiplyScalar(L.front ? -1 : 1).addScaledVector(b.side, L.side * 0.15);
    const knee = solveIK(rootW, ankle, L.l1 * s, L.l2 * s, hint, new THREE.Vector3());
    // keep the ankle reachable (IK clamps)
    const reach = (L.l1 + L.l2) * s * 0.999;
    const realAnkle = ankle.clone();
    if (realAnkle.distanceTo(rootW) > reach) realAnkle.sub(rootW).setLength(reach).add(rootW);
    const pawPos = realAnkle.distanceTo(ankle) > 1e-4 ? target.clone().add(realAnkle.clone().sub(ankle)) : target;
    L.rootW.copy(rootW);
    L.knee.copy(knee);
    L.ankle.copy(realAnkle);
    L.pawPos.copy(pawPos);
    L.paw.position.copy(pawPos).addScaledVector(climbing ? up : Y, 0.006 * s);
    L.paw.quaternion.copy(this.root.quaternion);
    L.paw.scale.setScalar(s).multiply(new THREE.Vector3(1, 0.55, 1.3));
    L.contact.copy(pawPos);
  }

  // Rebuild the seamless skin (torso+neck, tail, legs) from the animated skeleton.
  updateSkin(b) {
    const s = this.scale;
    this.root.updateMatrixWorld(true);
    const W = (node, x, y, z) => node.localToWorld(new THREE.Vector3(x, y, z));
    const hipsC = W(this.hips, 0, 0, -0.005);
    const chestC = W(this.chest, 0, -0.004, 0);
    // arched-back stretch: the middle of the spine bows up high like a little bridge
    const waist = hipsC.clone().lerp(chestC, 0.5).addScaledVector(b.up, (-0.004 + this.p.arch * 0.085) * s);
    const br = this.breathScale;
    const ctrl = [
      W(this.hips, 0, 0.004, -0.078),
      hipsC,
      waist,
      chestC,
      W(this.chest, 0, 0.006, 0.05),
      W(this.neck, 0, 0.018, 0.012),
      W(this.head, 0, -0.012, -0.028),
    ];
    sampleCurve(ctrl, {
      r: [0.037, 0.075, 0.07 * (1 + (br - 1) * 0.5), 0.078 * br, 0.065, 0.047, 0.039].map((v) => v * s),
      w: [0.95, 1.0, 0.84, 0.8, 0.8, 0.92, 1.0],
      h: [0.92, 1.0, 1.04, 1.06, 1.02, 1.0, 1.0],
    }, 26, this.torsoSample);
    const ts = this.torsoSample;
    this.torsoTube.update(ts.points, ts.r, b.up, ts.w, ts.h);
    // melt the neck into the head: end-ring normals lean toward the head's own roundness
    const spine = chestC.clone().sub(hipsC).normalize();
    blendRingNormals(this.torsoTube, false, 4, W(this.head, 0, -0.005, -0.01), null);

    // tail
    const tctrl = [W(this.hips, 0, 0.012, -0.05)];
    for (const g of this.tail) tctrl.push(g.getWorldPosition(new THREE.Vector3()));
    const last = this.tail[this.tail.length - 1];
    tctrl.push(W(last, 0, 0, -0.02));
    const n = tctrl.length;
    const tr = tctrl.map((_, i) => {
      const t = i / (n - 1);
      return (0.024 - t * 0.008 - (t > 0.85 ? (t - 0.85) * 0.08 : 0)) * s;
    });
    sampleCurve(tctrl, { r: tr }, 26, this.tailSample);
    this.tailTube.update(this.tailSample.points, this.tailSample.r, b.up);
    blendRingNormals(this.tailTube, true, 5, hipsC, spine);

    // legs
    for (const L of this.legs) {
      const inner = L.rootW.clone().addScaledVector(b.up, (L.front ? 0.03 : 0.045) * s).addScaledVector(b.side, -L.side * (L.front ? 0.025 : 0.032) * s);
      const pts = [inner, L.rootW, L.knee, L.ankle, L.pawPos];
      const radii = L.front ? [0.044, 0.04, 0.03, 0.021, 0.019] : [0.05, 0.05, 0.034, 0.024, 0.019];
      // low tension: firm, straight bones with gently rounded joints (no overshoot wiggles)
      sampleCurve(pts, { r: radii.map((v) => v * s) }, 14, L.sample, { type: 'catmullrom', tension: 0.04 });
      // side axis as the frame reference: a leg never points sideways, so the skin never twists
      // reference points outward for each leg: coat colour outside, belly colour on the inner side
      L.tube.update(L.sample.points, L.sample.r, L.outward.copy(b.side).multiplyScalar(L.side));
      // the top of each leg takes on the body's surface direction, so there is no crease where it joins
      blendRingNormals(L.tube, true, 6, L.front ? chestC : hipsC, spine);
    }
  }
}
