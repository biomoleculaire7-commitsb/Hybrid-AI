import os
import re
import time
import requests
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
FIREWORKS_API_KEY = os.environ.get("FIREWORKS_API_KEY", "")
FIREWORKS_MODEL = os.environ.get(
    "FIREWORKS_MODEL", "accounts/fireworks/models/gemma2-9b-it"
)
FIREWORKS_URL = "https://api.fireworks.ai/inference/v1/chat/completions"

# Rough per-call cost estimates used only to demonstrate savings (USD).
COST_LOCAL = 0.0004
COST_REMOTE = 0.012

# In-memory stats (single-process demo store; resets on restart/redeploy).
stats = {"local": 0, "remote": 0}

# Keywords that push a query toward the "remote / complex" model.
COMPLEX_KEYWORDS = [
    # English
    "architecture", "design a system", "design system", "microservice",
    "scalable", "optimi", "algorithm", "refactor", "explain in depth",
    "compare", "trade-off", "security", "concurrency", "distributed",
    # Arabic
    "صمم", "معمارية", "نظام كامل", "قابل للتوسع", "حسّن", "خوارزمية",
    "أعد هيكلة", "اشرح بعمق", "قارن", "أمان", "موزع",
]

WORD_COUNT_THRESHOLD = 18


def classify_query(text: str) -> str:
    """Very lightweight heuristic router.

    Returns 'remote' when the query looks complex (long, or contains
    keywords associated with design/architecture/optimization tasks),
    otherwise 'local'.
    """
    lowered = text.lower()
    word_count = len(re.findall(r"\w+", text))

    if word_count >= WORD_COUNT_THRESHOLD:
        return "remote"

    for kw in COMPLEX_KEYWORDS:
        if kw in lowered:
            return "remote"

    return "local"


def answer_locally(text: str) -> str:
    """Stand-in for a small local model running on AMD hardware.

    Kept intentionally simple/fast for the demo: a compact response
    that would, in a full build, come from a small model served via
    ROCm on AMD Developer Cloud.
    """
    return (
        "(local model) Quick take: " + text.strip().rstrip("؟?") +
        " — for something this short, a small local model can usually "
        "handle it directly without calling out to a larger model."
    )


def answer_remotely(text: str) -> str:
    """Calls Fireworks AI (Gemma) when an API key is configured.

    Falls back to a clearly-labeled demo response when no key is set,
    so the app still runs end-to-end without credentials.
    """
    if not FIREWORKS_API_KEY:
        return (
            "(remote model — demo mode, no FIREWORKS_API_KEY set) "
            "This query looks complex enough to route to Gemma 4. "
            "Add a Fireworks API key to get a real answer here."
        )

    try:
        resp = requests.post(
            FIREWORKS_URL,
            headers={
                "Authorization": f"Bearer {FIREWORKS_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": FIREWORKS_MODEL,
                "messages": [{"role": "user", "content": text}],
                "max_tokens": 500,
            },
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]
    except Exception as exc:  # keep the demo alive even if the call fails
        return f"(remote model error, showing fallback) {exc}"


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/ask", methods=["POST"])
def ask():
    payload = request.get_json(force=True) or {}
    question = (payload.get("question") or "").strip()

    if not question:
        return jsonify({"error": "empty_question"}), 400

    route = classify_query(question)
    start = time.time()

    if route == "local":
        answer = answer_locally(question)
        stats["local"] += 1
    else:
        answer = answer_remotely(question)
        stats["remote"] += 1

    elapsed_ms = int((time.time() - start) * 1000)

    total_calls = stats["local"] + stats["remote"]
    actual_cost = stats["local"] * COST_LOCAL + stats["remote"] * COST_REMOTE
    baseline_cost = total_calls * COST_REMOTE
    savings_pct = (
        round((1 - actual_cost / baseline_cost) * 100)
        if baseline_cost > 0 else 0
    )

    return jsonify({
        "route": route,
        "answer": answer,
        "elapsed_ms": elapsed_ms,
        "stats": {
            "local": stats["local"],
            "remote": stats["remote"],
            "actual_cost": round(actual_cost, 4),
            "baseline_cost": round(baseline_cost, 4),
            "savings_pct": savings_pct,
        },
    })


@app.route("/api/reset", methods=["POST"])
def reset():
    stats["local"] = 0
    stats["remote"] = 0
    return jsonify({"ok": True})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
