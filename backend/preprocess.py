"""Shared URL normalization, NLP preprocessing, and dataset cleaning utilities.

Both training (train.py) and inference (app.py) import these functions so that
URL normalization, tokenization, and stemming are strictly identical across the
entire ML pipeline.
"""

from __future__ import annotations

import re
from typing import TYPE_CHECKING, Dict, Iterable, List, Tuple
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from nltk.stem.snowball import SnowballStemmer
from nltk.tokenize import RegexpTokenizer

if TYPE_CHECKING:
    import pandas as pd

# Singletons initialized once for consistent, fast preprocessing
_TOKENIZER = RegexpTokenizer(r"[A-Za-z]+")
_STEMMER = SnowballStemmer("english")

_SCHEME_RE = re.compile(r"^[a-zA-Z][a-zA-Z0-9+.-]*://")
_WWW_RE = re.compile(r"^www\.")

# Query parameter names that commonly hold credentials or session secrets
SENSITIVE_QUERY_KEYS = frozenset(
    {
        "token",
        "access_token",
        "id_token",
        "refresh_token",
        "auth",
        "authorization",
        "session",
        "sessionid",
        "sid",
        "password",
        "passwd",
        "pass",
        "pwd",
        "secret",
        "api_key",
        "apikey",
        "key",
        "code",
        "otp",
        "pin",
        "signature",
        "sig",
        "credential",
        "jwt",
    }
)

LABEL_MAP: Dict[str, int] = {
    "good": 0,
    "healthy": 0,
    "benign": 0,
    "legitimate": 0,
    "safe": 0,
    "0": 0,
    "bad": 1,
    "phishing": 1,
    "malicious": 1,
    "1": 1,
}


def redact_sensitive_query_params(raw_url: str) -> str:
    """Replace sensitive query parameter values while preserving parameter names.

    This minimizes sensitive URL parameter exposure without altering alphabetic
    token names needed by the lexical model.
    """
    if not isinstance(raw_url, str) or "?" not in raw_url:
        return raw_url
    try:
        candidate = raw_url if _SCHEME_RE.match(raw_url.strip()) else f"http://{raw_url.strip()}"
        parts = urlsplit(candidate)
        if not parts.query:
            return raw_url
        pairs = parse_qsl(parts.query, keep_blank_values=True)
        redacted_pairs = [
            (k, "" if k.lower() in SENSITIVE_QUERY_KEYS else v) for k, v in pairs
        ]
        new_query = urlencode(redacted_pairs, doseq=True)
        rebuilt = urlunsplit(("", parts.netloc, parts.path, new_query, ""))
        return rebuilt.lstrip("/")
    except ValueError:
        return raw_url


def normalize_url(url: str) -> str:
    """Normalize a URL consistently for both training and inference.

    - Trims whitespace and lowercases
    - Strips URL fragments (#...)
    - Strips protocol scheme (http://, https://, etc.)
    - Strips leading 'www.'
    - Strips trailing '/'
    """
    if not isinstance(url, str):
        return ""
    cleaned = url.strip().lower()
    if "#" in cleaned:
        cleaned = cleaned.split("#", 1)[0]
    cleaned = _SCHEME_RE.sub("", cleaned)
    cleaned = _WWW_RE.sub("", cleaned)
    cleaned = cleaned.rstrip("/")
    return cleaned


def tokenize_and_stem(url: str) -> List[str]:
    """Normalize a URL, tokenize alphabetic segments, and apply Snowball stemming."""
    normalized = normalize_url(url)
    if not normalized:
        return []
    tokens = _TOKENIZER.tokenize(normalized)
    return [_STEMMER.stem(token) for token in tokens]


def preprocess_url(url: str) -> str:
    """Convert a raw URL into a space-joined string of stemmed alphabetic tokens."""
    return " ".join(tokenize_and_stem(url))


def preprocess_urls(urls: Iterable[str]) -> List[str]:
    """Preprocess an iterable of raw URLs."""
    return [preprocess_url(u) for u in urls]


def load_and_clean_dataset(csv_path: str) -> Tuple[pd.DataFrame, Dict[str, int]]:
    """Load, validate, normalize, and deduplicate the phishing URL dataset.

    Steps:
    1. Validate required columns ('URL', 'Label').
    2. Drop null or whitespace-only URLs and invalid labels.
    3. Normalize labels to binary integers (0 = Healthy, 1 = Phishing).
    4. Normalize URLs with normalize_url().
    5. Remove conflicting normalized URLs (appearing with both 0 and 1 labels).
    6. Drop duplicate normalized URLs so train/test splits cannot overlap.
    7. Compute stemmed token text and drop entries that yield no tokens.
    """
    import pandas as pd

    raw_df = pd.read_csv(csv_path)
    if "URL" not in raw_df.columns or "Label" not in raw_df.columns:
        raise ValueError("Dataset must contain 'URL' and 'Label' columns.")

    raw_count = int(len(raw_df))

    df = raw_df[["URL", "Label"]].dropna(subset=["URL", "Label"]).copy()
    null_dropped = raw_count - int(len(df))

    df["URL"] = df["URL"].astype(str).str.strip()
    df = df[df["URL"] != ""].copy()

    df["label_norm"] = df["Label"].astype(str).str.strip().str.lower()
    df["target"] = df["label_norm"].map(LABEL_MAP)
    invalid_label_count = int(df["target"].isna().sum())
    df = df.dropna(subset=["target"]).copy()
    df["target"] = df["target"].astype(int)

    df["normalized_url"] = df["URL"].map(normalize_url)
    df = df[df["normalized_url"] != ""].copy()

    # Identify conflicting normalized URLs (same URL labeled both Healthy and Phishing)
    label_nunique = df.groupby("normalized_url")["target"].nunique()
    conflicting_urls = set(label_nunique[label_nunique > 1].index)
    conflicting_rows_removed = int(df["normalized_url"].isin(conflicting_urls).sum())
    if conflicting_urls:
        df = df[~df["normalized_url"].isin(conflicting_urls)].copy()

    before_dedup = int(len(df))
    df = df.drop_duplicates(subset=["normalized_url"], keep="first").reset_index(drop=True)
    duplicates_removed = before_dedup - int(len(df))

    df["text"] = preprocess_urls(df["normalized_url"])
    before_empty_tokens = int(len(df))
    df = df[df["text"].str.len() > 0].reset_index(drop=True)
    empty_token_removed = before_empty_tokens - int(len(df))

    healthy_count = int((df["target"] == 0).sum())
    phishing_count = int((df["target"] == 1).sum())

    stats: Dict[str, int] = {
        "raw_rows": raw_count,
        "null_rows_dropped": null_dropped,
        "invalid_label_rows_dropped": invalid_label_count,
        "conflicting_url_rows_removed": conflicting_rows_removed,
        "duplicate_rows_removed": duplicates_removed,
        "empty_token_rows_removed": empty_token_removed,
        "cleaned_rows": int(len(df)),
        "healthy_count": healthy_count,
        "phishing_count": phishing_count,
    }
    return df[["URL", "normalized_url", "text", "target"]], stats
