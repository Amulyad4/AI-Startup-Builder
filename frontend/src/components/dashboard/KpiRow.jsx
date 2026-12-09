import React from "react";
import { Gauge, Globe, Coins, Clock, TrendingUp } from "lucide-react";
import { Card, InfoTip, Skeleton, Tooltip } from "../ui";
import { formatMoney } from "../../lib/metrics";

/** Headline figures. Every card says where the number comes from. */
export function buildKpiCards(k) {
  return [
    {
      id: "feasibility", label: "Feasibility", icon: Gauge, agent: "Idea Validation",
      value: k.feasibility != null ? String(k.feasibility) : null, unit: "/ 100",
      tip: "Score given by the Idea Validation agent, always shown on a 0-100 scale (8.3/10 is shown as 83). It is a model judgement, not a measured result.",
    },
    {
      id: "tam", label: "TAM", icon: Globe, agent: "Market Research",
      value: k.tam != null ? formatMoney(k.tam) : null, unit: "total market",
      tip: "Total addressable market estimated by the Market Research agent. It is an estimate: check it against a cited source before sharing it with investors.",
    },
    {
      id: "setup", label: "Setup capital", icon: Coins, agent: "Financial Modeling",
      value: k.setup != null ? formatMoney(k.setup) : null, unit: "one-time",
      tip: "Upfront capital to reach launch, as estimated by the Financial Modeling agent.",
    },
    {
      id: "breakeven", label: "Break-even", icon: Clock, agent: "Financial Modeling",
      value: k.breakEvenMonths != null ? String(k.breakEvenMonths) : null, unit: "months",
      tip: "Months until revenue covers costs, as reported by the Financial Modeling agent from its own assumptions.",
    },
    {
      id: "roi", label: "ROI", icon: TrendingUp, agent: "Financial Modeling",
      value: k.roi, unit: "return",
      tip: "Return on investment as reported by the Financial Modeling agent. The unit (multiple or percent) is kept exactly as the agent returned it.",
    },
  ];
}

export function Coverage({ have, total }) {
  return (
    <Tooltip content="Data coverage: how many of the five headline figures the agents actually reported. It measures completeness, not accuracy.">
      <span tabIndex={0} className="inline-flex items-center gap-2 text-xs text-textMuted cursor-default">
        <span className="flex gap-0.5" aria-hidden="true">
          {Array.from({ length: total }).map((_, i) => (
            <span key={i} className={`w-4 h-1.5 rounded-full ${i < have ? "bg-accent" : "bg-surfaceAlt border border-border"}`} />
          ))}
        </span>
        <span>Data coverage <span className="num text-text">{have}/{total}</span></span>
      </span>
    </Tooltip>
  );
}

export default function KpiRow({ kpis, loading }) {
  const cards = buildKpiCards(kpis || {});
  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {cards.map((c) => (
        <Card key={c.id} as="div" className="p-4 flex flex-col gap-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-medium text-textMuted min-w-0">
              <c.icon size={14} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{c.label}</span>
            </span>
            <InfoTip label={`How ${c.label} is derived`}>{c.tip}</InfoTip>
          </div>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : c.value != null ? (
            <p className="flex items-baseline gap-1.5">
              <span className="num text-2xl font-semibold text-text leading-none">{c.value}</span>
              <span className="text-xs text-textMuted">{c.unit}</span>
            </p>
          ) : (
            <p className="text-sm text-textMuted">Not reported</p>
          )}
          <p className="text-[11px] text-textMuted truncate">{c.agent} agent</p>
        </Card>
      ))}
    </div>
  );
}
