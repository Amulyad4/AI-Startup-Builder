/**
 * Backend API Client for AI Startup Builder
 * Communicates with FastAPI backend running on VITE_API_BASE_URL (default http://localhost:8000)
 */

import { deriveKpis } from "../lib/metrics";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

/**
 * Token & User-Scoped Storage Helpers
 */
export function getAuthToken() {
  return localStorage.getItem("auth_token") || "";
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem("auth_token", token);
  } else {
    localStorage.removeItem("auth_token");
  }
}

export function getUserStorageKey(prefix, user) {
  if (user?.email) return `${prefix}_${user.email.toLowerCase().trim()}`;
  if (user?.id) return `${prefix}_id_${user.id}`;
  return `${prefix}_guest`;
}

export function clearUserSessionStorage() {
  localStorage.removeItem("user");
  localStorage.removeItem("auth_token");
  localStorage.removeItem("startup_intake");
  localStorage.removeItem("startup_idea");
  localStorage.removeItem("startup_history");
  localStorage.removeItem("startup_loaded_blueprint");
}

function normalizeUserPayload(data) {
  if (!data) return null;
  return {
    id: data.id,
    email: data.email,
    name: data.full_name || data.name || (data.email ? data.email.split("@")[0] : "Founder"),
    full_name: data.full_name || data.name,
    provider: data.provider || "email",
    avatar_url: data.avatar_url || null,
  };
}

/**
 * User Authentication API Endpoints
 */
export async function registerUser({ email, password, full_name }) {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password, full_name }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || `Registration failed (${response.status})`);
  }

  const data = await response.json();
  if (data.token) setAuthToken(data.token);
  return normalizeUserPayload(data);
}

export async function loginUser({ email, password }) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || `Sign in failed (${response.status})`);
  }

  const data = await response.json();
  if (data.token) setAuthToken(data.token);
  return normalizeUserPayload(data);
}

export async function oauthLogin({
  email,
  full_name,
  provider = "google",
  avatar_url = null,
  supabase_access_token = null,
}) {
  const response = await fetch(`${API_BASE_URL}/api/auth/oauth`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, full_name, provider, avatar_url, supabase_access_token }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || `OAuth sign in failed (${response.status})`);
  }

  const data = await response.json();
  if (data.token) setAuthToken(data.token);
  return normalizeUserPayload(data);
}

export async function syncSupabaseSessionWithBackend(session) {
  if (!session?.user) return null;
  const u = session.user;
  const meta = u.user_metadata || {};
  const appMeta = u.app_metadata || {};
  const provider = appMeta.provider || meta.provider || "google";
  const email = u.email || meta.email;
  if (!email) {
    throw new Error("OAuth provider did not return an email address. Make sure email scope/visibility is enabled.");
  }
  const full_name = meta.full_name || meta.name || meta.user_name || email.split("@")[0];
  const avatar_url = meta.avatar_url || meta.picture || null;

  return oauthLogin({
    email,
    full_name,
    provider,
    avatar_url,
    supabase_access_token: session.access_token || null,
  });
}

export async function fetchCurrentUser() {
  const token = getAuthToken();
  if (!token) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 404) {
        setAuthToken(null);
      }
      return null;
    }

    const data = await response.json();
    return normalizeUserPayload(data);
  } catch {
    return null;
  }
}

/**
 * Initiates the asynchronous multi-agent startup generation workflow.
 * @param {string} startupIdea
 * @param {object|null} user
 * @param {object|string|null} intakeOrIndustry
 * @returns {Promise<{task_id: string, status: string}>}
 */
export async function startStartupGeneration(startupIdea, user = null, intakeOrIndustry = null) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const intake =
    intakeOrIndustry && typeof intakeOrIndustry === "object"
      ? intakeOrIndustry
      : { industry: intakeOrIndustry };

  const body = {
    startup_idea: startupIdea,
    problem: intake?.problem || null,
    audience: intake?.audience || null,
    industry: intake?.industry || null,
    user_id: user?.id || null,
    user_email: user?.email || null,
  };

  const response = await fetch(`${API_BASE_URL}/generate-startup`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || `Failed to start generation (${response.status})`);
  }

  return await response.json();
}

/**
 * User-isolated blueprint queries and management (backed by Supabase via FastAPI)
 */
export async function fetchUserBlueprints(user = null) {
  const token = getAuthToken();
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = new URLSearchParams();
  if (user?.id) params.append("user_id", user.id);
  if (user?.email) params.append("user_email", user.email);

  const url = `${API_BASE_URL}/startup-blueprints${params.toString() ? `?${params.toString()}` : ""}`;
  try {
    const response = await fetch(url, { headers });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function deleteUserBlueprint(blueprintId, user = null) {
  const token = getAuthToken();
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = new URLSearchParams();
  if (user?.id) params.append("user_id", user.id);
  if (user?.email) params.append("user_email", user.email);

  const response = await fetch(`${API_BASE_URL}/startup-blueprints/${blueprintId}?${params.toString()}`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to delete blueprint");
  }

  return await response.json();
}

export async function clearAllUserBlueprints(user = null) {
  const token = getAuthToken();
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = new URLSearchParams();
  if (user?.id) params.append("user_id", user.id);
  if (user?.email) params.append("user_email", user.email);

  const response = await fetch(`${API_BASE_URL}/startup-blueprints?${params.toString()}`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || "Failed to clear blueprints");
  }

  return await response.json();
}

export function extractRawBlueprint(record) {
  if (!record) return null;
  return {
    validation: record.validation || null,
    market: record.market || null,
    competitors: record.competitors || null,
    persona: record.persona || null,
    business_model: record.business_model || null,
    mvp: record.mvp || null,
    financial: record.financial || null,
    risk: record.risk || null,
    marketing: record.marketing || null,
    pitch: record.pitch || null,
  };
}

export function mapBlueprintRecordToHistoryItem(record) {
  const raw = extractRawBlueprint(record) || {};
  const kpis = deriveKpis(raw);
  const industry = record?.market?.industry || "SaaS / B2B";
  const createdAt = record?.created_at ? new Date(record.created_at) : null;
  const dateLabel =
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
      : "Saved";

  return {
    id: record.id,
    dbId: record.id,
    taskId: record.task_id,
    title: record.idea || "Startup Blueprint",
    industry,
    date: dateLabel,
    agentsRunCount: 10,
    feasibility: kpis.feasibility != null ? `${kpis.feasibility}/100` : null,
    intakeData: {
      idea: record.idea || "",
      problem: record?.validation?.problem || "",
      audience: record?.market?.target_market || "",
      industry,
    },
    rawBlueprint: raw,
    createdAt: record.created_at,
  };
}

/**
 * Checks the status of an ongoing generation task.
 * @param {string} taskId
 * @returns {Promise<{task_id: string, status: string, error?: string, result?: object}>}
 */
export async function checkStartupStatus(taskId) {
  const response = await fetch(`${API_BASE_URL}/startup-status/${taskId}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.detail || `Failed to check task status (${response.status})`);
  }

  return await response.json();
}

/**
 * Polls the backend until the task completes or fails.
 * @param {string} taskId
 * @param {Function} onProgress
 * @param {number} intervalMs
 * @param {number} maxAttempts
 * @returns {Promise<object>}
 */
export async function pollStartupStatus(taskId, onProgress = () => {}, intervalMs = 1200, maxAttempts = 180) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const data = await checkStartupStatus(taskId);
    onProgress(data);

    if (data.status === "completed") {
      return data.result;
    }

    if (data.status === "failed") {
      throw new Error(data.error || "Generation task encountered an error.");
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error("Generation timed out. Please try again.");
}

/**
 * Converts the backend's structured JSON output into the formatted Markdown text
 * that the frontend DashboardPage and components expect.
 */
export function formatBackendBlueprintToReports(blueprint) {
  if (!blueprint) return {};

  const v = blueprint.validation || {};
  const m = blueprint.market || {};
  const c = blueprint.competitors?.competitors || [];
  const p = blueprint.persona || {};
  const b = blueprint.business_model || {};
  const mvp = blueprint.mvp || {};
  const f = blueprint.financial || {};
  const r = blueprint.risk || {};
  const mkt = blueprint.marketing || {};
  const pt = blueprint.pitch || {};

  return {
    ideaValidation: `## AGENT.01 · Idea Validation Strategy
- **Core Problem**: ${v.problem || "N/A"}
- **Proposed Solution**: ${v.solution || "N/A"}
- **Feasibility Score**: ${v.feasibility_score !== undefined ? `${v.feasibility_score} / 100` : "N/A"}
- **Innovation Score**: ${v.innovation_score !== undefined ? `${v.innovation_score} / 100` : "N/A"}
- **Key Strengths**:
${(v.strengths || []).map((s) => `  • ${s}`).join("\n")}
- **Key Weaknesses**:
${(v.weaknesses || []).map((w) => `  • ${w}`).join("\n")}
- **Actionable Suggestions**:
${(v.suggestions || []).map((s) => `  • ${s}`).join("\n")}`,

    marketResearch: `## AGENT.02 · Market Research Telemetry
- **Industry Cluster**: ${m.industry || "N/A"}
- **Total Addressable Market (TAM)**: ${m.tam || m.market_size || "N/A"}
- **Serviceable Addressable Market (SAM)**: ${m.sam || "N/A"}
- **Serviceable Obtainable Market (SOM)**: ${m.som || "N/A"}
- **CAGR**: ${m.cagr || "N/A"}
- **Target Market Definition**: ${m.target_market || "N/A"}
- **Key Industry Trends**:
${(m.trends || []).map((t) => `  • ${t}`).join("\n")}
- **Emerging Opportunities**:
${(m.opportunities || []).map((o) => `  • ${o}`).join("\n")}
- **Market Challenges**:
${(m.challenges || []).map((ch) => `  • ${ch}`).join("\n")}`,

    competitorAnalysis: `## AGENT.03 · Competitive Landscape & Moats
${c.length > 0 ? c.map((comp, idx) => `### Competitor ${idx + 1}: ${comp.name}
- **Pricing Strategy**: ${comp.pricing || "N/A"}
- **Market Gap**: ${comp.market_gap || "N/A"}
- **Strengths**: ${(comp.strengths || []).join(", ")}
- **Weaknesses**: ${(comp.weaknesses || []).join(", ")}`).join("\n\n") : "- **Competitor Overview**: No direct incumbents found; open market opportunity."}`,

    customerPersona: `## AGENT.04 · Customer Persona Blueprint
- **Target Demographic**: Age ${p.age || "N/A"} · ${p.occupation || "N/A"}
- **Core Pain Points**:
${(p.pain_points || []).map((ptItem) => `  • ${ptItem}`).join("\n")}
- **Key Goals & Desired Outcomes**:
${(p.goals || []).map((g) => `  • ${g}`).join("\n")}
- **Behavioral Patterns**: ${p.behaviour || "N/A"}
- **Essential Needs**:
${(p.needs || []).map((n) => `  • ${n}`).join("\n")}`,

    businessModel: `## AGENT.05 · Business Model & Revenue Architecture
- **Revenue Model**: ${b.revenue_model || "N/A"}
- **Pricing Strategy**: ${b.pricing || "N/A"}
- **Cost Structure**: ${b.cost_structure || "N/A"}
- **Distribution Channels**:
${(b.channels || []).map((ch) => `  • ${ch}`).join("\n")}
- **Key Resources**:
${(b.key_resources || []).map((res) => `  • ${res}`).join("\n")}`,

    mvpPlanning: `## AGENT.06 · MVP Product Feature Specification
- **Core Launch Features (Phase 1)**:
${(mvp.core_features || []).map((feat) => `  • ${feat}`).join("\n")}
- **Future Capabilities (Phase 2+)**:
${(mvp.future_features || []).map((ff) => `  • ${ff}`).join("\n")}
- **Development Roadmap Phases**:
${(mvp.development_phases || []).map((dp) => `  • ${dp}`).join("\n")}`,

    financialPlanning: `## AGENT.07 · Financial Forecast & Unit Economics
- **Estimated Initial Capital Needed**: ${f.estimated_cost || "N/A"}
- **Estimated Monthly Operating Expenses**: ${f.monthly_expense || "N/A"}
- **Year 1 ARR**: ${f.y1_arr || f.expected_revenue || "N/A"}
- **Year 2 ARR**: ${f.y2_arr || "N/A"}
- **Year 3 ARR**: ${f.y3_arr || "N/A"}
- **Estimated Break-Even Horizon**: ${f.break_even || "N/A"}
- **Projected Return on Investment (ROI)**: ${f.roi || "N/A"}`,

    riskAssessment: `## AGENT.08 · Risk Assessment & Compliance Checklist
- **Technical Risks**: ${r.technical_risk || "N/A"}
- **Financial Risks**: ${r.financial_risk || "N/A"}
- **Legal & Regulatory Risks**: ${r.legal_risk || "N/A"}
- **Market & Adoption Risks**: ${r.market_risk || "N/A"}
- **Key Mitigation Strategies**:
${(r.mitigation || []).map((mit) => `  • ${mit}`).join("\n")}`,

    marketingStrategy: `## AGENT.09 · Growth & Marketing Flywheel
- **Branding & Positioning**: ${mkt.branding || "N/A"}
- **Launch Plan**: ${mkt.launch_plan || "N/A"}
- **Customer Acquisition Strategy**: ${mkt.customer_acquisition || "N/A"}
- **Long-term Growth Strategy**: ${mkt.growth_strategy || "N/A"}
- **Priority Marketing Channels**:
${(mkt.marketing_channels || []).map((ch) => `  • ${ch}`).join("\n")}`,

    pitchDeck: `## AGENT.10 · Investor Pitch Deck Outline
- **Slide 1 · Title & Vision**: ${pt.title || "AI Startup"}
- **Slide 2 · The Problem**: ${pt.problem || "N/A"}
- **Slide 3 · The Solution**: ${pt.solution || "N/A"}
- **Slide 4 · Market Opportunity**: ${pt.market || "N/A"}
- **Slide 5 · Competitive Moat**: ${pt.competition || "N/A"}
- **Slide 6 · Business & Revenue Model**: ${pt.business_model || "N/A"}
- **Slide 7 · Financial Projections**: ${pt.financials || "N/A"}
- **Slide 8 · The Ask / Funding**: ${pt.ask || "N/A"}
- **Slide 9 · Milestones & Roadmap**: ${pt.roadmap || "N/A"}`,

    _raw: blueprint,
  };
}
