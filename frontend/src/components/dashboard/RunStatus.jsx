import React, { useMemo } from "react";

const C = 100;
const R = 70;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Compact live view of the run: the supervisor in the middle, one node per selected agent. */
export function RunNetwork({ agents, statuses, className = "w-36 h-36" }) {
  const still = useMemo(reduced, []);
  const pts = agents.map((a, i) => {
    const t = (i / agents.length) * Math.PI * 2 - Math.PI / 2;
    return { key: a.key, x: C + Math.cos(t) * R, y: C + Math.sin(t) * R, s: statuses[a.key] || "queued" };
  });
  const anyRunning = pts.some((p) => p.s === "running");
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Run progress: supervisor core and agent nodes">
      <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border)" strokeDasharray="2 5" />
      {pts.map((p) => (
        <line key={`l-${p.key}`} x1={C} y1={C} x2={p.x} y2={p.y}
          stroke={p.s === "done" ? "var(--accent)" : p.s === "failed" ? "var(--status-err)" : p.s === "running" ? "var(--accent)" : "var(--border-contrast)"}
          strokeOpacity={p.s === "queued" ? 0.5 : 0.9} strokeWidth={p.s === "running" ? 1.5 : 1}
          strokeDasharray={p.s === "running" ? "4 4" : undefined} className={p.s === "running" && !still ? "dash-flow" : undefined} />
      ))}
      {!still && pts.filter((p) => p.s === "running").map((p) => (
        <circle key={`d-${p.key}`} r="2.6" fill="var(--accent)">
          <animateMotion dur="1.3s" repeatCount="indefinite" path={`M${C},${C} L${p.x},${p.y}`} />
        </circle>
      ))}
      {pts.map((p) => (
        <g key={p.key}>
          {p.s === "running" && <circle cx={p.x} cy={p.y} r="10" fill="none" stroke="var(--accent)" strokeOpacity="0.5" className={still ? undefined : "soft-pulse"} style={{ transformOrigin: `${p.x}px ${p.y}px` }} />}
          <circle cx={p.x} cy={p.y} r="6"
            fill={p.s === "done" || p.s === "running" ? "var(--accent)" : p.s === "failed" ? "var(--status-err)" : "var(--bg)"}
            stroke={p.s === "failed" ? "var(--status-err)" : p.s === "queued" ? "var(--border-contrast)" : "var(--accent)"} strokeWidth="1.3"
            style={{ transition: "fill .4s, stroke .4s" }} />
        </g>
      ))}
      <circle cx={C} cy={C} r="15" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.3" />
      <circle cx={C} cy={C} r="21" fill="none" stroke="var(--accent)" strokeOpacity="0.45" strokeDasharray="2 4" className={anyRunning && !still ? "ring-spin" : undefined} style={{ transformOrigin: `${C}px ${C}px` }} />
      <circle cx={C} cy={C} r="4" fill="var(--accent)" />
    </svg>
  );
}

/** Network + plain-language status + progress bar. Shared by the overview and the pipeline tab. */
export default function RunStatus({ agents, statuses, title = "Blueprint in progress" }) {
  const total = agents.length;
  const done = agents.filter((a) => statuses[a.key] === "done").length;
  const failed = agents.some((a) => statuses[a.key] === "failed");
  const running = agents.find((a) => statuses[a.key] === "running");
  const finished = done === total;
  const line = finished ? "All agents have reported." : failed ? "The run stopped before every agent reported." : running ? `${running.name} is working. Results are handed to the next agent when it finishes.` : "Waiting for the supervisor to dispatch the first agent.";
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7" aria-live="polite">
      <RunNetwork agents={agents} statuses={statuses} className="w-28 h-28 sm:w-36 sm:h-36 shrink-0 self-center sm:self-auto" />
      <div className="flex-1 min-w-0 space-y-3">
        <div>
          <p className="eyebrow !tracking-[0.16em]">Supervisor Core</p>
          <h2 className="font-display text-2xl text-text mt-2 leading-tight">{finished ? "Blueprint complete" : failed ? "Run interrupted" : title}</h2>
          <p className="text-sm text-textMuted mt-1.5 leading-relaxed">{line}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-1 rounded-full bg-surfaceAlt overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Agents completed">
            <div className="h-full bg-accent rounded-full transition-[width] duration-700 ease-out" style={{ width: `${(done / Math.max(total, 1)) * 100}%` }} />
          </div>
          <span className="num text-xs text-textMuted whitespace-nowrap">{done}/{total} complete</span>
        </div>
      </div>
    </div>
  );
}
