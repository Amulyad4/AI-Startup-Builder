from app.graph.state import StartupState
from app.schemas.startup import BusinessModelOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a Startup Business Model Strategist.
Design a commercially viable monetization and distribution model aligned with the buyer persona and competitor pricing gaps.

Output rules:
- revenue_model: Clear monetization mechanism (e.g. tiered SaaS + usage fee, marketplace take-rate, subscription).
- pricing: Specific tiers with concrete USD numbers anchored against competitor pricing.
- channels: 3-5 realistic distribution channels to reach the target persona.
- key_resources: 3-5 core technical, data, or partnership assets required to deliver value.
- cost_structure: Clear breakdown of fixed and variable cost drivers (cloud/AI inference, APIs, support, acquisition)."""


def business_model_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        BusinessModelOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nMarket:\n{market}\n\nCompetitors:\n{competitors}\n\nCustomer Persona:\n{persona}",
        {
            "idea_brief": format_idea_brief(state),
            "market": serialize_state_value(state.get("market")),
            "competitors": serialize_state_value(state.get("competitors")),
            "persona": serialize_state_value(state.get("persona")),
        },
    )
    return {"business_model": response}
