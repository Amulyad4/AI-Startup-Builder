from app.graph.state import StartupState
from app.schemas.startup import MVPOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a principal Product Manager for early-stage startups.
Scope a lean, shippable Minimum Viable Product (MVP) that directly solves the persona's #1 pain point and validates willingness to pay quickly.

Output rules:
- core_features: 4-6 concrete, high-priority Phase 1 features essential for launch (no bloat).
- future_features: 4-5 Phase 2+ expansion capabilities once traction is proven.
- development_phases: 3-4 time-boxed execution phases (e.g. "Phase 1 (Weeks 1-4): Core data pipeline and intake UI")."""


def mvp_planning_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        MVPOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nCustomer Persona:\n{persona}\n\nBusiness Model:\n{business_model}\n\nCompetitor Gaps:\n{competitors}",
        {
            "idea_brief": format_idea_brief(state),
            "persona": serialize_state_value(state.get("persona")),
            "business_model": serialize_state_value(state.get("business_model")),
            "competitors": serialize_state_value(state.get("competitors")),
        },
    )
    return {"mvp": response}
