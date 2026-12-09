from app.graph.state import StartupState
from app.schemas.startup import IdeaValidationOutput
from app.agents.context import format_idea_brief, run_structured_agent

SYSTEM_PROMPT = """You are a senior Venture Capital Partner and Startup Idea Validator.
Critically evaluate the startup concept below with realistic rigor—do not inflate scores or use generic buzzwords.

Output rules:
- problem: State the concrete user/business pain point and why existing workflows fail.
- solution: Explain the specific product mechanism and core AI/technical advantage.
- feasibility_score: Integer 0-100 reflecting real technical, distribution, and regulatory difficulty.
- innovation_score: Integer 0-100 reflecting genuine differentiation vs. existing alternatives.
- strengths: 3-5 specific advantages grounded in this exact idea.
- weaknesses: 3-5 honest risks, adoption frictions, or cold-start hurdles.
- suggestions: 3-5 concrete, actionable steps to de-risk and sharpen the wedge."""


def idea_validation_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        IdeaValidationOutput,
        SYSTEM_PROMPT,
        "{idea_brief}",
        {"idea_brief": format_idea_brief(state)},
    )
    return {"validation": response}
