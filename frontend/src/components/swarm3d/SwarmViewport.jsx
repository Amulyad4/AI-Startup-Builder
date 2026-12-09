import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useTheme } from "../../context/ThemeContext";

const Scene = lazy(() => import("./SwarmScene3D"));

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

/** Static ring used when WebGL is unavailable or the scene fails to load. */
function StaticRing() {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    return [100 + Math.cos(a) * 62, 100 + Math.sin(a) * 62];
  });
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full" role="img" aria-label="Supervisor core connected to ten specialist agents">
      {pts.map(([x, y], i) => <line key={i} x1="100" y1="100" x2={x} y2={y} stroke="var(--border-contrast)" strokeWidth="1" />)}
      <polygon points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--accent)" strokeOpacity="0.5" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="var(--accent)" />)}
      <circle cx="100" cy="100" r="9" fill="none" stroke="var(--text)" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="3.5" fill="var(--accent)" />
    </svg>
  );
}

class Boundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StaticRing /> : this.props.children; }
}

/**
 * Theme-aware 3D swarm. Lazy-loaded so three.js never blocks first paint.
 * Props: mode ("hero" | "selection"), selectedKeys, focusedKey, onSelectAgent, onHoverAgent,
 * scrollProgressRef, heightClass.
 */
export default function SwarmViewport({ mode = "selection", selectedKeys, focusedKey, onSelectAgent, onHoverAgent, scrollProgressRef, heightClass = "h-[380px]", className = "" }) {
  const { dark } = useTheme();
  const wrap = useRef(null);
  const [visible, setVisible] = useState(true);
  const [gl] = useState(webglAvailable);
  const [reduced] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const el = wrap.current;
    if (!el || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className={`relative w-full ${heightClass} ${className}`} role="img" aria-label="Interactive 3D diagram: a supervisor core dispatching work to ten specialist agents and handing results from one agent to the next, in pipeline order">
      {gl ? (
        <Boundary>
          <Suspense fallback={<div aria-hidden="true" className="absolute inset-0 flex items-center justify-center"><span className="w-24 h-24 rounded-full border border-accent/40 soft-pulse" /></div>}>
            <Scene dark={dark} selectedKeys={selectedKeys} focusedKey={focusedKey} onSelectAgent={onSelectAgent} onHoverAgent={onHoverAgent}
              scrollProgressRef={scrollProgressRef} reducedMotion={reduced} active={visible} mode={mode} />
          </Suspense>
        </Boundary>
      ) : (
        <StaticRing />
      )}
    </div>
  );
}
