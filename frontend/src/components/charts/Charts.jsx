import React, { useState } from "react";
import { BarChart3 } from "lucide-react";
import { formatMoney } from "../../lib/metrics";

/**
 * Dependency-free SVG charts. Colours come from CSS variables so the same chart
 * follows the light/dark theme. One accent + neutrals only.
 */

export function ChartEmpty({ message = "Not enough data reported by the agents to draw this chart." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 h-44 text-center px-6 rounded-lg border border-dashed border-border">
      <BarChart3 size={18} className="text-textMuted" aria-hidden="true" />
      <p className="text-xs text-textMuted max-w-xs leading-relaxed">{message}</p>
    </div>
  );
}

/** Round a max value up to a clean axis ceiling that divides into 4 equal, round steps. */
function niceCeil(max) {
  if (!max || max <= 0) return 4;
  const raw = max / 4;
  const exp = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / exp;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp;
  return step * 4;
}

/* ---------- Market funnel: TAM -> SAM -> SOM ---------- */
export function MarketFunnel({ tam, sam, som }) {
  const rows = [
    { key: "TAM", label: "Total addressable", value: tam, tone: "var(--chart-3)" },
    { key: "SAM", label: "Serviceable addressable", value: sam, tone: "var(--chart-2)" },
    { key: "SOM", label: "Serviceable obtainable", value: som, tone: "var(--chart-1)" },
  ];
  if (!tam) return <ChartEmpty message="Market size was not reported, so TAM / SAM / SOM cannot be drawn." />;
  return (
    <figure className="space-y-4" aria-label="Market size funnel">
      {rows.map((r) => {
        const share = r.value ? (r.value / tam) * 100 : null;
        return (
          <div key={r.key}>
            <div className="flex items-baseline justify-between gap-3 mb-1.5">
              <span className="text-xs text-textMuted"><strong className="text-text font-semibold">{r.key}</strong> · {r.label}</span>
              <span className="num text-sm font-semibold text-text">{r.value ? formatMoney(r.value) : "n/a"}</span>
            </div>
            <div className="h-3 rounded-full bg-surfaceAlt overflow-hidden" role="img" aria-label={`${r.key} ${r.value ? formatMoney(r.value) : "not reported"}`}>
              {share != null && <div className="h-full rounded-full transition-[width] duration-panel ease-out" style={{ width: `${Math.max(share, 1.5)}%`, background: r.tone }} />}
            </div>
            {share != null && r.key !== "TAM" && <p className="text-[11px] text-textMuted mt-1 num">{share < 1 ? "<1" : share.toFixed(1)}% of TAM</p>}
          </div>
        );
      })}
      <figcaption className="text-[11px] text-textMuted">Bar length is proportional to TAM (USD).</figcaption>
    </figure>
  );
}

/* ---------- ARR projection (columns + axis) ---------- */
export function ArrChart({ arr = [] }) {
  const [hover, setHover] = useState(null);
  const points = arr.map((v, i) => ({ label: `Year ${i + 1}`, v })).filter((p) => p.v != null);
  if (!points.length) return <ChartEmpty message="No revenue projection was reported." />;

  const W = 480, H = 230, L = 52, R = 12, T = 16, B = 34;
  const max = niceCeil(Math.max(...points.map((p) => p.v)));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const bw = Math.min(72, (W - L - R) / arr.length / 1.8);
  const xFor = (i) => L + ((W - L - R) / arr.length) * (i + 0.5);
  const yFor = (v) => T + (H - T - B) * (1 - v / max);
  const all = arr.map((v, i) => ({ v, i, label: `Year ${i + 1}` }));

  const line = all.filter((p) => p.v != null).map((p, k) => `${k ? "L" : "M"}${xFor(p.i)},${yFor(p.v)}`).join(" ");

  return (
    <figure className="relative" aria-label="Annual recurring revenue projection">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`ARR: ${points.map((p) => `${p.label} ${formatMoney(p.v)}`).join(", ")}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={yFor(t)} y2={yFor(t)} stroke="var(--border)" strokeWidth="1" />
            <text x={L - 8} y={yFor(t) + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)" className="num">{formatMoney(t)}</text>
          </g>
        ))}
        {all.map((p) =>
          p.v == null ? null : (
            <g key={p.i} onMouseEnter={() => setHover(p)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${p.label}: ${formatMoney(p.v)}`}>
              <rect x={xFor(p.i) - bw / 2} y={yFor(p.v)} width={bw} height={H - B - yFor(p.v)} rx="4" fill="var(--chart-1)" opacity={hover && hover.i !== p.i ? 0.45 : 1} style={{ transition: "opacity 180ms" }} />
              <text x={xFor(p.i)} y={yFor(p.v) - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text)" className="num">{formatMoney(p.v)}</text>
            </g>
          )
        )}
        {all.filter((p) => p.v != null).length > 1 && <path d={line} fill="none" stroke="var(--text)" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.55" />}
        {all.map((p) => (
          <text key={p.i} x={xFor(p.i)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--text-muted)">{p.label}</text>
        ))}
        <text x={L} y={10} fontSize="10" fill="var(--text-muted)">ARR, USD</text>
      </svg>
      {hover && (
        <div className="absolute top-0 right-0 px-2.5 py-1.5 rounded-md border border-borderContrast bg-bgElevated text-xs text-text shadow-studio-sm pointer-events-none">
          {hover.label}: <strong className="num">{formatMoney(hover.v)}</strong>
        </div>
      )}
    </figure>
  );
}

/* ---------- Unit economics: LTV vs CAC ---------- */
export function UnitEconomics({ cac, ltv, ltvCac, paybackMonths }) {
  if (cac == null && ltv == null) return <ChartEmpty message="CAC / LTV were not reported, so unit economics cannot be compared." />;
  const max = Math.max(cac || 0, ltv || 0);
  const bar = (label, v, tone) => (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs text-textMuted">{label}</span>
        <span className="num text-sm font-semibold text-text">{v != null ? formatMoney(v) : "n/a"}</span>
      </div>
      <div className="h-3 rounded-full bg-surfaceAlt overflow-hidden">
        {v != null && <div className="h-full rounded-full transition-[width] duration-panel ease-out" style={{ width: `${Math.max((v / max) * 100, 2)}%`, background: tone }} />}
      </div>
    </div>
  );
  return (
    <figure className="space-y-4" aria-label="Unit economics">
      {bar("Customer acquisition cost (CAC)", cac, "var(--chart-2)")}
      {bar("Customer lifetime value (LTV)", ltv, "var(--chart-1)")}
      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border">
        <div>
          <p className="text-[11px] text-textMuted">LTV : CAC</p>
          <p className="num text-lg font-semibold text-text">{ltvCac != null ? `${ltvCac}x` : "n/a"}</p>
        </div>
        <div>
          <p className="text-[11px] text-textMuted">Break-even</p>
          <p className="num text-lg font-semibold text-text">{paybackMonths != null ? `${paybackMonths} mo` : "n/a"}</p>
        </div>
      </div>
      <figcaption className="text-[11px] text-textMuted">Both bars share one USD scale. 3x LTV:CAC is a commonly cited SaaS rule of thumb, not a guarantee.</figcaption>
    </figure>
  );
}

/* ---------- Scores on one 0-100 scale ---------- */
export function ScoreMeters({ items }) {
  const shown = items.filter((i) => i.value != null);
  if (!shown.length) return <ChartEmpty message="No validation scores were reported." />;
  return (
    <figure className="space-y-5" aria-label="Validation scores">
      {shown.map((s) => (
        <div key={s.label}>
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-xs text-textMuted">{s.label}</span>
            <span className="num text-sm font-semibold text-text">{s.value}<span className="text-textMuted font-normal"> / 100</span></span>
          </div>
          <div className="relative h-3 rounded-full bg-surfaceAlt overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.value} aria-label={s.label}>
            <div className="h-full rounded-full transition-[width] duration-panel ease-out" style={{ width: `${s.value}%`, background: "var(--chart-1)" }} />
          </div>
          <div className="flex justify-between text-[10px] text-textMuted mt-1 num"><span>0</span><span>50</span><span>100</span></div>
        </div>
      ))}
    </figure>
  );
}
