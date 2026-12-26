// A smooth, seamless tube whose centreline and radii are updated every frame.
// Used for cat torsos, legs and tails so bodies bend organically instead of looking segmented.
import * as THREE from 'three';

const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), tmp = new THREE.Vector3();

export class Tube {
  // rings: samples along the tube, segs: radial segments
  constructor(rings, segs, material, { colors = null, capStart = true, capEnd = true } = {}) {
    this.rings = rings;
    this.segs = segs;
    const vCount = rings * (segs + 1) + 2;
    const pos = new Float32Array(vCount * 3);
    const nor = new Float32Array(vCount * 3);
    const uv = new Float32Array(vCount * 2);
    const idx = [];
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s <= segs; s++) {
        const i = r * (segs + 1) + s;
        uv[i * 2] = s / segs;
        uv[i * 2 + 1] = r / (rings - 1);
        if (r < rings - 1 && s < segs) {
          const a = i, b = i + segs + 1, c = i + 1, d = i + segs + 2;
          idx.push(a, c, b, c, d, b);
        }
      }
    }
    this.capA = rings * (segs + 1);
    this.capB = this.capA + 1;
    if (capStart) for (let s = 0; s < segs; s++) idx.push(this.capA, s, s + 1);
    if (capEnd) {
      const base = (rings - 1) * (segs + 1);
      for (let s = 0; s < segs; s++) idx.push(this.capB, base + s + 1, base + s);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (colors) {
      // colors(t along, u around) -> THREE.Color ; baked once
      const col = new Float32Array(vCount * 3);
      for (let r = 0; r < rings; r++) for (let s = 0; s <= segs; s++) {
        const c = colors(r / (rings - 1), s / segs);
        col.set([c.r, c.g, c.b], (r * (segs + 1) + s) * 3);
      }
      const c0 = colors(0, 0.5), c1 = colors(1, 0.5);
      col.set([c0.r, c0.g, c0.b], this.capA * 3);
      col.set([c1.r, c1.g, c1.b], this.capB * 3);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.geo = g;
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.cos = [];
    this.sin = [];
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      this.cos.push(Math.cos(a));
      this.sin.push(Math.sin(a));
    }
  }

  // points: Vector3[rings]; radii: number[rings]; widths: number[rings] (x scale), heights (y scale); up: reference vector
  update(points, radii, up, widths = null, heights = null) {
    const P = this.geo.attributes.position.array;
    const Nn = this.geo.attributes.normal.array;
    const R = this.rings, S = this.segs;
    for (let r = 0; r < R; r++) {
      const p = points[r];
      if (r === 0) T.subVectors(points[1], points[0]);
      else if (r === R - 1) T.subVectors(points[R - 1], points[R - 2]);
      else T.subVectors(points[r + 1], points[r - 1]);
      T.normalize();
      N.copy(up).addScaledVector(T, -up.dot(T));
      if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(T, -T.z);
      N.normalize();
      B.crossVectors(T, N);
      const rad = radii[r];
      const w = widths ? widths[r] : 1, h = heights ? heights[r] : 1;
      for (let s = 0; s <= S; s++) {
        const c = this.cos[s], sn = this.sin[s];
        const i = (r * (S + 1) + s) * 3;
        P[i] = p.x + (N.x * c * h + B.x * sn * w) * rad;
        P[i + 1] = p.y + (N.y * c * h + B.y * sn * w) * rad;
        P[i + 2] = p.z + (N.z * c * h + B.z * sn * w) * rad;
        tmp.set(N.x * c / h + B.x * sn / w, N.y * c / h + B.y * sn / w, N.z * c / h + B.z * sn / w).normalize();
        Nn[i] = tmp.x; Nn[i + 1] = tmp.y; Nn[i + 2] = tmp.z;
      }
    }
    // caps: slightly beyond the end points for rounded ends
    const a = points[0], b = points[R - 1];
    const ta = tmp.subVectors(points[0], points[1]).normalize();
    P[this.capA * 3] = a.x + ta.x * radii[0] * 0.6;
    P[this.capA * 3 + 1] = a.y + ta.y * radii[0] * 0.6;
    P[this.capA * 3 + 2] = a.z + ta.z * radii[0] * 0.6;
    Nn.set([ta.x, ta.y, ta.z], this.capA * 3);
    const tb = tmp.subVectors(points[R - 1], points[R - 2]).normalize();
    P[this.capB * 3] = b.x + tb.x * radii[R - 1] * 0.6;
    P[this.capB * 3 + 1] = b.y + tb.y * radii[R - 1] * 0.6;
    P[this.capB * 3 + 2] = b.z + tb.z * radii[R - 1] * 0.6;
    Nn.set([tb.x, tb.y, tb.z], this.capB * 3);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }
}

// Sample a smooth curve through control points with per-point values interpolated alongside.
const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3()], false, 'centripetal');
export function sampleCurve(ctrl, values, n, out, { type = 'centripetal', tension = 0.5 } = {}) {
  curve.points = ctrl;
  curve.curveType = type;
  curve.tension = tension;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    if (!out.points[i]) out.points[i] = new THREE.Vector3();
    curve.getPoint(t, out.points[i]);
    const f = t * (ctrl.length - 1);
    const k = Math.min(Math.floor(f), ctrl.length - 2);
    const u = f - k;
    for (const key in values) {
      const v = values[key];
      out[key] = out[key] || [];
      out[key][i] = v[k] + (v[k + 1] - v[k]) * (u * u * (3 - 2 * u));
    }
  }
  return out;
}
