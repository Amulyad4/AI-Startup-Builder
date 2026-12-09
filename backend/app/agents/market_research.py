from app.graph.state import StartupState
from app.schemas.startup import MarketResearchOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a senior Market Research Analyst specializing in bottoms-up and top-down venture sizing.
Produce realistic, internally consistent market telemetry specifically for the startup idea and validation brief.

Strict formatting rules (required for downstream charts):
- tam and market_size: Must be identical, formatted as a single clean USD string (e.g. "$14.8 Billion" or "$850 Million"). Never use ranges.
- sam: Serviceable Addressable Market, strictly smaller than TAM, single clean USD string (e.g. "$3.2 Billion").
- som: Realistic 3-year Serviceable Obtainable Market, strictly smaller than SAM, single clean USD string (e.g. "$180 Million").
- cagr: Single annual growth percentage string (e.g. "16.4%").
- target_market: Specific segment, geography, and customer tier being targeted first.
- trends, opportunities, challenges: 3-5 specific, non-generic points per list tailored to this sector."""


def market_research_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        MarketResearchOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nValidation Report:\n{validation}",
        {
            "idea_brief": format_idea_brief(state),
            "validation": serialize_state_value(state.get("validation")),
        },
    )
    # Keep market_size synced to tam if the model diverged slightly
    if response.tam and not response.market_size:
        response.market_size = response.tam
    elif response.market_size and not response.tam:
        response.tam = response.market_size
    return {"market": response}
