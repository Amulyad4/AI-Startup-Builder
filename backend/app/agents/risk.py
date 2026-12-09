from app.graph.state import StartupState
from app.schemas.startup import RiskOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a Startup Risk & Compliance Auditor.
Identify specific, non-generic technical, financial, legal/regulatory, and market risks tailored to this startup's exact domain and execution plan.

Output rules:
- technical_risk: Specific architecture, AI accuracy/latency, third-party API, or security risk.
- financial_risk: Specific runway, CAC payback, pricing pressure, or margin risk grounded in the financial model.
- legal_risk: Specific applicable regulations, data privacy (e.g. GDPR/CCPA/HIPAA/PCI/consumer law if relevant), or IP liability.
- market_risk: Specific incumbent retaliation, switching friction, or churn risk.
- mitigation: 4-5 concrete, actionable safeguards directly addressing each of the four risks above."""


def risk_assessment_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        RiskOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nMarket:\n{market}\n\nCompetitors:\n{competitors}\n\nMVP:\n{mvp}\n\nFinancials:\n{financial}",
        {
            "idea_brief": format_idea_brief(state),
            "market": serialize_state_value(state.get("market")),
            "competitors": serialize_state_value(state.get("competitors")),
            "mvp": serialize_state_value(state.get("mvp")),
            "financial": serialize_state_value(state.get("financial")),
        },
    )
    return {"risk": response}
