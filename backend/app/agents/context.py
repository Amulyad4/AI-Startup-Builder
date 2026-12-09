import json
from typing import Any, Type, TypeVar
from pydantic import BaseModel
from langchain_core.prompts import ChatPromptTemplate
from app.llm.gemini import get_llm

T = TypeVar("T", bound=BaseModel)


def serialize_state_value(val: Any) -> str:
    """Convert Pydantic models or dicts into compact, readable JSON for downstream agents."""
    if val is None:
        return "Not available yet."
    if hasattr(val, "model_dump"):
        return json.dumps(val.model_dump(), separators=(",", ":"))
    if hasattr(val, "dict"):
        return json.dumps(val.dict(), separators=(",", ":"))
    if isinstance(val, (dict, list)):
        return json.dumps(val, separators=(",", ":"))
    return str(val)


def format_idea_brief(state: dict) -> str:
    """Build a consistent startup brief from state fields."""
    parts = [f"Startup Idea: {state.get('startup_idea', '')}"]
    if state.get("industry"):
        parts.append(f"Target Sector: {state['industry']}")
    if state.get("problem"):
        parts.append(f"Stated Problem: {state['problem']}")
    if state.get("audience"):
        parts.append(f"Stated Audience: {state['audience']}")
    return "\n".join(parts)


def run_structured_agent(
    schema: Type[T],
    system_prompt: str,
    user_template: str,
    variables: dict[str, Any],
) -> T:
    """Invoke RobustLLM with structured output and clean prompt formatting."""
    llm = get_llm()
    structured_llm = llm.with_structured_output(schema)
    prompt = ChatPromptTemplate.from_messages([
        ("system", system_prompt),
        ("user", user_template),
    ])
    chain = prompt | structured_llm
    return chain.invoke(variables)
