import React, { useEffect, useRef } from "react";

/**
 * One continuous backdrop for the whole app (mounted once in App).
 *  - layered ambient glows that drift very slowly
 *  - a light field of gold motes on three depth layers; scroll shifts the layers
 *    at different rates so the page has depth without any per-section background
 *  - a hairline grid that fades toward the edges
 * Colours come from CSS variables, so it follows the theme. Pauses when the tab is
 * hidden and draws a single still frame when reduced motion is requested.
 */
const LAYERS = [
  { depth: 0.25, size: 0.7, alpha: 0.35, speed: 5 },
  { depth: 0.55, size: 1.1, alpha: 0.5, speed: 9 },
  { depth: 1.0, size: 1.7, alpha: 0.7, speed: 14 },
];

export default function AmbientBackground({ subtle = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, running = true;
    let motes = [];
    let rgb = "212, 179, 107";
    let boost = 1; // dark mode reads brighter
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let scrollY = 0, smoothScroll = 0;

    const readTheme = () => {
      const cs = getComputedStyle(document.documentElement);
      rgb = cs.getPropertyValue("--particle").trim() || rgb;
      boost = document.documentElement.classList.contains("dark") ? 1 : 0.85;
    };

    const seed = () => {
      const count = Math.min(110, Math.round((w * h) / 16000));
      motes = Array.from({ length: count }, () => {
        const layer = LAYERS[Math.floor(Math.random() * LAYERS.length)];
        const a = Math.random() * Math.PI * 2;
        return {
          x: Math.random() * w, y: Math.random() * h, layer,
          vx: Math.cos(a) * layer.speed * 0.012, vy: Math.sin(a) * layer.speed * 0.012 - layer.speed * 0.004,
          ph: Math.random() * 6.28, tw: 0.4 + Math.random() * 0.9,
        };
      });
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduce) draw(0);
    };

    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      smoothScroll += (scrollY - smoothScroll) * 0.08;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      for (const m of motes) {
        if (!reduce) {
          m.x += m.vx; m.y += m.vy;
          if (m.x < -10) m.x = w + 10; else if (m.x > w + 10) m.x = -10;
          if (m.y < -10) m.y = h + 10; else if (m.y > h + 10) m.y = -10;
        }
        const d = m.layer.depth;
        // Parallax: nearer motes shift more with scroll and pointer.
        let py = (m.y - smoothScroll * 0.16 * d + pointer.y * 14 * d) % (h + 20);
        if (py < -10) py += h + 20;
        const px = m.x + pointer.x * 18 * d;
        const tw = reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t * 0.0009 * m.tw + m.ph);
        const a = m.layer.alpha * tw * boost * (subtle ? 0.6 : 1);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
        ctx.arc(px, py, m.layer.size, 0, 6.2832);
        ctx.fill();
      }
    };

    const loop = (t) => {
      if (!running) return;
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    const onScroll = () => { scrollY = window.scrollY; };
    const onPointer = (e) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onVis = () => {
      running = !document.hidden && !reduce;
      if (running) raf = requestAnimationFrame(loop);
    };

    readTheme();
    resize();
    const mo = new MutationObserver(readTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", resize);
    if (!reduce) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("visibilitychange", onVis);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [subtle]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg">
      {/* Ambient light: two slow glows, one warm, one cool-neutral for depth */}
      <div className="ambient-glow ambient-glow-a" />
      <div className="ambient-glow ambient-glow-b" />
      <div className="absolute inset-0 bg-dot-texture opacity-[0.55]" style={{ WebkitMaskImage: "radial-gradient(ellipse 90% 80% at 50% 40%, #000 20%, transparent 85%)", maskImage: "radial-gradient(ellipse 90% 80% at 50% 40%, #000 20%, transparent 85%)" }} />
      <canvas ref={canvasRef} className="absolute inset-0" />
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 110% 90% at 50% 50%, transparent 55%, var(--bg) 100%)", opacity: 0.8 }} />
    </div>
  );
}
