import React from "react";
import { AGENTS, AGENT_META } from "../../constants";

/**
 * Flat, legible map of the system: Supervisor Core in the middle, ten specialists around it.
 * Shares hover state with the agent index so either side can drive the other.
 */
const C = 240;
const R = 168;
const pos = AGENTS.map((_, i) => {
  const a = (i / AGENTS.length) * Math.PI * 2 - Math.PI / 2;
  return { x: C + Math.cos(a) * R, y: C + Math.sin(a) * R };
});

export default function AgentConstellation({ hovered, onHover, onSelect }) {
  const active = hovered ? AGENTS.findIndex((a) => a.key === hovered) : -1;
  const meta = active >= 0 ? AGENTS[active] : AGENT_META.supervisor;
  return (
    <figure className="m-0">
      <svg viewBox="0 0 480 480" className="w-full h-auto overflow-visible" role="group" aria-label="Supervisor core connected to ten specialist agents">
        <defs>
          <radialGradient id="cs-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border)" strokeDasharray="2 6" />
        <circle cx={C} cy={C} r={R * 0.55} fill="none" stroke="var(--border)" />
        <circle cx={C} cy={C} r="86" fill="url(#cs-core)" />

        {/* hand-off loop */}
        <polygon points={pos.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="var(--border-contrast)" strokeOpacity="0.5" strokeWidth="1" />

        {/* spokes */}
        {pos.map((p, i) => (
          <line key={i} x1={C} y1={C} x2={p.x} y2={p.y}
            stroke={i === active ? "var(--accent)" : "var(--border-contrast)"}
            strokeOpacity={active >= 0 && i !== active ? 0.35 : 0.9}
            strokeWidth={i === active ? 1.6 : 1}
            strokeDasharray={i === active ? "5 5" : undefined}
            className={i === active ? "dash-flow" : undefined}
            style={{ transition: "stroke .25s, stroke-opacity .25s" }} />
        ))}

        {/* supervisor */}
        <g>
          <circle cx={C} cy={C} r="30" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.4" />
          <circle cx={C} cy={C} r="38" fill="none" stroke="var(--accent)" strokeOpacity="0.5" strokeDasharray="3 5" className="ring-spin" style={{ transformOrigin: `${C}px ${C}px` }} />
          <circle cx={C} cy={C} r="7" fill="var(--accent)" className="soft-pulse" style={{ transformOrigin: `${C}px ${C}px` }} />
        </g>

        {/* agents */}
        {AGENTS.map((a, i) => {
          const on = i === active;
          return (
            <g key={a.key} transform={`translate(${pos[i].x} ${pos[i].y})`} style={{ cursor: "pointer" }}
              onMouseEnter={() => onHover(a.key)} onMouseLeave={() => onHover(null)}
              onClick={() => onSelect?.(a.key)}>
              <circle r="26" fill="transparent" />
              <circle r={on ? 17 : 13} fill={on ? "var(--accent)" : "var(--surface)"} stroke={on ? "var(--accent)" : "var(--border-contrast)"} strokeWidth="1.2" style={{ transition: "r .25s var(--ease-out), fill .25s" }} />
              <text textAnchor="middle" dy="3.5" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill={on ? "var(--accent-ink)" : "var(--text-muted)"} style={{ pointerEvents: "none" }}>
                {String(i + 1).padStart(2, "0")}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-center min-h-[3.25rem]" aria-live="polite">
        <span className="block eyebrow !tracking-[0.16em] before:hidden">{meta.tag} · {meta.category}</span>
        <span className="block font-display text-2xl text-text leading-tight mt-1">{meta.name}</span>
      </figcaption>
    </figure>
  );
}
