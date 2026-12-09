from app.graph.state import StartupState
from app.schemas.startup import FinancialOutput
from app.agents.context import format_idea_brief, serialize_state_value, run_structured_agent

SYSTEM_PROMPT = """You are a Startup CFO and Unit Economics Modeler.
Build realistic, internally consistent 3-year financial projections grounded in the pricing, MVP scope, and market size.

Strict formatting and math rules (required for dashboard KPI cards and charts):
- All dollar fields (estimated_cost, monthly_expense, expected_revenue, y1_arr, y2_arr, y3_arr, cac, ltv) MUST be single clean USD strings like "$45,000", "$6,500", "$240,000", "$1.8 Million". NEVER use ranges (no "$30k-$50k") or words like "approx".
- expected_revenue and y1_arr must match (Year 1 ARR, e.g. "$240,000").
- ARR progression must be realistic and monotonic: y1_arr < y2_arr < y3_arr.
- break_even: MUST be strictly in months using "<N> months" format, e.g. "14 months" (never write "Year 2" or a range).
- cac and ltv: Realistic Customer Acquisition Cost and Lifetime Value consistent with pricing.
- ltv_cac: Must match ltv / cac formatted as "<X.X>x" (e.g. "5.5x").
- gross_margin: Percentage string after hosting/AI/payment fees (e.g. "76%").
- roi: 3-year Return on Investment multiple formatted as "<X.X>x" (e.g. "4.5x") or percentage (e.g. "280%")."""


def financial_planning_node(state: StartupState) -> StartupState:
    response = run_structured_agent(
        FinancialOutput,
        SYSTEM_PROMPT,
        "{idea_brief}\n\nMarket:\n{market}\n\nBusiness Model:\n{business_model}\n\nMVP Scope:\n{mvp}",
        {
            "idea_brief": format_idea_brief(state),
            "market": serialize_state_value(state.get("market")),
            "business_model": serialize_state_value(state.get("business_model")),
            "mvp": serialize_state_value(state.get("mvp")),
        },
    )
    if response.y1_arr and not response.expected_revenue:
        response.expected_revenue = response.y1_arr
    elif response.expected_revenue and not response.y1_arr:
        response.y1_arr = response.expected_revenue
    return {"financial": response}
