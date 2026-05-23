import re

INTEREST_WORDS = [
    "book", "appointment", "price", "fee", "available",
    "chahiye", "lena hai", "confirm", "fix", "schedule",
    "visit", "consultation", "inquiry", "check",
]
URGENCY_WORDS = [
    "today", "aaj", "now", "abhi", "urgent",
    "jaldi", "kal", "tomorrow", "asap", "immediately",
]
NEGATIVE_WORDS = [
    "expensive", "mehenga", "nahi", "not", "cancel",
    "sorry", "wrong", "no", "bad", "costly",
]
PHONE_PATTERN = re.compile(r"\b0[0-9]{9,10}\b|\b\+92[0-9]{10}\b|\b92[0-9]{10}\b")


def score_lead(transcript: list, duration_sec: int = 0) -> tuple[int, str]:
    user_text = " ".join(
        t.get("text", "") for t in transcript if t.get("role") == "user"
    ).lower()

    interest_words = sum(1 for w in INTEREST_WORDS if w in user_text)
    urgency_words = sum(1 for w in URGENCY_WORDS if w in user_text)
    question_count = user_text.count("?")
    negative_words = sum(1 for w in NEGATIVE_WORDS if w in user_text)
    caller_gave_phone = 1 if PHONE_PATTERN.search(user_text.replace(" ", "")) else 0

    score = 0
    score += min(interest_words * 15, 40)
    score += min(urgency_words * 10, 25)
    score += min(question_count * 5, 15)
    score -= negative_words * 8
    score += caller_gave_phone * 20

    if duration_sec > 60:
        score += 5
    if duration_sec > 120:
        score += 5

    score = max(0, min(100, score))
    label = "HOT" if score >= 65 else "WARM" if score >= 35 else "COLD"
    return score, label
