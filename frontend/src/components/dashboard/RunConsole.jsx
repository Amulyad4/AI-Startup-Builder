import React, { useMemo, useState } from "react";
import { Terminal } from "lucide-react";
import { EmptyState } from "../ui";

const LEVELS = ["all", "info", "warn", "error"];
const TONE = { info: "text-textMuted", warn: "text-statusWarn", error: "text-statusErr" };

const clock = (t) => new Date(t).toLocaleTimeString([], { hour12: false });

/** Readable console of real run events (timestamped, filterable). */
export default function RunConsole({ events, agents }) {
  const [level, setLevel] = useState("all");
  const [agent, setAgent] = useState("all");
  const shown = useMemo(
    () => events.filter((e) => (level === "all" || e.level === level) && (agent === "all" || e.agent === agent)),
    [events, level, agent]
  );

  if (!events.length) {
    return <EmptyState icon={Terminal} title="No run events yet" description="Events are recorded while the agents run. Re-run the analysis to see a live log." />;
  }

  return (
    <div className="rounded-lg border border-border bg-bgSoft overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-border bg-surface">
        <div role="group" aria-label="Filter by level" className="flex gap-1">
          {LEVELS.map((l) => (
            <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}
              className={`px-2.5 h-7 rounded-md text-xs font-medium capitalize cursor-pointer border transition-colors ${level === l ? "bg-accentSoft text-accentText border-accent/40" : "bg-transparent text-textMuted border-transparent hover:text-text"}`}>
              {l}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-2 text-xs text-textMuted">
          Agent
          <select value={agent} onChange={(e) => setAgent(e.target.value)} className="h-8 rounded-md border border-border bg-surface text-text text-xs px-2 cursor-pointer">
            <option value="all">All agents</option>
            {agents.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
          </select>
        </label>
      </div>
      <ol className="list-none m-0 p-0 max-h-[460px] overflow-y-auto font-mono text-xs" aria-label="Run log">
        {shown.length === 0 && <li className="px-4 py-6 text-textMuted">No events match these filters.</li>}
        {shown.map((e, i) => (
          <li key={i} className="flex gap-3 px-4 py-1.5 border-b border-border/60 last:border-b-0">
            <time className="text-textMuted shrink-0">{clock(e.t)}</time>
            <span className={`uppercase w-12 shrink-0 ${TONE[e.level]}`}>{e.level}</span>
            <span className="text-text break-words min-w-0">{e.msg}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
