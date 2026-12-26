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

    // 4) getParameter(...) can return null on iOS Safari / privacy-hardened browsers, which blank out
    //    many WebGL queries (identity strings AND capability limits AND state like VIEWPORT/SCISSOR_BOX)
    //    to resist fingerprinting. three.js assumes these are never null (e.g. glVersion.indexOf(...),
    //    new Vector4().fromArray(scissorParam)) and crashes at startup. The context still renders; only
    //    the queries are neutered. Supply a sane fallback for every parameter three.js reads — ONLY when
    //    the real call returns null, so working browsers are unaffected.
    if (typeof p.getParameter === 'function') {
      const origGP = p.getParameter;
      p.getParameter = function (this: WebGLRenderingContext, pname: number) {
        const v = origGP.call(this, pname);
        if (v !== null && v !== undefined) return v;
        const gl = this as unknown as WebGL2RenderingContext;
        const W2 = (window as unknown as { WebGL2RenderingContext?: new () => object }).WebGL2RenderingContext;
        const isV2 = !!W2 && this instanceof W2;
        const dbw = gl.drawingBufferWidth || 1;
        const dbh = gl.drawingBufferHeight || 1;
        switch (pname) {
          // identity strings
          case gl.VERSION:
            return isV2 ? 'WebGL 2.0' : 'WebGL 1.0';
          case gl.SHADING_LANGUAGE_VERSION:
            return isV2 ? 'WebGL GLSL ES 3.00' : 'WebGL GLSL ES 1.00';
          case gl.VENDOR:
            return 'WebKit';
          case gl.RENDERER:
            return 'WebKit WebGL';
          // rectangle state (read into Vector4.fromArray)
          case gl.SCISSOR_BOX:
          case gl.VIEWPORT:
            return new Int32Array([0, 0, dbw, dbh]);
          // texture / capability limits
          case gl.MAX_TEXTURE_SIZE:
          case gl.MAX_CUBE_MAP_TEXTURE_SIZE:
            return 4096;
          case gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS:
            return 32;
          case gl.MAX_TEXTURE_IMAGE_UNITS:
          case gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS:
          case gl.MAX_VERTEX_ATTRIBS:
          case gl.MAX_VARYING_VECTORS:
            return 16;
          case gl.MAX_VERTEX_UNIFORM_VECTORS:
          case gl.MAX_FRAGMENT_UNIFORM_VECTORS:
            return 1024;
          case gl.MAX_UNIFORM_BUFFER_BINDINGS:
            return 24;
          case gl.MAX_SAMPLES:
            return 4;
          // pixel-read format hints
          case gl.IMPLEMENTATION_COLOR_READ_FORMAT:
            return gl.RGBA;
          case gl.IMPLEMENTATION_COLOR_READ_TYPE:
            return gl.UNSIGNED_BYTE;
          // pixel-store unpack params (spec default is 0)
          case gl.UNPACK_ROW_LENGTH:
          case gl.UNPACK_IMAGE_HEIGHT:
          case gl.UNPACK_SKIP_PIXELS:
          case gl.UNPACK_SKIP_ROWS:
          case gl.UNPACK_SKIP_IMAGES:
            return 0;
          default:
            return v;
        }
      };
    }

    // 5) getContextAttributes() can be null on hardened browsers → three reads .alpha on it.
    if (typeof p.getContextAttributes === 'function') {
      const origGCA = p.getContextAttributes;
      p.getContextAttributes = function (this: WebGLRenderingContext) {
        return (
          origGCA.call(this) || {
            alpha: true,
            antialias: false,
            depth: true,
            stencil: true,
            premultipliedAlpha: true,
            preserveDrawingBuffer: false,
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
            desynchronized: false,
          }
        );
      };
    }

    p.__gspfPatched = true;
  }
}
