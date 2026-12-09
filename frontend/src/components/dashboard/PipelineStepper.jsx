import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Circle, CheckCircle2, XCircle, ChevronDown, ArrowRight } from "lucide-react";
import { Badge, Button } from "../ui";
import { ReportBody } from "./AgentReports";
import RunStatus from "./RunStatus";
import { DUR, EASE } from "../../lib/motion";

const STATUS = {
  queued: { label: "Queued", tone: "neutral" },
  running: { label: "Running", tone: "accent" },
  done: { label: "Done", tone: "ok" },
  failed: { label: "Failed", tone: "danger" },
};

function StatusIcon({ status }) {
  if (status === "done") return <CheckCircle2 size={18} className="text-statusOk" aria-hidden="true" />;
  if (status === "failed") return <XCircle size={18} className="text-statusErr" aria-hidden="true" />;
  if (status === "running") return <span className="block w-[18px] h-[18px] rounded-full border-2 border-accent border-t-transparent motion-safe:animate-spin" aria-hidden="true" />;
  return <Circle size={18} className="text-borderContrast" aria-hidden="true" />;
}

const fmt = (ms) => (ms == null ? "—" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

/** Vertical pipeline: one row per agent, with real status and measured duration. */
export default function PipelineStepper({ agents, statuses, durations, raw, intake, source, onOpenReport }) {
  const [open, setOpen] = useState(null);

  return (
    <div>
      <div className="pb-6 mb-6 border-b border-border"><RunStatus agents={agents} statuses={statuses} /></div>

      <ol className="list-none m-0 p-0">
        {agents.map((a, i) => {
          const status = statuses[a.key] || "queued";
          const s = STATUS[status];
          const expandable = status === "done" && raw;
          const isOpen = open === a.key && expandable;
          return (
            <li key={a.key} className="relative pl-10 pb-3 last:pb-0">
              {i < agents.length - 1 && <span aria-hidden="true" className="absolute left-[8.5px] top-6 bottom-0 w-px bg-border" />}
              <span className="absolute left-0 top-3.5 bg-bg"><StatusIcon status={status} /></span>

              <div className={`rounded-lg border bg-surface transition-colors ${status === "running" ? "border-accent/60" : "border-border"}`}>
                <button
                  type="button"
                  disabled={!expandable}
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : a.key)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left border-none bg-transparent cursor-pointer disabled:cursor-default"
                >
                  <a.icon size={16} className="text-textMuted shrink-0" aria-hidden="true" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-text truncate">{a.name}</span>
                    <span className="block text-xs text-textMuted truncate">{a.catchphrase}</span>
                  </span>
                  <span className="num text-xs text-textMuted hidden sm:inline">{fmt(durations[a.key])}</span>
                  <Badge tone={s.tone}>{s.label}</Badge>
                  {expandable && <ChevronDown size={15} aria-hidden="true" className={`text-textMuted transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />}
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DUR.panel, ease: EASE.inOut }} className="overflow-hidden">
                      <div className="px-4 pb-4 border-t border-border">
                        <ReportBody agentKey={a.key} raw={raw} intake={intake} source={source} compact />
                        <div className="pt-3 flex justify-end">
                          <Button size="sm" variant="ghost" onClick={() => onOpenReport(a.key)}>Full report <ArrowRight size={14} aria-hidden="true" /></Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
