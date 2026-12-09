import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DUR, EASE } from "../../lib/motion";

/** Route transition: opacity + 8px translate only, tokenised timing. */
export default function PageTransition({ children }) {
  const reduce = useReducedMotion();
  if (reduce) return <div>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: DUR.page, ease: EASE.out } }}
      exit={{ opacity: 0, transition: { duration: DUR.exit, ease: EASE.in } }}
    >
      {children}
    </motion.div>
  );
}
