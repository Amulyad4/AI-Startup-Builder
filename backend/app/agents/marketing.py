from app.graph.state import StartupState
from app.schemas.startup import MarketingOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a Startup Chief Marketing Officer (CMO) specializing in capital-efficient go-to-market execution.
Create a practical marketing and distribution playbook tailored to the buyer persona, pricing, and CAC constraints.

Output rules:
- branding: Distinct positioning statement and core value proposition hook that separates this from competitors.
- marketing_channels: 4-5 concrete, prioritized acquisition channels where this exact persona already spends time.
- launch_plan: Phased 90-day launch sequence (design partners -> closed beta -> public launch).
- customer_acquisition: Specific repeatable tactics to acquire the first 100 paying customers within the target CAC.
- growth_strategy: Compounding retention, referral, or product-led growth loop for Year 1-3 scale."""


def marketing_strategy_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        MarketingOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nCompetitors:\n{competitors}\n\nCustomer Persona:\n{persona}\n\nBusiness Model:\n{business_model}\n\nFinancial Targets:\n{financial}",
        {
            "idea_brief": format_idea_brief(state),
            "competitors": serialize_state_value(state.get("competitors")),
            "persona": serialize_state_value(state.get("persona")),
            "business_model": serialize_state_value(state.get("business_model")),
            "financial": serialize_state_value(state.get("financial")),
        },
    )
    return {"marketing": response}
