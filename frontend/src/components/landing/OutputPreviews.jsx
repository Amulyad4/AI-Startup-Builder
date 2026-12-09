import React from "react";
import { MarketFunnel, ArrChart } from "../charts/Charts";

/**
 * Previews of the six deliverables. Market and revenue use the app's real chart
 * components; the rest mirror the structure of the generated report sections.
 * All figures are illustrative and the section labels them as such.
 */

export function MarketPreview() {
  return <MarketFunnel tam={8.4e9} sam={1.9e9} som={95e6} />;
}

export function FinancePreview() {
  return <ArrChart arr={[0.35e6, 1.1e6, 2.6e6]} />;
}

export function CompetitorPreview() {
  const rows = [
    ["Incumbent A", "$29 / seat", "No audit trail"],
    ["Incumbent B", "$99 / month", "Manual set-up"],
    ["Open-source tool", "Free", "No support"],
  ];
  return (
    <div className="text-xs">
      <div className="grid grid-cols-[1.1fr_1fr_1.2fr] gap-3 pb-2 border-b border-border text-textMuted uppercase tracking-wider text-[10px]">
        <span>Player</span><span>Pricing</span><span>Gap we can own</span>
      </div>
      {rows.map(([a, b, c]) => (
        <div key={a} className="grid grid-cols-[1.1fr_1fr_1.2fr] gap-3 py-2.5 border-b border-border/70 last:border-0">
          <span className="font-semibold text-text">{a}</span>
          <span className="num text-textMuted">{b}</span>
          <span className="text-accentText">{c}</span>
        </div>
      ))}
      <div className="mt-4 flex items-center justify-between rounded-md border border-border bg-bgSoft px-3 py-2.5">
        <span className="text-textMuted">Defensibility</span>
        <span className="text-accentText font-semibold">Moderate, improves with data</span>
      </div>
    </div>
  );
}

export function StrategyPreview() {
  const tiers = [["Starter", "$0", "1 workspace"], ["Team", "$49", "Per seat / month"], ["Scale", "Custom", "SSO and audit"]];
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {tiers.map(([n, p, d], i) => (
        <div key={n} className={`rounded-md border p-3 ${i === 1 ? "border-accent/60 bg-accentSoft" : "border-border"}`}>
          <p className="text-[10px] uppercase tracking-wider text-textMuted">{n}</p>
          <p className="font-display text-2xl text-text mt-1 leading-none">{p}</p>
          <p className="text-[11px] text-textMuted mt-2 leading-snug">{d}</p>
        </div>
      ))}
      <ol className="col-span-3 list-none m-0 p-0 mt-3 pt-4 border-t border-border grid grid-cols-3 gap-2.5">
        {[["Phase 1", "Core workflow"], ["Phase 2", "Integrations"], ["Phase 3", "Reporting"]].map(([a, b]) => (
          <li key={a} className="text-[11px] text-textMuted leading-snug"><span className="block num text-accentText mb-0.5">{a}</span>{b}</li>
        ))}
      </ol>
    </div>
  );
}

export function GtmPreview() {
  const ch = [["Design partners", 82], ["Founder-led outreach", 64], ["Content and SEO", 46], ["Integrations", 31]];
  return (
    <ul className="list-none m-0 p-0 space-y-3">
      {ch.map(([n, v]) => (
        <li key={n}>
          <div className="flex justify-between text-xs mb-1.5"><span className="text-text">{n}</span><span className="num text-textMuted">{v}</span></div>
          <div className="h-1.5 rounded-full bg-surfaceAlt overflow-hidden"><div className="h-full bg-accent rounded-full" style={{ width: `${v}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

const SLIDES = ["Problem", "Solution", "Market", "Product", "Model", "Traction", "Rivals", "Go-to-market", "Financials", "The ask"];
export function PitchPreview() {
  return (
    <div className="grid grid-cols-5 gap-2">
      {SLIDES.map((s, i) => (
        <div key={s} className={`aspect-[4/3] rounded-sm border p-1.5 flex flex-col justify-between ${i === 9 ? "border-accent/60 bg-accentSoft" : "border-border bg-bgSoft"}`}>
          <span className="num text-[9px] text-textMuted">{String(i + 1).padStart(2, "0")}</span>
          <span className="text-[10px] leading-tight font-medium text-text">{s}</span>
        </div>
      ))}
    </div>
  );
}
