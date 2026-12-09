/**
 * Turns each agent's raw JSON into one consistent report shape:
 *   Summary -> Key findings -> Risks -> Recommendations -> (tables) -> Assumptions
 * so every agent reads the same way in the UI.
 */
const list = (x) => (Array.isArray(x) ? x.filter(Boolean).map(String) : x ? [String(x)] : []);
const kv = (label, value) => (value ? { label, value: String(value) } : null);

export function buildReport(agentKey, raw = {}, intake = {}) {
  const r = { summary: "", metrics: [], findings: [], risks: [], recommendations: [], tables: [], extras: [] };

  switch (agentKey) {
    case "ideaValidation": {
      const v = raw.validation || {};
      r.summary = [v.problem, v.solution].filter(Boolean).join(" ");
      r.findings = list(v.strengths);
      r.risks = list(v.weaknesses);
      r.recommendations = list(v.suggestions);
      break;
    }
    case "marketResearch": {
      const m = raw.market || {};
      r.summary = m.target_market ? `Target market: ${m.target_market}` : "";
      r.metrics = [kv("TAM", m.tam ?? m.market_size), kv("SAM", m.sam), kv("SOM", m.som), kv("CAGR", m.cagr)].filter(Boolean);
      r.findings = list(m.trends);
      r.risks = list(m.challenges);
      r.recommendations = list(m.opportunities);
      break;
    }
    case "competitorAnalysis": {
      const c = raw.competitors?.competitors || [];
      r.summary = c.length ? `${c.length} competitor${c.length > 1 ? "s" : ""} profiled.` : "";
      r.findings = c.map((x) => x.market_gap && `${x.name}: ${x.market_gap}`).filter(Boolean);
      r.tables = c.length
        ? [{
            title: "Competitor comparison",
            columns: ["Competitor", "Pricing", "Strengths", "Weaknesses"],
            rows: c.map((x) => [x.name, x.pricing || "n/a", list(x.strengths).join(", ") || "n/a", list(x.weaknesses).join(", ") || "n/a"]),
          }]
        : [];
      break;
    }
    case "customerPersona": {
      const p = raw.persona || {};
      r.summary = [p.occupation, p.age && `age ${p.age}`, p.behaviour].filter(Boolean).join(" · ");
      r.findings = list(p.pain_points);
      r.recommendations = list(p.needs);
      r.extras = p.goals ? [{ title: "Goals", items: list(p.goals) }] : [];
      break;
    }
    case "businessModel": {
      const b = raw.business_model || {};
      r.summary = b.revenue_model || "";
      r.metrics = [kv("Pricing", b.pricing)].filter(Boolean);
      r.findings = list(b.channels);
      r.extras = [
        b.key_resources && { title: "Key resources", items: list(b.key_resources) },
        b.cost_structure && { title: "Cost structure", items: list(b.cost_structure) },
      ].filter(Boolean);
      break;
    }
    case "mvpPlanning": {
      const m = raw.mvp || {};
      r.findings = list(m.core_features);
      r.recommendations = list(m.future_features);
      r.tables = m.development_phases?.length
        ? [{ title: "Delivery phases", columns: ["#", "Phase"], rows: list(m.development_phases).map((p, i) => [String(i + 1), p]) }]
        : [];
      break;
    }
    case "financialPlanning": {
      const f = raw.financial || {};
      r.metrics = [
        kv("Setup capital", f.estimated_cost), kv("Monthly burn", f.monthly_expense),
        kv("Break-even", f.break_even), kv("ROI", f.roi),
        kv("CAC", f.cac), kv("LTV", f.ltv), kv("LTV:CAC", f.ltv_cac), kv("Gross margin", f.gross_margin),
      ].filter(Boolean);
      const arrRows = [["Year 1", f.y1_arr ?? f.expected_revenue], ["Year 2", f.y2_arr], ["Year 3", f.y3_arr]].filter((x) => x[1]);
      r.tables = arrRows.length ? [{ title: "ARR projection", columns: ["Period", "ARR"], rows: arrRows.map(([a, b]) => [a, String(b)]) }] : [];
      break;
    }
    case "riskAssessment": {
      const k = raw.risk || {};
      const rows = [["Technical", k.technical_risk], ["Financial", k.financial_risk], ["Legal / regulatory", k.legal_risk], ["Market", k.market_risk]].filter((x) => x[1]);
      r.risks = rows.map(([a, b]) => `${a}: ${b}`);
      r.recommendations = list(k.mitigation);
      break;
    }
    case "marketingStrategy": {
      const m = raw.marketing || {};
      r.summary = m.branding || "";
      r.findings = list(m.marketing_channels);
      r.recommendations = [m.launch_plan && `Launch: ${m.launch_plan}`, m.customer_acquisition && `Acquisition: ${m.customer_acquisition}`, m.growth_strategy && `Growth: ${m.growth_strategy}`].filter(Boolean);
      break;
    }
    case "pitchDeck": {
      const p = raw.pitch || {};
      const rows = [["Vision", p.title], ["Problem", p.problem], ["Solution", p.solution], ["Market", p.market], ["Moat", p.competition], ["Business model", p.business_model], ["Financials", p.financials], ["Ask", p.ask], ["Roadmap", p.roadmap]].filter((x) => x[1]);
      r.summary = p.title ? `Investor narrative for ${p.title}.` : "";
      r.tables = rows.length ? [{ title: "Slide outline", columns: ["Slide", "Content"], rows: rows.map(([a, b]) => [a, String(b)]) }] : [];
      break;
    }
    default:
      break;
  }

  r.empty = !r.summary && !r.metrics.length && !r.findings.length && !r.risks.length && !r.recommendations.length && !r.tables.length && !r.extras.length;
  return r;
}
