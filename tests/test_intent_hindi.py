"""Speech recognition returns Hindi in Devanagari, so the offline parser must read it."""

import pytest

from agents.intent_extraction_agent import simple_fallback_parser


@pytest.mark.parametrize(
    ("spoken", "item"),
    [
        ("सफेद चने ऑर्डर कर दो", "chana"),
        ("दो किलो आटा चाहिए", "atta"),
        ("दूध ख़त्म हो गया", "milk"),
        ("एक किलो प्याज़ मंगवा दो", "onion"),
        ("Safed chane order kar do", "chana"),
    ],
)
def test_spoken_request_is_understood(spoken, item):
    result = simple_fallback_parser(spoken)
    assert result["item"] == item
    assert result["intent"] == "buy_grocery"


def test_unknown_request_is_not_guessed():
    assert simple_fallback_parser("आज मौसम कैसा है") is None
