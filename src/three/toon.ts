// Cel-shading helpers: flat solid colour bands with crisp shadows, in a warm pastel palette.
import * as THREE from 'three';

let gradient: THREE.DataTexture | null = null;
/** 3-band toon ramp: shadow / mid / lit, with hard steps (no gradients). */
export function toonRamp() {
  if (gradient) return gradient;
  const data = new Uint8Array([120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

const cache = new Map<string, THREE.MeshToonMaterial>();
/** Shared flat-shaded toon material per colour (cached, so scenes stay cheap). */
export function toon(color: string, opts: { emissive?: string; emissiveIntensity?: number; map?: THREE.Texture; transparent?: boolean; opacity?: number; side?: THREE.Side; key?: string } = {}) {
  const key = opts.key ?? `${color}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? ''}|${opts.opacity ?? ''}|${opts.side ?? ''}|${opts.map ? opts.map.uuid : ''}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color,
      gradientMap: toonRamp(),
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : undefined,
      emissiveIntensity: opts.emissiveIntensity ?? 1,
      map: opts.map,
      transparent: opts.transparent || (opts.opacity ?? 1) < 1,
      opacity: opts.opacity ?? 1,
      side: opts.side ?? THREE.FrontSide,
    });
    // low-poly look: every face is one flat colour
    (m as THREE.MeshToonMaterial & { flatShading: boolean }).flatShading = true;
    cache.set(key, m);
  }
  return m;
}

/** Cozy pastel palette with bright pops of colour. */
export const P = {
  ink: '#2b2234',
  outline: '#3a2c3f',
  cat: '#211d28',
  catLight: '#3a3445',
  eye: '#7ee06a',
  eyeDeep: '#3fae4f',
  pine: '#ffd24a',
  pineDark: '#e8a72a',
  pineLeaf: '#4fbf62',
  pineLeafDark: '#2f9a4c',
  cream: '#fff4de',
  peach: '#ffc9a8',
  coral: '#ff8f7a',
  pink: '#ffb3c7',
  mint: '#a8e6cf',
  mintDeep: '#6fcfab',
  sky: '#9fdcff',
  lavender: '#c9b8ff',
  lilac: '#e3d6ff',
  wood: '#d8a26e',
  woodDark: '#b07a4d',
  woodLight: '#f0c896',
  wall: '#fff0d6',
  floor: '#f2c98f',
  white: '#fffaf2',
  grey: '#cfc8d6',
  greyDark: '#8f88a0',
  red: '#ff6b6b',
  blue: '#7cc4ff',
  orange: '#ffa94d',
  orangeTabby: '#f59e45',
  orangeStripe: '#cc6a23',
  green: '#7fd17f',
  yellow: '#ffe066',
  dog: '#e9b76f',
  dogDark: '#c48a44',
};

/** Canvas texture helper (signs, patterns). Waits for the cartoon font to be ready. */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const redraw = () => {
    ctx.clearRect(0, 0, w, h);
    draw(ctx);
    t.needsUpdate = true;
  };
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(redraw);
  return t;
}

let pineTex: THREE.Texture | null = null;
/** The criss-cross diamond skin of a pineapple. */
export function pineappleTexture() {
  if (pineTex) return pineTex;
  pineTex = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = P.pine;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = P.pineDark;
    ctx.lineWidth = 9;
    for (let i = -256; i < 512; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 256, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9861c';
    for (let y = 0; y < 256; y += 48) for (let x = 0; x < 256; x += 48) {
      ctx.beginPath();
      ctx.arc(x + 24, y + 24 + ((x / 48) % 2 ? 0 : 0), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  pineTex.wrapS = pineTex.wrapT = THREE.RepeatWrapping;
  return pineTex;
}

/** Text sign texture using the cartoon font. */
const signCache = new Map<string, THREE.Texture>();
export function signTexture(text: string, opts: { bg?: string; fg?: string; w?: number; h?: number; size?: number; border?: string } = {}) {
  const key = text + JSON.stringify(opts);
  const hit = signCache.get(key);
  if (hit) return hit;
  const w = opts.w ?? 512, h = opts.h ?? 192;
  const tex = canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = opts.bg ?? P.cream;
    ctx.fillRect(0, 0, w, h);
    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);
    }
    ctx.fillStyle = opts.fg ?? P.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    let size = opts.size ?? Math.min(h / (lines.length * 1.25), 90);
    ctx.font = `${size}px "Luckiest Guy", "Fredoka", system-ui, sans-serif`;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest > w * 0.9) {
      size *= (w * 0.9) / widest;
      ctx.font = `${size}px "Luckiest Guy", "Fredoka", system-ui, sans-serif`;
    }
    lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.06));
  });
  signCache.set(key, tex);
  return tex;
}
