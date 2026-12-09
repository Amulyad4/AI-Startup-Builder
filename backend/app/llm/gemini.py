import os
import time
import logging
from pathlib import Path
from typing import Any, List, Optional
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.runnables import RunnableLambda
from app.config import get_settings

logger = logging.getLogger(__name__)

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"

# Prioritized Gemini models verified against this API key.
# Fast, high-availability models first, followed by additional fallbacks.
ACTIVE_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite-preview",
    "gemini-flash-lite-latest",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-latest",
    "gemini-3.7-flash",
    "gemini-3.8-flash",
]

# Process-wide cooldown map: model_name -> unix timestamp when it can be retried
_MODEL_COOLDOWN: dict[str, float] = {}


def get_current_api_key() -> str:
    """Fetch the latest Gemini API key from backend/.env or environment."""
    if ENV_PATH.exists():
        load_dotenv(dotenv_path=ENV_PATH, override=True)
    else:
        load_dotenv(override=True)
    return (os.getenv("GEMINI_API_KEY") or get_settings().GEMINI_API_KEY or "").strip()


def _is_transient_error(exc: Exception) -> bool:
    msg = str(exc).upper()
    return any(code in msg for code in ("503", "504", "UNAVAILABLE", "DEADLINE_EXCEEDED", "TIMEOUT"))


def _cooldown_seconds_for_error(exc: Exception) -> int:
    msg = str(exc).upper()
    if "429" in msg or "RESOURCE_EXHAUSTED" in msg or "404" in msg or "NOT_FOUND" in msg:
        return 600  # 10 minutes for quota exhaustion or unavailable model ID
    if _is_transient_error(exc):
        return 45  # Short cooldown for transient overload/timeout spikes
    return 60


def _ordered_healthy_models(models: List[str], include_cooling: bool = False) -> List[str]:
    now = time.time()
    healthy = [m for m in models if _MODEL_COOLDOWN.get(m, 0.0) <= now]
    if not include_cooling:
        return healthy
    cooling = sorted(
        [m for m in models if _MODEL_COOLDOWN.get(m, 0.0) > now],
        key=lambda m: _MODEL_COOLDOWN.get(m, 0.0),
    )
    return healthy + cooling


def _build_structured_model(model_name: str, api_key: str, schema: Any):
    kwargs: dict[str, Any] = {
        "model": model_name,
        "google_api_key": api_key,
        "timeout": 35.0,
        "max_retries": 0,
    }
    # Lite and 3.6+ fixed-sampling models ignore custom temperature and emit warnings
    if "lite" not in model_name and "3.6" not in model_name:
        kwargs["temperature"] = 0.4
    return ChatGoogleGenerativeAI(**kwargs).with_structured_output(schema)


class RobustLLM:
    """Wrapper providing structured output with cooldown-aware multi-model failover."""

    def __init__(self, models: Optional[List[str]] = None):
        self.models = models or list(ACTIVE_MODELS)
        self.api_key = get_current_api_key()

    def with_structured_output(self, schema: Any):
        def _try_models(candidates: List[str], api_key: str, prompt_input: Any, config: Any):
            last_exc: Optional[Exception] = None
            transient_models: List[str] = []
            for model_name in candidates:
                try:
                    runnable = _build_structured_model(model_name, api_key, schema)
                    result = runnable.invoke(prompt_input, config=config)
                    if result is None:
                        raise ValueError(f"Model '{model_name}' returned empty structured output")
                    _MODEL_COOLDOWN.pop(model_name, None)
                    return result, None, transient_models
                except Exception as exc:
                    last_exc = exc
                    cooldown = _cooldown_seconds_for_error(exc)
                    _MODEL_COOLDOWN[model_name] = time.time() + cooldown
                    if _is_transient_error(exc):
                        transient_models.append(model_name)
                    logger.warning(
                        "Model '%s' failed (%s); cooling down %ds and trying fallback.",
                        model_name,
                        str(exc).splitlines()[0][:140],
                        cooldown,
                    )
            return None, last_exc, transient_models

        def _invoke_with_failover(prompt_input: Any, config: Any = None):
            api_key = get_current_api_key()
            if not api_key:
                raise RuntimeError("GEMINI_API_KEY is missing in backend/.env")

            candidates = _ordered_healthy_models(self.models, include_cooling=True)
            result, last_exc, transient_models = _try_models(candidates, api_key, prompt_input, config)
            if result is not None:
                return result

            # One brief retry on transient 503/504 models after a short pause
            if transient_models:
                time.sleep(2.5)
                result, retry_exc, _ = _try_models(transient_models[:3], api_key, prompt_input, config)
                if result is not None:
                    return result
                last_exc = retry_exc or last_exc

            raise RuntimeError(f"All Gemini models failed. Last error: {last_exc}")

        return RunnableLambda(_invoke_with_failover)


def get_llm():
    return RobustLLM()
