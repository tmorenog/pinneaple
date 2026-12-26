// iOS Safari (and a few other GPUs/drivers) can return `null` from
// WebGLRenderingContext.getShaderPrecisionFormat(). three.js assumes it is never null and
// immediately crashes at renderer startup:
//   "null is not an object (evaluating '…getShaderPrecisionFormat(VERTEX_SHADER, HIGH_FLOAT).precision')"
// Patch the prototype to fall back to a standard highp descriptor so the renderer can initialise.
// Must run before any WebGL context is created (i.e. before React renders the <Canvas>).
export function patchWebGLPrecision() {
  if (typeof window === 'undefined') return;
  const w = window as unknown as {
    WebGLRenderingContext?: { prototype: WebGLRenderingContext };
    WebGL2RenderingContext?: { prototype: WebGL2RenderingContext };
  };
  const protos = [w.WebGLRenderingContext?.prototype, w.WebGL2RenderingContext?.prototype].filter(
    Boolean,
  ) as WebGLRenderingContext[];
  for (const proto of protos) {
    const p = proto as WebGLRenderingContext & { __gspfPatched?: boolean };
    if (p.__gspfPatched) continue;

    // 1) getShaderPrecisionFormat() can return null → three.js reads .precision on it.
    if (typeof p.getShaderPrecisionFormat === 'function') {
      const orig = p.getShaderPrecisionFormat;
      p.getShaderPrecisionFormat = function (this: WebGLRenderingContext, shaderType: number, precisionType: number) {
        const r = orig.call(this, shaderType, precisionType);
        // highp: 23-bit mantissa, exponent range ±127 — supported by essentially all iOS GPUs.
        return r || ({ rangeMin: 127, rangeMax: 127, precision: 23 } as WebGLShaderPrecisionFormat);
      };
    }

    // 2) getSupportedExtensions() can return null → three.js calls .indexOf() on it.
    if (typeof p.getSupportedExtensions === 'function') {
      const origExt = p.getSupportedExtensions;
      p.getSupportedExtensions = function (this: WebGLRenderingContext) {
        return origExt.call(this) || [];
      };
    }

    // 3) info logs can be null → some code calls .trim()/.indexOf() on them.
    for (const key of ['getProgramInfoLog', 'getShaderInfoLog'] as const) {
      const fn = p[key] as ((...a: unknown[]) => string | null) | undefined;
      if (typeof fn === 'function') {
        (p as unknown as Record<string, unknown>)[key] = function (this: WebGLRenderingContext, ...args: unknown[]) {
          return fn.apply(this, args) || '';
        };
      }
    }

    p.__gspfPatched = true;
  }
}
