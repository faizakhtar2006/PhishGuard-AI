"""Model evaluation and visualization helpers for PhishGuard AI."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)


def compute_classification_metrics(
    model: Any,
    x_test_vec: Any,
    y_test: np.ndarray,
) -> Dict[str, Any]:
    """Compute held-out test set metrics and confusion matrix for a fitted classifier."""
    y_pred = model.predict(x_test_vec)
    y_proba = model.predict_proba(x_test_vec)[:, 1]

    cm = confusion_matrix(y_test, y_pred, labels=[0, 1])
    tn, fp, fn, tp = (int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1]))

    report = classification_report(
        y_test,
        y_pred,
        labels=[0, 1],
        target_names=["Healthy", "Phishing"],
        output_dict=True,
        zero_division=0,
    )

    return {
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 6),
        "precision_phishing": round(float(precision_score(y_test, y_pred, pos_label=1, zero_division=0)), 6),
        "recall_phishing": round(float(recall_score(y_test, y_pred, pos_label=1, zero_division=0)), 6),
        "f1_phishing": round(float(f1_score(y_test, y_pred, pos_label=1, zero_division=0)), 6),
        "precision_macro": round(float(precision_score(y_test, y_pred, average="macro", zero_division=0)), 6),
        "recall_macro": round(float(recall_score(y_test, y_pred, average="macro", zero_division=0)), 6),
        "f1_macro": round(float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 6),
        "roc_auc": round(float(roc_auc_score(y_test, y_proba)), 6),
        "confusion_matrix": {
            "matrix": [[tn, fp], [fn, tp]],
            "tn": tn,
            "fp": fp,
            "fn": fn,
            "tp": tp,
            "labels": ["Healthy", "Phishing"],
        },
        "classification_report": report,
    }


def _apply_dark_style() -> None:
    plt.rcParams.update(
        {
            "figure.facecolor": "#070b14",
            "axes.facecolor": "#0f172a",
            "axes.edgecolor": "#1e293b",
            "axes.labelcolor": "#e2e8f0",
            "text.color": "#f8fafc",
            "xtick.color": "#cbd5e1",
            "ytick.color": "#cbd5e1",
            "grid.color": "#1e293b",
            "font.size": 10,
        }
    )


def save_confusion_matrix_plot(
    cm_matrix: List[List[int]],
    model_title: str,
    output_paths: List[Path],
) -> None:
    """Save a styled confusion matrix heatmap PNG."""
    _apply_dark_style()
    fig, ax = plt.subplots(figsize=(6.2, 5.0), dpi=150)
    arr = np.array(cm_matrix)
    sns.heatmap(
        arr,
        annot=True,
        fmt=",d",
        cmap="Blues",
        cbar=True,
        xticklabels=["Predicted: Healthy", "Predicted: Phishing"],
        yticklabels=["Actual: Healthy", "Actual: Phishing"],
        linewidths=1.2,
        linecolor="#070b14",
        ax=ax,
    )
    ax.set_title(f"{model_title} — Confusion Matrix (Test Set)", pad=12, fontsize=12, fontweight="bold")
    plt.tight_layout()
    for path in output_paths:
        path.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(path, dpi=150, facecolor=fig.get_facecolor())
    plt.close(fig)


def save_model_comparison_plot(
    lr_metrics: Dict[str, Any],
    mnb_metrics: Dict[str, Any],
    output_paths: List[Path],
) -> None:
    """Save a grouped bar chart comparing Logistic Regression vs Multinomial Naive Bayes."""
    _apply_dark_style()
    metric_keys = ["accuracy", "precision_phishing", "recall_phishing", "f1_phishing", "roc_auc"]
    metric_labels = ["Accuracy", "Precision\n(Phishing)", "Recall\n(Phishing)", "F1-Score\n(Phishing)", "ROC-AUC"]

    lr_vals = [lr_metrics[k] * 100 for k in metric_keys]
    mnb_vals = [mnb_metrics[k] * 100 for k in metric_keys]

    x = np.arange(len(metric_labels))
    width = 0.35

    fig, ax = plt.subplots(figsize=(8.4, 5.0), dpi=150)
    bars1 = ax.bar(x - width / 2, lr_vals, width, label="Logistic Regression", color="#06b6d4")
    bars2 = ax.bar(x + width / 2, mnb_vals, width, label="Multinomial Naive Bayes", color="#3b82f6")

    ax.set_ylabel("Score (%)")
    ax.set_title("Model Performance Comparison (Held-Out 20% Test Set)", pad=14, fontsize=12, fontweight="bold")
    ax.set_xticks(x)
    ax.set_xticklabels(metric_labels)
    ax.set_ylim(80, 101)
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.legend(frameon=True, facecolor="#0f172a", edgecolor="#1e293b")

    for bars in (bars1, bars2):
        for bar in bars:
            h = bar.get_height()
            ax.annotate(
                f"{h:.2f}%",
                xy=(bar.get_x() + bar.get_width() / 2, h),
                xytext=(0, 4),
                textcoords="offset points",
                ha="center",
                va="bottom",
                fontsize=8.5,
                color="#f8fafc",
            )

    plt.tight_layout()
    for path in output_paths:
        path.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(path, dpi=150, facecolor=fig.get_facecolor())
    plt.close(fig)


def save_class_distribution_plot(
    healthy_count: int,
    phishing_count: int,
    output_paths: List[Path],
) -> None:
    """Save a dataset class distribution bar chart."""
    _apply_dark_style()
    fig, ax = plt.subplots(figsize=(6.2, 4.4), dpi=150)
    labels = ["Healthy (0)", "Phishing (1)"]
    counts = [healthy_count, phishing_count]
    colors = ["#10b981", "#ef4444"]
    bars = ax.bar(labels, counts, color=colors, width=0.5)
    ax.set_ylabel("Unique Normalized URLs")
    ax.set_title("Cleaned Dataset Class Distribution", pad=12, fontsize=12, fontweight="bold")
    ax.grid(axis="y", linestyle="--", alpha=0.4)

    total = healthy_count + phishing_count
    for bar, count in zip(bars, counts):
        pct = (count / total * 100.0) if total else 0.0
        ax.annotate(
            f"{count:,}\n({pct:.1f}%)",
            xy=(bar.get_x() + bar.get_width() / 2, count),
            xytext=(0, 5),
            textcoords="offset points",
            ha="center",
            va="bottom",
            fontsize=9.5,
            color="#f8fafc",
        )
    ax.set_ylim(0, max(counts) * 1.18 if counts else 1)
    plt.tight_layout()
    for path in output_paths:
        path.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(path, dpi=150, facecolor=fig.get_facecolor())
    plt.close(fig)


def load_metrics_json(metrics_path: Path) -> Dict[str, Any]:
    """Load saved evaluation metrics JSON."""
    with metrics_path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


if __name__ == "__main__":
    base_dir = Path(__file__).resolve().parent
    metrics_file = base_dir / "models" / "metrics.json"
    if not metrics_file.exists():
        raise SystemExit(f"Metrics file not found at {metrics_file}. Run train.py first.")
    metrics = load_metrics_json(metrics_file)
    print(json.dumps(metrics, indent=2))
