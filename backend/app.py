"""Shared Flask REST API for PhishGuard AI (Website + Chrome Extension).

Provides:
- GET  /health
- POST /predict
- GET  /model-info

Security & Privacy guarantees:
- Loads local trained model and vectorizer once at startup.
- Analyzes URL text only; never fetches, resolves, or visits submitted URLs.
- Does not log submitted URLs by default.
- Enforces input validation, rate limiting, security headers, and strict CORS.
"""

from __future__ import annotations

import json
import os
import pickle
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlsplit

from flask import Flask, Response, jsonify, request
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.middleware.proxy_fix import ProxyFix

from preprocess import (
    normalize_url,
    preprocess_url,
    redact_sensitive_query_params,
    tokenize_and_stem,
)

APP_VERSION = "1.0.0"
MAX_URL_LENGTH = 2048
DEFAULT_THRESHOLD = 0.50

_DISALLOWED_SCHEME_RE = re.compile(
    r"^(javascript|data|vbscript|file|about|chrome|chrome-extension|blob|mailto):",
    re.IGNORECASE,
)
_SCHEME_PREFIX_RE = re.compile(r"^[a-zA-Z][a-zA-Z0-9+.-]*://")
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x1f\x7f]")
_IPV4_RE = re.compile(r"^(?:\d{1,3}\.){3}\d{1,3}$")
_HOSTNAME_RE = re.compile(
    r"^(?:localhost|(?:\d{1,3}\.){3}\d{1,3}|(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,63})$"
)
_SUSPICIOUS_TOKENS = frozenset(
    {
        "login",
        "signin",
        "verify",
        "verif",
        "updat",
        "secur",
        "account",
        "bank",
        "paypal",
        "confirm",
        "password",
        "wallet",
        "webscr",
        "suspend",
        "unlock",
    }
)


def _parse_allowed_origins() -> Any:
    extension_origin_re = re.compile(r"^chrome-extension://[a-z]{32}$")
    raw = os.environ.get("ALLOWED_ORIGINS", "").strip()
    if raw:
        origins: List[Any] = []
        for item in raw.split(","):
            val = item.strip()
            if not val:
                continue
            if val == "chrome-extension://*":
                origins.append(extension_origin_re)
            else:
                origins.append(val)
        if extension_origin_re not in origins:
            origins.append(extension_origin_re)
        return origins
    return [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        extension_origin_re,
        re.compile(r"^https://.*\.vercel\.app$"),
    ]


def validate_url_input(raw_url: Any) -> Tuple[Optional[str], Optional[str]]:
    """Validate submitted URL text strictly without any network calls."""
    if not isinstance(raw_url, str):
        return None, "Field 'url' must be a non-empty string."

    trimmed = raw_url.strip()
    if not trimmed:
        return None, "Field 'url' cannot be empty."

    if len(trimmed) > MAX_URL_LENGTH:
        return None, f"URL exceeds maximum length of {MAX_URL_LENGTH} characters."

    if _CONTROL_CHARS_RE.search(trimmed):
        return None, "URL contains invalid control characters."

    if any(ch.isspace() for ch in trimmed):
        return None, "URL cannot contain whitespace characters."

    if _DISALLOWED_SCHEME_RE.match(trimmed):
        return None, "Unsupported or unsafe URL scheme for lexical URL scanning."

    candidate = trimmed if _SCHEME_PREFIX_RE.match(trimmed) else f"https://{trimmed}"
    try:
        parsed = urlsplit(candidate)
    except ValueError:
        return None, "Malformed URL syntax."

    if parsed.scheme.lower() not in {"http", "https"}:
        return None, "Only http:// and https:// URLs (or bare domains) are supported."

    hostname = (parsed.hostname or "").strip().lower().rstrip(".")
    if not hostname or not _HOSTNAME_RE.match(hostname):
        return None, "URL must include a valid domain name or IPv4 address."

    return trimmed, None


def compute_risk_level(phishing_prob: float, threshold: float) -> str:
    """Map phishing probability and decision threshold to Low, Medium, or High risk."""
    if phishing_prob >= max(threshold, 0.60):
        return "High"
    if phishing_prob >= 0.35 or phishing_prob >= threshold:
        return "Medium"
    return "Low"


def build_recommendations(classification: str, risk_level: str, has_https: bool) -> List[str]:
    """Generate actionable, non-alarmist security guidance for the user."""
    if classification == "Phishing" or risk_level == "High":
        return [
            "Do not enter passwords, OTP codes, payment details, or personal information on this page.",
            "Verify the website by typing the official organization domain manually or using a trusted bookmark.",
            "Check the exact domain spelling for typosquatting, extra hyphens, or unexpected subdomains.",
            "If you reached this URL from an email or message, report it to your security team or provider.",
        ]
    if risk_level == "Medium":
        recs = [
            "Treat this URL with caution — lexical signals are borderline or uncertain.",
            "Confirm the sender and inspect the registered domain carefully before signing in.",
        ]
        if not has_https:
            recs.append("This URL does not specify HTTPS; avoid transmitting sensitive data over unencrypted HTTP.")
        return recs

    recs = [
        "Predicted low lexical phishing risk, but a Healthy result does not guarantee website safety.",
        "Always confirm the domain name and TLS padlock before entering sensitive credentials.",
    ]
    if not has_https:
        recs.append("Prefer HTTPS rather than plain HTTP when submitting forms or logging in.")
    return recs


def extract_static_url_analysis(raw_url: str, stemmed_tokens: List[str]) -> Dict[str, Any]:
    """Extract safe, text-only lexical indicators from the submitted URL string."""
    candidate = raw_url if _SCHEME_PREFIX_RE.match(raw_url) else f"https://{raw_url}"
    parsed = urlsplit(candidate)
    hostname = (parsed.hostname or "").lower()
    subdomains = [part for part in hostname.split(".") if part]
    flagged_tokens = sorted({tok for tok in stemmed_tokens if tok in _SUSPICIOUS_TOKENS})

    return {
        "normalized_preview": normalize_url(redact_sensitive_query_params(raw_url))[:160],
        "domain": hostname,
        "has_https": raw_url.lower().startswith("https://"),
        "has_ip_address": bool(_IPV4_RE.match(hostname)),
        "has_at_symbol": "@" in raw_url,
        "url_length": len(raw_url),
        "subdomain_depth": max(0, len(subdomains) - 2) if not _IPV4_RE.match(hostname) else 0,
        "token_count": len(stemmed_tokens),
        "stemmed_tokens_preview": stemmed_tokens[:12],
        "flagged_lexical_tokens": flagged_tokens,
    }


def _load_artifacts(models_dir: Path) -> Tuple[Any, Any, Dict[str, Any]]:
    """Load locally trained model, vectorizer, and metrics from models_dir."""
    model_path = (models_dir / "model.pkl").resolve()
    vectorizer_path = (models_dir / "vectorizer.pkl").resolve()
    metrics_path = (models_dir / "metrics.json").resolve()

    # Guard against path traversal
    if model_path.parent != models_dir.resolve() or vectorizer_path.parent != models_dir.resolve():
        raise RuntimeError("Invalid model artifact path.")

    if not model_path.exists() or not vectorizer_path.exists():
        raise FileNotFoundError("Trained model artifacts not found. Run backend/train.py first.")

    with vectorizer_path.open("rb") as fh:
        vectorizer = pickle.load(fh)
    with model_path.open("rb") as fh:
        model = pickle.load(fh)

    metrics: Dict[str, Any] = {}
    if metrics_path.exists():
        with metrics_path.open("r", encoding="utf-8") as fh:
            metrics = json.load(fh)

    return model, vectorizer, metrics


def create_app(testing: bool = False, models_dir: Optional[Path] = None) -> Flask:
    """Application factory for the PhishGuard AI Flask REST API."""
    app = Flask(__name__)
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
    app.config["JSON_SORT_KEYS"] = False
    app.config["TESTING"] = testing

    base_dir = Path(__file__).resolve().parent
    resolved_models_dir = models_dir or (base_dir / "models")

    CORS(
        app,
        resources={r"/*": {"origins": _parse_allowed_origins()}},
        methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
        supports_credentials=False,
        max_age=3600,
    )

    rate_limit_enabled = not testing and os.environ.get("DISABLE_RATE_LIMIT", "").lower() != "true"
    limiter = Limiter(
        key_func=get_remote_address,
        app=app,
        default_limits=[os.environ.get("RATELIMIT_DEFAULT", "240 per hour")] if rate_limit_enabled else [],
        storage_uri="memory://",
        enabled=rate_limit_enabled,
    )
    app.extensions["phishguard_limiter"] = limiter

    model_state: Dict[str, Any] = {
        "loaded": False,
        "error": None,
        "model": None,
        "vectorizer": None,
        "metrics": {},
        "model_name": "Logistic Regression",
        "default_threshold": DEFAULT_THRESHOLD,
    }

    try:
        model, vectorizer, metrics = _load_artifacts(resolved_models_dir)
        model_state["model"] = model
        model_state["vectorizer"] = vectorizer
        model_state["metrics"] = metrics
        model_state["model_name"] = metrics.get("selected_model", {}).get(
            "name", type(model).__name__
        )
        model_state["default_threshold"] = float(metrics.get("default_threshold", DEFAULT_THRESHOLD))
        model_state["loaded"] = True
    except Exception as exc:  # pragma: no cover - verified in startup failure cases
        model_state["error"] = str(exc)

    app.extensions["phishguard_state"] = model_state

    @app.after_request
    def add_security_headers(response: Response) -> Response:
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Content-Security-Policy"] = "default-src 'none'"
        if request.path == "/predict":
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/health")
    def health() -> Tuple[Response, int]:
        loaded = bool(model_state["loaded"])
        payload = {
            "status": "ok" if loaded else "unavailable",
            "model_loaded": loaded,
            "model_name": model_state["model_name"] if loaded else None,
            "default_threshold": model_state["default_threshold"],
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "version": APP_VERSION,
        }
        if not loaded:
            payload["error"] = "ML model artifacts are not loaded."
            return jsonify(payload), 503
        return jsonify(payload), 200

    @app.get("/model-info")
    def model_info() -> Tuple[Response, int]:
        if not model_state["loaded"]:
            return jsonify({"error": "Model artifacts are unavailable."}), 503
        return jsonify(model_state["metrics"]), 200

    @app.post("/predict")
    @limiter.limit(os.environ.get("RATELIMIT_PREDICT", "60 per minute"))
    def predict() -> Tuple[Response, int]:
        if not model_state["loaded"]:
            return jsonify({"error": "Prediction service unavailable: model not loaded."}), 503

        if not request.is_json:
            return jsonify({"error": "Request Content-Type must be application/json."}), 400

        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return jsonify({"error": "Request body must be a valid JSON object."}), 400

        raw_url, err = validate_url_input(body.get("url"))
        if err or raw_url is None:
            return jsonify({"error": err or "Invalid URL."}), 400

        threshold = model_state["default_threshold"]
        if "threshold" in body and body["threshold"] is not None:
            try:
                threshold = float(body["threshold"])
            except (TypeError, ValueError):
                return jsonify({"error": "Field 'threshold' must be a number between 0.1 and 0.9."}), 400
            if not (0.1 <= threshold <= 0.9):
                return jsonify({"error": "Field 'threshold' must be between 0.1 and 0.9."}), 400

        # Minimize sensitive query values while keeping identical NLP tokenization
        minimized_url = redact_sensitive_query_params(raw_url)
        stemmed_tokens = tokenize_and_stem(minimized_url)
        processed_text = preprocess_url(minimized_url)

        vectorizer = model_state["vectorizer"]
        model = model_state["model"]

        features = vectorizer.transform([processed_text])
        proba = model.predict_proba(features)[0]
        healthy_prob = float(proba[0])
        phishing_prob = float(proba[1])

        classification = "Phishing" if phishing_prob >= threshold else "Healthy"
        risk_level = compute_risk_level(phishing_prob, threshold)
        analysis = extract_static_url_analysis(minimized_url, stemmed_tokens)
        recommendations = build_recommendations(
            classification, risk_level, analysis["has_https"]
        )

        return (
            jsonify(
                {
                    "classification": classification,
                    "phishing_probability": round(phishing_prob, 4),
                    "healthy_probability": round(healthy_prob, 4),
                    "risk_level": risk_level,
                    "threshold": round(threshold, 2),
                    "model_name": model_state["model_name"],
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "analysis": analysis,
                    "recommendations": recommendations,
                    "disclaimer": (
                        "Predictions are automated statistical estimates from URL text patterns; "
                        "a Healthy result does not guarantee website safety."
                    ),
                }
            ),
            200,
        )

    @app.errorhandler(400)
    def handle_bad_request(error: Any) -> Tuple[Response, int]:
        return jsonify({"error": "Bad request."}), 400

    @app.errorhandler(404)
    def handle_not_found(error: Any) -> Tuple[Response, int]:
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(error: Any) -> Tuple[Response, int]:
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(429)
    def handle_rate_limit(error: Any) -> Tuple[Response, int]:
        return jsonify({"error": "Rate limit exceeded. Please wait before scanning again."}), 429

    @app.errorhandler(500)
    def handle_internal_error(error: Any) -> Tuple[Response, int]:
        return jsonify({"error": "Internal server error."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug_mode = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug_mode)
