from pydantic import BaseModel, Field
from typing import List, Optional

# --- Request/Response Schemas ---


class StartupRequest(BaseModel):
    startup_idea: str = Field(..., description="The initial startup idea from the user")
    problem: Optional[str] = Field(None, description="Optional problem statement from intake")
    audience: Optional[str] = Field(None, description="Optional target audience from intake")
    user_id: Optional[int] = Field(None, description="Optional user ID who owns this blueprint")
    user_email: Optional[str] = Field(None, description="Optional user email who owns this blueprint")
    industry: Optional[str] = Field(None, description="Target industry")


class IdeaValidationOutput(BaseModel):
    problem: str = Field(description="Clear, specific statement of the core problem the startup solves")
    solution: str = Field(description="Clear description of the proposed AI/product solution and value proposition")
    feasibility_score: int = Field(ge=0, le=100, description="Realistic technical & execution feasibility score from 0 to 100")
    innovation_score: int = Field(ge=0, le=100, description="Realistic market differentiation & innovation score from 0 to 100")
    strengths: List[str] = Field(description="3-5 concrete, idea-specific strengths")
    weaknesses: List[str] = Field(description="3-5 honest execution or market weaknesses")
    suggestions: List[str] = Field(description="3-5 actionable, high-impact recommendations to improve viability")


class MarketResearchOutput(BaseModel):
    industry: str = Field(description="Primary industry and sub-sector")
    market_size: str = Field(description="Total Addressable Market (TAM) in a single clean USD string, e.g. '$14.8 Billion'")
    tam: str = Field(description="Total Addressable Market (TAM) as a single clean USD figure, e.g. '$14.8 Billion'")
    sam: str = Field(description="Serviceable Addressable Market (SAM) smaller than TAM, e.g. '$3.4 Billion'")
    som: str = Field(description="Serviceable Obtainable Market (SOM) in years 1-3 smaller than SAM, e.g. '$280 Million'")
    cagr: str = Field(description="Estimated annual market growth rate percentage, e.g. '16.5%'")
    target_market: str = Field(description="Specific description of the initial target market segment")
    trends: List[str] = Field(description="3-5 concrete current industry trends")
    opportunities: List[str] = Field(description="3-5 emerging market opportunities")
    challenges: List[str] = Field(description="3-5 structural market challenges or adoption barriers")


class Competitor(BaseModel):
    name: str = Field(description="Real, specific company or incumbent alternative name")
    strengths: List[str] = Field(description="2-4 specific strengths of this competitor")
    weaknesses: List[str] = Field(description="2-4 specific weaknesses or blind spots")
    pricing: str = Field(description="Concrete pricing model or price range, e.g. '$49-$199/mo' or 'Free + 2.9% fee'")
    market_gap: str = Field(description="Specific unserved customer need or gap this startup can exploit")


class CompetitorOutput(BaseModel):
    competitors: List[Competitor] = Field(description="3-5 top real competitors or direct alternatives")


class CustomerPersonaOutput(BaseModel):
    age: str = Field(description="Specific target age bracket, e.g. '28-42'")
    occupation: str = Field(description="Specific buyer role, title, or consumer profile")
    pain_points: List[str] = Field(description="3-5 concrete, quantified daily pain points")
    goals: List[str] = Field(description="3-5 measurable outcomes the customer wants")
    behaviour: str = Field(description="Buying habits, workflow patterns, and tool discovery behavior")
    needs: List[str] = Field(description="3-5 essential product requirements to convert and retain this persona")


class BusinessModelOutput(BaseModel):
    revenue_model: str = Field(description="Primary monetization structure and revenue mechanics")
    pricing: str = Field(description="Concrete pricing tiers with USD prices, e.g. 'Starter $29/mo, Pro $99/mo, Enterprise Custom'")
    channels: List[str] = Field(description="3-5 concrete customer acquisition and distribution channels")
    key_resources: List[str] = Field(description="3-5 critical technical, data, or operational resources")
    cost_structure: str = Field(description="Primary fixed and variable cost drivers (compute, APIs, support, GTM)")


class MVPOutput(BaseModel):
    core_features: List[str] = Field(description="4-6 tightly scoped Phase 1 MVP features to ship first")
    future_features: List[str] = Field(description="4-5 Phase 2+ expansion features after product-market fit")
    development_phases: List[str] = Field(description="3-4 time-boxed build phases, e.g. 'Phase 1 (Weeks 1-4): Core intake & workflow engine'")


class FinancialOutput(BaseModel):
    estimated_cost: str = Field(description="One-time upfront setup capital to reach launch as a single USD figure, e.g. '$45,000'")
    monthly_expense: str = Field(description="Estimated monthly operating burn as a single USD figure, e.g. '$6,500'")
    expected_revenue: str = Field(description="Projected Year 1 ARR as a single USD figure, e.g. '$240,000'")
    y1_arr: str = Field(description="Year 1 Annual Recurring Revenue as a single USD figure, e.g. '$240,000'")
    y2_arr: str = Field(description="Year 2 Annual Recurring Revenue larger than Y1, e.g. '$780,000'")
    y3_arr: str = Field(description="Year 3 Annual Recurring Revenue larger than Y2, e.g. '$2.2 Million'")
    break_even: str = Field(description="Estimated months to break even in exact format '<N> months', e.g. '14 months'")
    roi: str = Field(description="Projected 3-year ROI multiple or percentage, e.g. '4.8x'")
    cac: str = Field(description="Estimated Customer Acquisition Cost as a single USD figure, e.g. '$220'")
    ltv: str = Field(description="Estimated Customer Lifetime Value as a single USD figure, e.g. '$1,320'")
    ltv_cac: str = Field(description="LTV to CAC ratio consistent with ltv/cac, e.g. '6.0x'")
    gross_margin: str = Field(description="Expected gross margin percentage, e.g. '78%'")


class RiskOutput(BaseModel):
    technical_risk: str = Field(description="Specific technical, AI reliability, or scaling risk")
    financial_risk: str = Field(description="Specific burn rate, unit economics, or pricing risk")
    legal_risk: str = Field(description="Specific regulatory, privacy, IP, or compliance risk")
    market_risk: str = Field(description="Specific adoption, churn, or competitive response risk")
    mitigation: List[str] = Field(description="4-5 concrete, actionable mitigation strategies mapped to the risks above")


class MarketingOutput(BaseModel):
    branding: str = Field(description="Clear brand positioning statement and value hook")
    marketing_channels: List[str] = Field(description="4-5 high-leverage marketing and distribution channels")
    launch_plan: str = Field(description="Concrete 90-day launch plan from beta design partners to public release")
    customer_acquisition: str = Field(description="Actionable tactics to acquire the first 100 paying customers")
    growth_strategy: str = Field(description="Long-term compounding growth loop or retention flywheel")


class PitchDeckOutput(BaseModel):
    title: str = Field(description="Memorable startup name & 1-line investor tagline")
    problem: str = Field(description="Compelling problem slide summary with quantified pain")
    solution: str = Field(description="Clear solution slide explaining product & differentiation")
    market: str = Field(description="Market slide citing TAM, SAM, SOM, and CAGR from Market Research")
    competition: str = Field(description="Competition slide highlighting named rivals and defensible moat")
    business_model: str = Field(description="Business model slide summarizing pricing and unit economics")
    financials: str = Field(description="Financials slide citing setup capital, Y1-Y3 ARR, and break-even")
    ask: str = Field(description="Concrete funding ask, runway duration, and allocation breakdown")
    roadmap: str = Field(description="Milestone roadmap covering MVP launch, early traction, and scaling")


class StartupResponse(BaseModel):
    validation: Optional[IdeaValidationOutput] = None
    market: Optional[MarketResearchOutput] = None
    competitors: Optional[CompetitorOutput] = None
    persona: Optional[CustomerPersonaOutput] = None
    business_model: Optional[BusinessModelOutput] = None
    mvp: Optional[MVPOutput] = None
    financial: Optional[FinancialOutput] = None
    risk: Optional[RiskOutput] = None
    marketing: Optional[MarketingOutput] = None
    pitch: Optional[PitchDeckOutput] = None


class StartupTaskResponse(BaseModel):
    task_id: str
    status: str = "processing"
    message: str = "Multi-agent swarm has started analyzing your idea."


class StartupStatusResponse(BaseModel):
    task_id: str
    status: str
    error: Optional[str] = None
    result: Optional[StartupResponse] = None
    current_agent: Optional[str] = None
    current_agent_name: Optional[str] = None
    completed_agents: Optional[List[str]] = Field(default_factory=list)
    progress_percent: Optional[int] = 0
