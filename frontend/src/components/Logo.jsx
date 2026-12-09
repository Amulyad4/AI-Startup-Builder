import React from "react";

export default function Logo({ size = "normal" }) {
  const compact = size === "compact";

  return (
    <div className="inline-flex items-center gap-3 select-none group">
      <div
        className={`relative flex items-center justify-center rounded-lg border border-borderContrast bg-surface transition-colors duration-200 group-hover:border-accent ${
          compact ? "w-8 h-8" : "w-9 h-9"
        }`}
      >
        <svg
          viewBox="0 0 28 28"
          className={compact ? "w-4.5 h-4.5" : "w-5 h-5"}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="14"
            cy="14"
            r="9.5"
            stroke="var(--border-contrast)"
            strokeWidth="1.2"
          />
          <circle
            cx="14"
            cy="14"
            r="4.5"
            stroke="var(--accent)"
            strokeWidth="1.4"
          />
          <circle cx="14" cy="14" r="1.75" fill="var(--accent)" />
          <line
            x1="14"
            y1="2"
            x2="14"
            y2="6.5"
            stroke="var(--text)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <line
            x1="14"
            y1="21.5"
            x2="14"
            y2="26"
            stroke="var(--text)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <line
            x1="2"
            y1="14"
            x2="6.5"
            y2="14"
            stroke="var(--text)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <line
            x1="21.5"
            y1="14"
            x2="26"
            y2="14"
            stroke="var(--text)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="flex items-baseline gap-2 text-left">
        <span
          className={`font-display tracking-tight text-text leading-none ${
            compact ? "text-xl" : "text-2xl"
          }`}
        >
          Startup<span className="italic text-accentText">Builder</span>
        </span>
        <span className="font-mono text-micro font-medium uppercase tracking-widest text-textMuted border-l border-border pl-2 hidden sm:inline">
          Studio
        </span>
      </div>
    </div>
  );
}
