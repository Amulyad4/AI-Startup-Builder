import React, { useMemo, useState } from "react";
import { Copy, Check, FileSearch } from "lucide-react";
import { AGENTS } from "../../constants";
import { buildReport } from "../../lib/reportModel";
import { Badge, Button, Disclosure, EmptyState } from "../ui";

const GROUPS = [
  { title: "Strategy and market", keys: ["ideaValidation", "marketResearch", "competitorAnalysis"] },
  { title: "Customer and product", keys: ["customerPersona", "businessModel", "mvpPlanning"] },
  { title: "Finance, risk and pitch", keys: ["financialPlanning", "riskAssessment", "marketingStrategy", "pitchDeck"] },
];

function BulletList({ items, tone }) {
  return (
    <ul className="space-y-1.5 list-none p-0 m-0">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-text">
          <span aria-hidden="true" className={`mt-2 w-1 h-1 rounded-full shrink-0 ${tone === "risk" ? "bg-statusWarn" : "bg-accent"}`} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }) {
  return (
    <div className="space-y-2">
      <h4 className="text-[11px] font-semibold uppercase tracking-wider text-textMuted">{title}</h4>
      {children}
    </div>
  );
}

/** One consistent template: Summary, Key findings, Risks, Recommendations, tables, Assumptions. */
export function ReportBody({ agentKey, raw, intake, source, compact = false }) {
  const r = useMemo(() => buildReport(agentKey, raw, intake), [agentKey, raw, intake]);
  if (r.empty) {
    return <p className="text-sm text-textMuted py-3">This agent returned no structured output.</p>;
  }
  const cap = (a) => (compact ? a.slice(0, 3) : a);
  return (
    <div className="space-y-5 pt-3">
      {r.summary && <Section title="Summary"><p className="text-sm leading-relaxed text-text">{r.summary}</p></Section>}

      {r.metrics.length > 0 && (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 m-0">
          {r.metrics.map((m) => (
            <div key={m.label} className="rounded-lg border border-border bg-surfaceAlt/50 px-3 py-2 min-w-0">
              <dt className="text-[11px] text-textMuted">{m.label}</dt>
              <dd className="num text-sm font-semibold text-text m-0 break-words">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {r.findings.length > 0 && <Section title="Key findings"><BulletList items={cap(r.findings)} /></Section>}
      {r.risks.length > 0 && <Section title="Risks"><BulletList items={cap(r.risks)} tone="risk" /></Section>}
      {r.recommendations.length > 0 && <Section title="Recommendations"><BulletList items={cap(r.recommendations)} /></Section>}

      {!compact && r.extras.map((e) => (
        <Section key={e.title} title={e.title}><BulletList items={e.items} /></Section>
      ))}

      {!compact && r.tables.map((t) => (
        <Section key={t.title} title={t.title}>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm border-collapse min-w-[420px]">
              <thead>
                <tr className="bg-surfaceAlt/60 text-left">
                  {t.columns.map((c) => <th key={c} scope="col" className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-textMuted">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((row, i) => (
                  <tr key={i} className="border-t border-border align-top">
                    {row.map((cell, j) => <td key={j} className={`px-3 py-2 text-text ${j === 0 ? "font-medium whitespace-nowrap" : ""}`}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ))}

      {!compact && (
        <Section title="Assumptions and sources">
          <p className="text-xs leading-relaxed text-textMuted">
            {source === "demo"
              ? "Illustrative values generated locally from your idea text. This is not AI analysis and not sourced market data."
              : "Figures are model estimates produced from your brief. No external source is attached to this agent's claims; verify market and cost figures independently before relying on them."}
          </p>
        </Section>
      )}
    </div>
  );
}

function reportToText(agent, r) {
  const lines = [agent.name];
  if (r.summary) lines.push("", r.summary);
  r.metrics.forEach((m) => lines.push(`${m.label}: ${m.value}`));
  [["Key findings", r.findings], ["Risks", r.risks], ["Recommendations", r.recommendations]].forEach(([t, items]) => {
    if (items.length) lines.push("", t, ...items.map((i) => `- ${i}`));
  });
  return lines.join("\n");
}

export default function AgentReports({ reports, intake, agents, source }) {
  const [copied, setCopied] = useState(null);
  const raw = reports?._raw;
  const list = agents || AGENTS;

  if (!raw) return <EmptyState icon={FileSearch} title="No reports yet" description="Reports appear here once the agents finish." />;

  const copy = async (agent) => {
    const r = buildReport(agent.key, raw, intake);
    try { await navigator.clipboard.writeText(reportToText(agent, r)); setCopied(agent.key); setTimeout(() => setCopied(null), 1800); } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="space-y-8">
      {GROUPS.map((g) => {
        const inGroup = list.filter((a) => g.keys.includes(a.key));
        if (!inGroup.length) return null;
        return (
          <section key={g.title} aria-label={g.title} className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-textMuted">{g.title}</h3>
            <div className="space-y-2.5">
              {inGroup.map((a, idx) => (
                <div key={a.key} id={`agent-section-${a.key}`} className="scroll-mt-24">
                  <Disclosure
                    defaultOpen={g === GROUPS[0] && idx === 0}
                    leading={<a.icon size={16} className="text-accentText shrink-0" aria-hidden="true" />}
                    title={a.name}
                    meta={<Badge>{a.tag}</Badge>}
                  >
                    <ReportBody agentKey={a.key} raw={raw} intake={intake} source={source} />
                    <div className="pt-4 mt-4 border-t border-border flex justify-end">
                      <Button size="sm" variant="ghost" icon={copied === a.key ? Check : Copy} onClick={() => copy(a)}>
                        {copied === a.key ? "Copied" : "Copy as text"}
                      </Button>
                    </div>
                  </Disclosure>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
