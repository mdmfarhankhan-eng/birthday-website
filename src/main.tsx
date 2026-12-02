import { Component, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Polyfill CanvasRenderingContext2D.roundRect for older mobile Safari / Android WebViews
if (
  typeof CanvasRenderingContext2D !== 'undefined' &&
  !CanvasRenderingContext2D.prototype.roundRect
) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | Iterable<number | DOMPointInit>
  ) {
    const arr = Array.isArray(radii)
      ? radii.map((v) => (typeof v === 'number' ? v : 0))
      : typeof radii === 'number'
      ? [radii, radii, radii, radii]
      : [0, 0, 0, 0];
    const [tl = 0, tr = tl, br = tl, bl = tr] = arr;
    const maxR = Math.min(Math.abs(w) / 2, Math.abs(h) / 2);
    const rTL = Math.min(tl, maxR);
    const rTR = Math.min(tr, maxR);
    const rBR = Math.min(br, maxR);
    const rBL = Math.min(bl, maxR);

    this.moveTo(x + rTL, y);
    this.lineTo(x + w - rTR, y);
    this.quadraticCurveTo(x + w, y, x + w, y + rTR);
    this.lineTo(x + w, y + h - rBR);
    this.quadraticCurveTo(x + w, y + h, x + w - rBR, y + h);
    this.lineTo(x + rBL, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - rBL);
    this.lineTo(x, y + rTL);
    this.quadraticCurveTo(x, y, x + rTL, y);
    this.closePath();
  };
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-[100dvh] flex items-center justify-center surprise-bg p-6 text-center">
          <div className="hud-panel rounded-3xl p-6 max-w-sm">
            <p className="font-editorial text-2xl font-bold text-[#372c3c]">
              Aalu&apos;s Birthday Adventure
            </p>
            <p className="text-sm text-[#5c5061] mt-2">
              Something paused while loading on this device. Tap below to reload cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="surprise-btn-pink mt-5 px-6 py-2.5 text-sm font-bold cursor-pointer"
            >
              Reload Adventure
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
