// Error boundaries. iOS Safari (especially with many tabs open) can refuse to create a WebGL
// context; react-three-fiber then throws, and without a boundary the whole app unmounts to a
// blank page. These boundaries catch that so the menu still works and the game shows a helpful
// message instead of a blank screen.
import { Component, type ErrorInfo, type ReactNode } from 'react';

/** iPad / iPhone / Android (incl. iPadOS, which reports a desktop UA but has touch points). */
export const isMobile =
  typeof navigator !== 'undefined' &&
  ((navigator.maxTouchPoints || 0) > 1 || /Mobi|Android|iP(hone|ad|od)/.test(navigator.userAgent));

/** True if this browser can actually create a WebGL context right now. */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    return !!gl;
  } catch {
    return false;
  }
}

interface Props {
  children: ReactNode;
  /** Rendered instead of the children if they throw. May use the caught error. */
  fallback: ReactNode | ((e: Error | null) => ReactNode);
  /** Optional: called once when an error is first caught. */
  onError?: (e: Error) => void;
}
interface S {
  failed: boolean;
  error: Error | null;
}

export class Boundary extends Component<Props, S> {
  state: S = { failed: false, error: null };
  static getDerivedStateFromError(error: Error): S {
    return { failed: true, error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    // keep a breadcrumb in the console, but never crash the page
    console.error('[caught]', error?.message || error, info?.componentStack);
    this.props.onError?.(error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const { fallback } = this.props;
    return typeof fallback === 'function' ? fallback(this.state.error) : fallback;
  }
}

/** Friendly full-screen fallback for the whole app (last line of defence). */
export function AppCrash() {
  return (
    <div className="screen menu-bg">
      <div className="panel" style={{ textAlign: 'center' }}>
        <h2>Oops — a hiccup 🍍</h2>
        <p>The game hit a snag. A quick reload usually fixes it. On a tablet or phone, closing a few other browser tabs first can help too.</p>
        <button className="btn primary big" onClick={() => location.reload()}>Reload</button>
      </div>
    </div>
  );
}

/** Fallback for the in-game 3D canvas. Distinguishes "no WebGL at all" (context problem) from
 *  "WebGL works but the 3D code threw" (a real bug) and shows the actual error so it can be fixed. */
export function NoWebGL({ error }: { error?: Error | null }) {
  const glOK = hasWebGL();
  const msg = (error && (error.message || String(error))) || '';
  return (
    <div className="screen menu-bg" style={{ position: 'absolute', inset: 0 }}>
      <div className="panel" style={{ textAlign: 'center' }}>
        {glOK ? (
          <>
            <h2>The 3D view hit a snag 🙀</h2>
            <p>The game started your graphics window but something went wrong while drawing the scene.</p>
          </>
        ) : (
          <>
            <h2>Can’t start the 3D view 🙀</h2>
            <p>Your browser couldn’t open a graphics (WebGL) window. This usually means it has run out of graphics memory.</p>
            <p className="foot-note" style={{ opacity: 0.85, fontSize: 15 }}>Try closing some other browser tabs, then reload. On iPad, fully closing and reopening the tab also works.</p>
          </>
        )}
        {msg && (
          <p className="foot-note" style={{ opacity: 0.95, fontSize: 13, wordBreak: 'break-word', background: 'rgba(0,0,0,.06)', padding: '8px 10px', borderRadius: 10, marginTop: 10 }}>
            <b>Details:</b> {msg.slice(0, 300)}
          </p>
        )}
        <div style={{ height: 8 }} />
        <button className="btn primary big" onClick={() => location.reload()}>Reload</button>
      </div>
    </div>
  );
}
