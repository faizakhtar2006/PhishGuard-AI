"""Automated tests for PhishGuard AI preprocessing and Flask REST API."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from preprocess import (  # noqa: E402
    normalize_url,
    preprocess_url,
    redact_sensitive_query_params,
)


@pytest.fixture()
def client():
    test_app = create_app(testing=True)
    with test_app.test_client() as test_client:
        yield test_client


def test_url_normalization_consistency():
    assert normalize_url("https://www.Google.com/") == "google.com"
    assert normalize_url("http://google.com#section") == "google.com"
    assert preprocess_url("https://www.Google.com/login") == preprocess_url("google.com/login")


def test_sensitive_query_redaction():
    redacted = redact_sensitive_query_params(
        "https://example.com/auth?token=supersecret123&page=home"
    )
    assert "supersecret123" not in redacted
    assert "token=" in redacted
    assert "page=home" in redacted


def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True
    assert data["model_name"] in {"Logistic Regression", "Multinomial Naive Bayes"}


def test_model_info_endpoint(client):
    resp = client.get("/model-info")
    assert resp.status_code == 200
    data = resp.get_json()
    assert "dataset" in data
    assert "cross_validation" in data
    assert "test_evaluation" in data
    assert "selected_model" in data


def test_predict_healthy_and_synthetic_phishing(client):
    resp_good = client.post("/predict", json={"url": "https://www.wikipedia.org/wiki/Cybersecurity"})
    assert resp_good.status_code == 200
    good_data = resp_good.get_json()
    assert good_data["classification"] in {"Healthy", "Phishing"}
    assert abs(good_data["phishing_probability"] + good_data["healthy_probability"] - 1.0) <= 0.001
    assert good_data["risk_level"] in {"Low", "Medium", "High"}

    synthetic_phish = "http://secure-login-paypal-verify-account.example-security-check.com/webscr/update"
    resp_bad = client.post("/predict", json={"url": synthetic_phish})
    assert resp_bad.status_code == 200
    bad_data = resp_bad.get_json()
    assert bad_data["classification"] == "Phishing"
    assert bad_data["phishing_probability"] >= 0.5
    assert bad_data["risk_level"] in {"Medium", "High"}
    assert "disclaimer" in bad_data


def test_predict_validation_errors(client):
    for bad_payload in [
        {},
        {"url": ""},
        {"url": "   "},
        {"url": "javascript:alert(1)"},
        {"url": "not a valid url"},
        {"url": "https://example.com", "threshold": 0.99},
        {"url": "https://example.com/" + "a" * 2100},
    ]:
        resp = client.post("/predict", json=bad_payload)
        assert resp.status_code == 400
        assert "error" in resp.get_json()


def test_predict_requires_json(client):
    resp = client.post("/predict", data="url=https://example.com")
    assert resp.status_code == 400
