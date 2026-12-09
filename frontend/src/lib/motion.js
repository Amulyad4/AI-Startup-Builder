/**
 * Motion tokens. One set of timings/curves used everywhere.
 * micro: hover/press/tooltips  |  panel: expand, tab swap  |  page: route change
 * Only transform/opacity are animated (plus height on disclosures).
 */
export const DUR = { micro: 0.18, panel: 0.32, page: 0.36, exit: 0.2 };
export const EASE = { out: [0.16, 1, 0.3, 1], inOut: [0.65, 0, 0.35, 1], in: [0.4, 0, 1, 1] };

export const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: DUR.panel, ease: EASE.out } },
};

export const staggerParent = (gap = 0.04) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap } },
});

export const tabSwap = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: DUR.panel, ease: EASE.out } },
  exit: { opacity: 0, transition: { duration: DUR.exit, ease: EASE.in } },
};
