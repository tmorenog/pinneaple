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
  /** Rendered instead of the children if they throw. */
  fallback: ReactNode;
  /** Optional: called once when an error is first caught. */
  onError?: (e: Error) => void;
}
interface S {
  failed: boolean;
}

export class Boundary extends Component<Props, S> {
  state: S = { failed: false };
  static getDerivedStateFromError(): S {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    // keep a breadcrumb in the console, but never crash the page
    console.error('[caught]', error?.message || error, info?.componentStack);
    this.props.onError?.(error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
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

/** Fallback for the in-game 3D canvas when WebGL is unavailable. */
export function NoWebGL() {
  return (
    <div className="screen menu-bg" style={{ position: 'absolute', inset: 0 }}>
      <div className="panel" style={{ textAlign: 'center' }}>
        <h2>Can’t start the 3D view 🙀</h2>
        <p>Your browser couldn’t open a graphics (WebGL) window. This usually means it has run out of graphics memory.</p>
        <p className="foot-note" style={{ opacity: 0.85, fontSize: 15 }}>Try closing some other browser tabs, then reload. On iPad, fully closing and reopening the tab also works.</p>
        <div style={{ height: 8 }} />
        <button className="btn primary big" onClick={() => location.reload()}>Reload</button>
      </div>
    </div>
  );
}
