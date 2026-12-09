/**
 * Metric parsing + derivation.
 *
 * Agents return display strings ("$14.8 Billion", "3.5 Months", "8.3/10").
 * Everything the dashboard charts or compares goes through here so that
 *  - units are parsed in exactly one place,
 *  - every score is normalised to ONE scale (0-100),
 *  - a missing value stays `null` (rendered "n/a") and is never invented.
 */

const MULT = { thousand: 1e3, k: 1e3, million: 1e6, mm: 1e6, m: 1e6, billion: 1e9, bn: 1e9, b: 1e9, trillion: 1e12, t: 1e12 };

export function parseMoney(v) {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const s = String(v).replace(/,/g, "");
  const m = s.match(/(\d+(?:\.\d+)?)\s*(trillion|billion|million|thousand|bn|mm|k|m|b|t)?(?![a-z])/i);
  if (!m) return null;
  const n = parseFloat(m[1]) * (m[2] ? MULT[m[2].toLowerCase()] : 1);
  return Number.isFinite(n) ? n : null;
}

export function parseNumber(v) {
  if (v == null) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const m = String(v).replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

/** Normalise "83", "83/100", "8.3/10", 8.3 -> 83. Returns null if absent. */
export function normalizeScore(v) {
  const n = parseNumber(v);
  if (n == null) return null;
  const outOfTen = typeof v === "string" ? /\/\s*10\s*$/.test(v.trim()) : n <= 10;
  const scaled = outOfTen ? n * 10 : n;
  return Math.max(0, Math.min(100, Math.round(scaled)));
}

export function formatMoney(n) {
  if (n == null) return "n/a";
  const trim = (x) => x.toFixed(1).replace(/\.0$/, "");
  if (n >= 1e12) return `$${trim(n / 1e12)}T`;
  if (n >= 1e9) return `$${trim(n / 1e9)}B`;
  if (n >= 1e6) return `$${trim(n / 1e6)}M`;
  if (n >= 1e3) return `$${trim(n / 1e3)}K`;
  return `$${Math.round(n)}`;
}

const pct = (v) => {
  const n = parseNumber(v);
  return n == null ? null : n;
};

function formatRoi(v) {
  if (v == null) return null;
  const s = String(v).trim();
  const n = parseNumber(s);
  if (n == null) return null;
  if (s.includes("%")) return `${Math.round(n)}%`;
  return `${n.toFixed(1).replace(/\.0$/, "")}x`;
}

/** Build the normalised KPI set from a raw blueprint (reports._raw). */
export function deriveKpis(raw = {}) {
  const v = raw.validation || {};
  const m = raw.market || {};
  const f = raw.financial || {};

  const tam = parseMoney(m.tam ?? m.market_size);
  const sam = parseMoney(m.sam);
  const som = parseMoney(m.som);
  const cac = parseMoney(f.cac);
  const ltv = parseMoney(f.ltv);
  const ltvCac = parseNumber(f.ltv_cac) ?? (cac && ltv ? +(ltv / cac).toFixed(1) : null);
  const arr = [f.y1_arr ?? f.expected_revenue, f.y2_arr, f.y3_arr].map(parseMoney);

  const kpis = {
    feasibility: normalizeScore(v.feasibility_score),
    innovation: normalizeScore(v.innovation_score),
    tam, sam, som,
    cagr: pct(m.cagr),
    setup: parseMoney(f.estimated_cost),
    monthlyBurn: parseMoney(f.monthly_expense),
    breakEvenMonths: parseNumber(f.break_even),
    roi: formatRoi(f.roi),
    arr, cac, ltv, ltvCac,
    grossMargin: pct(f.gross_margin),
  };

  const headline = [kpis.feasibility, kpis.tam, kpis.setup, kpis.breakEvenMonths, kpis.roi];
  kpis.coverage = headline.filter((x) => x != null).length;
  kpis.coverageTotal = headline.length;
  return kpis;
}
