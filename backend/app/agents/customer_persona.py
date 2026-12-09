from app.graph.state import StartupState
from app.schemas.startup import CustomerPersonaOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a principal User Researcher and Buyer Persona Architect.
Define the primary beachhead buyer persona most likely to adopt and pay for this product first.

Output rules:
- age: Specific age bracket (e.g. "26-40").
- occupation: Exact job role, business owner archetype, or consumer profile.
- behaviour: Concrete workflow habits, current workarounds, and purchasing triggers.
- pain_points: 3-5 acute, specific pains (quantify time or money lost where possible).
- goals: 3-5 measurable outcomes they want to achieve.
- needs: 3-5 essential capabilities required for them to switch from existing competitors."""


def customer_persona_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        CustomerPersonaOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nValidation:\n{validation}\n\nMarket:\n{market}\n\nCompetitors:\n{competitors}",
        {
            "idea_brief": format_idea_brief(state),
            "validation": serialize_state_value(state.get("validation")),
            "market": serialize_state_value(state.get("market")),
            "competitors": serialize_state_value(state.get("competitors")),
        },
    )
    return {"persona": response}
