from app.graph.state import StartupState
from app.schemas.startup import CompetitorOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a Competitive Intelligence Strategist for startups.
Identify 3 to 5 REAL, named competitors or direct market alternatives that a buyer would actually compare against this startup today.
Never invent fake placeholders like "Competitor A" or "Legacy Suite"; name real companies, platforms, or concrete substitute workflows.

For each competitor provide:
- name: Real company/product name.
- pricing: Actual or realistic market pricing (e.g. "$29-$99/mo", "Freemium + 2.9% fee", "Enterprise ~$15k/yr").
- strengths: 2-4 genuine reasons customers choose them.
- weaknesses: 2-4 concrete product, UX, or pricing limitations.
- market_gap: The exact wedge or underserved segment this startup can win."""


def competitor_analysis_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        CompetitorOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nValidation:\n{validation}\n\nMarket Research:\n{market}",
        {
            "idea_brief": format_idea_brief(state),
            "validation": serialize_state_value(state.get("validation")),
            "market": serialize_state_value(state.get("market")),
        },
    )
    return {"competitors": response}
