import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/**
 * Eased wheel scrolling for long, public pages (landing). Native scroll position is
 * still the source of truth, so framer-motion's useScroll and IntersectionObserver
 * keep working. Disabled for reduced-motion users; touch scrolling stays native.
 */
export default function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    window.__lenis = lenis;
    let raf = requestAnimationFrame(function loop(time) {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);
}

/** Scroll to a section id, through Lenis when active, natively otherwise. */
export function scrollToId(id, offset = -56) {
  const el = document.getElementById(id);
  if (!el) return;
  // Numeric target: Lenis also adds CSS scroll-margin/padding when given an element,
  // which would double-count the offset we already apply.
  const y = el.getBoundingClientRect().top + window.scrollY + offset;
  if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.4 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}
