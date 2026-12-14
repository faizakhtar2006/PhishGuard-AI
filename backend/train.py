"""End-to-end training pipeline for PhishGuard AI.

Pipeline guarantees:
- Cleans dataset (null removal, label normalization, URL normalization, duplicate removal).
- Performs stratified 80:20 train/test split BEFORE any vectorization (zero data leakage).
- Runs 5-fold Stratified Cross-Validation inside the training set using sklearn Pipelines
  (each fold fits its CountVectorizer strictly on its own fold training split).
- Compares Logistic Regression and Multinomial Naive Bayes on CV phishing recall, F1-score,
  and accuracy, selects the best model, and evaluates ONCE on the held-out 20% test set.
- Saves the winning model (models/model.pkl), both candidate models, the training-fitted
  CountVectorizer (models/vectorizer.pkl), evaluation metrics (models/metrics.json), and
  visualization PNGs for documentation and the web UI.
"""

from __future__ import annotations

import json
import pickle
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Tuple

import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from evaluate import (
    compute_classification_metrics,
    save_class_distribution_plot,
    save_confusion_matrix_plot,
    save_model_comparison_plot,
)
from preprocess import load_and_clean_dataset

RANDOM_STATE = 42
DEFAULT_THRESHOLD = 0.50


def run_cv_benchmark(
    x_train_text: np.ndarray,
    y_train: np.ndarray,
    estimator_name: str,
    estimator: Any,
    cv: StratifiedKFold,
) -> Dict[str, Any]:
    """Run 5-fold CV strictly inside the training set with leak-free vectorization."""
    pipeline = Pipeline(
        [
            ("vectorizer", CountVectorizer()),
            ("classifier", estimator),
        ]
    )
    scoring = {
        "accuracy": "accuracy",
        "precision_phishing": "precision",
        "recall_phishing": "recall",
        "f1_phishing": "f1",
    }
    cv_results = cross_validate(
        pipeline,
        x_train_text,
        y_train,
        cv=cv,
        scoring=scoring,
        n_jobs=1,
        return_train_score=False,
    )
    return {
        "model": estimator_name,
        "folds": int(cv.n_splits),
        "accuracy_mean": round(float(np.mean(cv_results["test_accuracy"])), 6),
        "accuracy_std": round(float(np.std(cv_results["test_accuracy"])), 6),
        "precision_phishing_mean": round(float(np.mean(cv_results["test_precision_phishing"])), 6),
        "precision_phishing_std": round(float(np.std(cv_results["test_precision_phishing"])), 6),
        "recall_phishing_mean": round(float(np.mean(cv_results["test_recall_phishing"])), 6),
        "recall_phishing_std": round(float(np.std(cv_results["test_recall_phishing"])), 6),
        "f1_phishing_mean": round(float(np.mean(cv_results["test_f1_phishing"])), 6),
        "f1_phishing_std": round(float(np.std(cv_results["test_f1_phishing"])), 6),
        "fit_time_mean_sec": round(float(np.mean(cv_results["fit_time"])), 3),
    }


def select_best_model(
    lr_cv: Dict[str, Any],
    mnb_cv: Dict[str, Any],
) -> Tuple[str, str]:
    """Select winning model based on CV phishing F1, phishing recall, and accuracy."""
    lr_score = (lr_cv["f1_phishing_mean"], lr_cv["recall_phishing_mean"], lr_cv["accuracy_mean"])
    mnb_score = (mnb_cv["f1_phishing_mean"], mnb_cv["recall_phishing_mean"], mnb_cv["accuracy_mean"])

    if lr_score >= mnb_score:
        rationale = (
            f"Logistic Regression achieved higher 5-fold CV phishing F1-score "
            f"({lr_cv['f1_phishing_mean']:.4f} vs {mnb_cv['f1_phishing_mean']:.4f}), "
            f"phishing recall ({lr_cv['recall_phishing_mean']:.4f} vs {mnb_cv['recall_phishing_mean']:.4f}), "
            f"and accuracy ({lr_cv['accuracy_mean']:.4f} vs {mnb_cv['accuracy_mean']:.4f})."
        )
        return "Logistic Regression", rationale

    rationale = (
        f"Multinomial Naive Bayes achieved higher 5-fold CV phishing F1-score "
        f"({mnb_cv['f1_phishing_mean']:.4f} vs {lr_cv['f1_phishing_mean']:.4f}), "
        f"phishing recall ({mnb_cv['recall_phishing_mean']:.4f} vs {lr_cv['recall_phishing_mean']:.4f}), "
        f"and accuracy ({mnb_cv['accuracy_mean']:.4f} vs {lr_cv['accuracy_mean']:.4f})."
    )
    return "Multinomial Naive Bayes", rationale


def main() -> None:
    start_time = time.perf_counter()
    backend_dir = Path(__file__).resolve().parent
    project_root = backend_dir.parent
    dataset_path = backend_dir / "dataset" / "phishing_site_urls.csv"
    models_dir = backend_dir / "models"
    docs_dir = project_root / "docs"
    charts_dir = project_root / "website" / "public" / "charts"
    models_dir.mkdir(parents=True, exist_ok=True)

    print(f"[1/6] Loading and cleaning dataset from {dataset_path} ...")
    df, dataset_stats = load_and_clean_dataset(str(dataset_path))
    print(f"      Cleaned dataset: {dataset_stats}")

    print("[2/6] Performing stratified 80:20 train/test split ...")
    x_text = df["text"].to_numpy()
    y = df["target"].to_numpy()
    x_train_text, x_test_text, y_train, y_test = train_test_split(
        x_text,
        y,
        test_size=0.20,
        stratify=y,
        random_state=RANDOM_STATE,
    )
    print(f"      Train size: {len(x_train_text):,} | Test size: {len(x_test_text):,}")

    print("[3/6] Running 5-fold stratified CV on training split (leak-free) ...")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    lr_cv = run_cv_benchmark(
        x_train_text,
        y_train,
        "Logistic Regression",
        LogisticRegression(max_iter=1000, random_state=RANDOM_STATE),
        cv,
    )
    print(f"      Logistic Regression CV: {lr_cv}")

    mnb_cv = run_cv_benchmark(
        x_train_text,
        y_train,
        "Multinomial Naive Bayes",
        MultinomialNB(),
        cv,
    )
    print(f"      Multinomial Naive Bayes CV: {mnb_cv}")

    selected_model_name, selection_rationale = select_best_model(lr_cv, mnb_cv)
    print(f"      Selected model: {selected_model_name}")

    print("[4/6] Fitting CountVectorizer on training split ONLY and training final models ...")
    vectorizer = CountVectorizer()
    x_train_vec = vectorizer.fit_transform(x_train_text)
    x_test_vec = vectorizer.transform(x_test_text)

    lr_model = LogisticRegression(max_iter=1000, random_state=RANDOM_STATE)
    lr_model.fit(x_train_vec, y_train)

    mnb_model = MultinomialNB()
    mnb_model.fit(x_train_vec, y_train)

    print("[5/6] Evaluating models on reserved 20% test set ...")
    lr_test_metrics = compute_classification_metrics(lr_model, x_test_vec, y_test)
    mnb_test_metrics = compute_classification_metrics(mnb_model, x_test_vec, y_test)
    print(f"      LR Test  -> acc={lr_test_metrics['accuracy']:.4f}, f1={lr_test_metrics['f1_phishing']:.4f}, recall={lr_test_metrics['recall_phishing']:.4f}")
    print(f"      MNB Test -> acc={mnb_test_metrics['accuracy']:.4f}, f1={mnb_test_metrics['f1_phishing']:.4f}, recall={mnb_test_metrics['recall_phishing']:.4f}")

    winning_model = lr_model if selected_model_name == "Logistic Regression" else mnb_model

    print("[6/6] Saving artifacts, metrics.json, and visualization charts ...")
    with (models_dir / "vectorizer.pkl").open("wb") as fh:
        pickle.dump(vectorizer, fh)
    with (models_dir / "model.pkl").open("wb") as fh:
        pickle.dump(winning_model, fh)
    with (models_dir / "model_lr.pkl").open("wb") as fh:
        pickle.dump(lr_model, fh)
    with (models_dir / "model_mnb.pkl").open("wb") as fh:
        pickle.dump(mnb_model, fh)

    save_class_distribution_plot(
        dataset_stats["healthy_count"],
        dataset_stats["phishing_count"],
        [docs_dir / "class_distribution.png", charts_dir / "class_distribution.png"],
    )
    save_model_comparison_plot(
        lr_test_metrics,
        mnb_test_metrics,
        [docs_dir / "model_comparison.png", charts_dir / "model_comparison.png"],
    )
    save_confusion_matrix_plot(
        lr_test_metrics["confusion_matrix"]["matrix"],
        "Logistic Regression",
        [docs_dir / "confusion_matrix_lr.png", charts_dir / "confusion_matrix_lr.png"],
    )
    save_confusion_matrix_plot(
        mnb_test_metrics["confusion_matrix"]["matrix"],
        "Multinomial Naive Bayes",
        [docs_dir / "confusion_matrix_mnb.png", charts_dir / "confusion_matrix_mnb.png"],
    )

    elapsed_sec = round(time.perf_counter() - start_time, 2)
    metrics_payload: Dict[str, Any] = {
        "project": "PhishGuard AI",
        "trained_at_utc": datetime.now(timezone.utc).isoformat(),
        "training_duration_sec": elapsed_sec,
        "random_state": RANDOM_STATE,
        "default_threshold": DEFAULT_THRESHOLD,
        "preprocessing": {
            "url_normalization": "strip whitespace, lowercase, remove #fragment, strip scheme (http/https), strip leading www., strip trailing /",
            "tokenizer": "RegexpTokenizer(r'[A-Za-z]+')",
            "stemmer": "SnowballStemmer('english')",
            "vectorizer": "CountVectorizer()",
            "vocabulary_size": int(len(vectorizer.vocabulary_)),
        },
        "dataset": {
            **dataset_stats,
            "train_rows": int(len(x_train_text)),
            "test_rows": int(len(x_test_text)),
            "split_ratio": "80:20 stratified",
        },
        "cross_validation": {
            "strategy": "5-fold StratifiedKFold within training split (leak-free Pipeline)",
            "logistic_regression": lr_cv,
            "multinomial_naive_bayes": mnb_cv,
        },
        "selected_model": {
            "name": selected_model_name,
            "selection_rationale": selection_rationale,
            "artifact": "models/model.pkl",
        },
        "test_evaluation": {
            "logistic_regression": lr_test_metrics,
            "multinomial_naive_bayes": mnb_test_metrics,
        },
    }

    with (models_dir / "metrics.json").open("w", encoding="utf-8") as fh:
        json.dump(metrics_payload, fh, indent=2)

    print(f"Done in {elapsed_sec}s. Saved models and metrics to {models_dir}")


if __name__ == "__main__":
    main()
