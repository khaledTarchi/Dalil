"""
ai_service.py — Groq AI integration for the Dalil Smart Guide.

Exposes a single public function:
    get_ai_response(user_message, user_location) -> str

Uses the llama-3.1-8b-instant model with an Algeria-specific system prompt.
The client is initialised once at module load (singleton pattern) to avoid
repeated SDK overhead on every request.
"""

import os
from groq import Groq
from config import ActiveConfig

# ---------------------------------------------------------------------------
# Singleton Groq client — initialised once per process
# ---------------------------------------------------------------------------
_client = None  # type: Groq | None  (reset on every process restart)


def _get_client() -> Groq:
    """Lazy-initialise and return the shared Groq client."""
    global _client
    if _client is None:
        api_key = ActiveConfig.GROQ_API_KEY
        if not api_key:
            raise RuntimeError(
                "GROQ_API_KEY is not configured. "
                "Set it in config.py or as an environment variable."
            )
        _client = Groq(api_key=api_key)
    return _client


# ---------------------------------------------------------------------------
# Public interface
# ---------------------------------------------------------------------------
def get_ai_response(user_message: str, user_location: str) -> str:
    """
    Send a user message to the Groq AI and return the assistant's reply.

    Parameters
    ----------
    user_message  : str
        The raw text typed by the tourist.
    user_location : str
        Human-readable location string (reverse-geocoded coordinates or
        wilaya name) provided by the frontend.

    Returns
    -------
    str
        The model's response text.

    Raises
    ------
    Exception
        Re-raised from the Groq SDK — callers should catch and return 500.
    """
    client = _get_client()

    system_prompt = (
        f"You are a helpful Algerian AI tourist guide for the platform 'Dalil'. "
        f"The user is currently near: {user_location}. "
        f"Provide brief historical info, cultural insights, or service "
        f"recommendations based on their query. "
        f"Speak clearly and professionally. "
        f"Always answer in the same language the user used. "
        f"Keep responses concise — under 200 words."
    )

    chat_completion = client.chat.completions.create(
        messages=[
            {"role": "system",  "content": system_prompt},
            {"role": "user",    "content": user_message},
        ],
        model="llama-3.1-8b-instant",
        temperature=0.7,
        max_tokens=400,
    )

    return chat_completion.choices[0].message.content
