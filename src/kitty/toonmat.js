// Toon materials + inverted-hull outlines for the ported Kittypet cat.
import * as THREE from 'three';
import { toonRamp } from '../three/toon';

export function toonMat(o = {}) {
  const { roughness, sheen, sheenColor, sheenRoughness, metalness, clearcoat, clearcoatRoughness, shadowSide, ...rest } = o;
  return new THREE.MeshToonMaterial({ gradientMap: toonRamp(), ...rest });
}

const outlineMats = new Map();
export function outlineMat(thick, color = '#2b2033') {
  const key = thick + color;
  let m = outlineMats.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${thick.toFixed(5)};`);
    };
    m.customProgramCacheKey = () => 'ol' + thick;
    outlineMats.set(key, m);
  }
  return m;
}

/** Give every mesh under `obj` a thin dark back-face hull (shares geometry, so animated tubes follow). */
/** Outline colour: a darker shade of the fur. */
export function shadeOf(hex, k = 0.55) {
  return '#' + new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(k * k).convertLinearToSRGB().getHexString();
}

export function addOutlines(obj, thick = 0.0022, color) {
  const list = [];
  obj.traverse((o) => { if (o.isMesh && !o.userData.noOutline && !o.userData.isOutline) list.push(o); });
  for (const o of list) {
    const h = new THREE.Mesh(o.geometry, outlineMat(thick, color));
    h.userData.isOutline = true;
    h.castShadow = false;
    h.raycast = () => {};
    o.add(h);
  }
}
