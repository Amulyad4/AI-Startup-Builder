from app.graph.state import StartupState
from app.schemas.startup import PitchDeckOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are an experienced Startup Pitch Coach preparing a Seed-stage investor deck.
Synthesize ALL preceding specialist analyses into a cohesive, numbers-backed pitch deck outline. Every figure cited in the slides (TAM/SAM/SOM, pricing, CAC/LTV, Y1-Y3 ARR, competitors, MVP phases) MUST stay strictly consistent with the upstream reports.

Output rules:
- title: Crisp startup brand name concept + one-line investor thesis.
- problem, solution: Quantified pain and sharp product differentiation.
- market: Cite exact TAM, SAM, SOM, and CAGR from Market Research.
- competition: Name the real incumbents and the defensible wedge.
- business_model: Summarize pricing tiers and unit economics (CAC, LTV, gross margin).
- financials: Summarize setup capital, Y1-Y3 ARR trajectory, and break-even horizon.
- ask: Concrete pre-seed/seed raise amount, runway (e.g. 18 months), and use-of-funds split.
- roadmap: Key milestones from MVP launch to Year 1 traction targets."""


def pitch_deck_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        PitchDeckOutput,
        SYSTEM_PROMPT,
        (
            "{idea_brief}\n\n"
            "Validation:\n{validation}\n\n"
            "Market:\n{market}\n\n"
            "Competitors:\n{competitors}\n\n"
            "Persona:\n{persona}\n\n"
            "Business Model:\n{business_model}\n\n"
            "MVP:\n{mvp}\n\n"
            "Financials:\n{financial}\n\n"
            "Risks:\n{risk}\n\n"
            "Marketing:\n{marketing}"
        ),
        {
            "idea_brief": format_idea_brief(state),
            "validation": serialize_state_value(state.get("validation")),
            "market": serialize_state_value(state.get("market")),
            "competitors": serialize_state_value(state.get("competitors")),
            "persona": serialize_state_value(state.get("persona")),
            "business_model": serialize_state_value(state.get("business_model")),
            "mvp": serialize_state_value(state.get("mvp")),
            "financial": serialize_state_value(state.get("financial")),
            "risk": serialize_state_value(state.get("risk")),
            "marketing": serialize_state_value(state.get("marketing")),
        },
    )
    return {"pitch": response}
