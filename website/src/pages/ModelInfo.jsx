import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { fetchModelInfo } from "../services/api";

export default function ModelInfo() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchModelInfo()
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load /model-info from backend.");
      });
    return () => {
      active = false;
    };
  }, []);

  const lrTest = info?.test_evaluation?.logistic_regression;
  const mnbTest = info?.test_evaluation?.multinomial_naive_bayes;

  const comparisonData =
    lrTest && mnbTest
      ? [
          {
            metric: "Accuracy",
            "Logistic Regression": Number((lrTest.accuracy * 100).toFixed(2)),
            "Multinomial Naive Bayes": Number((mnbTest.accuracy * 100).toFixed(2))
          },
          {
            metric: "Phishing Precision",
            "Logistic Regression": Number((lrTest.precision_phishing * 100).toFixed(2)),
            "Multinomial Naive Bayes": Number((mnbTest.precision_phishing * 100).toFixed(2))
          },
          {
            metric: "Phishing Recall",
            "Logistic Regression": Number((lrTest.recall_phishing * 100).toFixed(2)),
            "Multinomial Naive Bayes": Number((mnbTest.recall_phishing * 100).toFixed(2))
          },
          {
            metric: "Phishing F1",
            "Logistic Regression": Number((lrTest.f1_phishing * 100).toFixed(2)),
            "Multinomial Naive Bayes": Number((mnbTest.f1_phishing * 100).toFixed(2))
          },
          {
            metric: "ROC-AUC",
            "Logistic Regression": Number((lrTest.roc_auc * 100).toFixed(2)),
            "Multinomial Naive Bayes": Number((mnbTest.roc_auc * 100).toFixed(2))
          }
        ]
      : [];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold">Machine Learning &amp; NLP Architecture</h1>
        <p className="mt-2 text-sm pg-muted">
          Transparent pipeline documentation and live evaluation metrics served directly from{" "}
          <code>/model-info</code>.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      <section className="grid gap-6 md:grid-cols-2">
        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">1. Dataset &amp; Leak-Free Split</h2>
          {info ? (
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="pg-subcard rounded-xl p-3">
                <dt className="text-xs pg-muted">Raw Dataset Rows</dt>
                <dd className="mt-1 font-bold">{info.dataset.raw_rows.toLocaleString()}</dd>
              </div>
              <div className="pg-subcard rounded-xl p-3">
                <dt className="text-xs pg-muted">Cleaned Unique URLs</dt>
                <dd className="mt-1 font-bold text-cyan-400">{info.dataset.cleaned_rows.toLocaleString()}</dd>
              </div>
              <div className="pg-subcard rounded-xl p-3">
                <dt className="text-xs pg-muted">Healthy / Phishing</dt>
                <dd className="mt-1 font-bold">
                  {info.dataset.healthy_count.toLocaleString()} / {info.dataset.phishing_count.toLocaleString()}
                </dd>
              </div>
              <div className="pg-subcard rounded-xl p-3">
                <dt className="text-xs pg-muted">80:20 Stratified Split</dt>
                <dd className="mt-1 font-bold">
                  {info.dataset.train_rows.toLocaleString()} / {info.dataset.test_rows.toLocaleString()}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm pg-muted">Loading dataset metrics...</p>
          )}
          <p className="mt-4 text-xs pg-muted">
            Duplicates and conflicting normalized URLs are removed before splitting so identical
            URLs never leak between training and test splits.
          </p>
        </div>

        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">2. NLP Preprocessing &amp; Vectorization</h2>
          <ul className="mt-4 space-y-2.5 text-sm pg-muted">
            <li>
              <strong className="text-cyan-400">URL Normalization:</strong> Strip whitespace,
              lowercase, strip fragments, protocol schemes, leading <code>www.</code>, and trailing
              slashes identically in training and inference.
            </li>
            <li>
              <strong className="text-cyan-400">RegexpTokenizer(r&apos;[A-Za-z]+&apos;):</strong>{" "}
              Splits URLs into alphabetic tokens while discarding delimiters and punctuation.
            </li>
            <li>
              <strong className="text-cyan-400">SnowballStemmer(&apos;english&apos;):</strong>{" "}
              Reduces words like <em>verification</em> and <em>verifying</em> to common stems.
            </li>
            <li>
              <strong className="text-cyan-400">CountVectorizer:</strong> Fitted strictly on the
              training split ({info?.preprocessing?.vocabulary_size?.toLocaleString() || "..."} learned
              vocabulary tokens) to prevent data leakage.
            </li>
          </ul>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">3. Logistic Regression &amp; Sigmoid Function</h2>
          <p className="mt-3 text-sm pg-muted">
            Logistic Regression computes a weighted linear combination of URL token counts{" "}
            <code>z = w · x + b</code> and maps it into a phishing probability between 0 and 1 via
            the sigmoid function:
          </p>
          <div className="mt-4 rounded-xl border border-cyan-500/20 bg-slate-950/60 p-4 font-mono text-sm text-cyan-300">
            P(Phishing | x) = σ(z) = 1 / (1 + e^(-z))
          </div>
          <p className="mt-3 text-xs pg-muted">
            Tokens frequently seen in phishing URLs (such as deceptive brand/login combinations)
            carry positive weights that push σ(z) toward 1.
          </p>
        </div>

        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">4. Multinomial Naive Bayes</h2>
          <p className="mt-3 text-sm pg-muted">
            Multinomial Naive Bayes applies Bayes&apos; theorem assuming conditional independence of
            stemmed URL token counts given the class label (Healthy vs Phishing), using Laplace
            smoothing for unseen tokens:
          </p>
          <div className="mt-4 rounded-xl border border-blue-500/20 bg-slate-950/60 p-4 font-mono text-sm text-blue-300">
            P(c | x) ∝ P(c) · Π P(token_i | c)^(count_i)
          </div>
          <p className="mt-3 text-xs pg-muted">
            {info?.selected_model?.selection_rationale ||
              "Both models are benchmarked with 5-fold stratified cross-validation inside the training set."}
          </p>
        </div>
      </section>

      {comparisonData.length > 0 && (
        <section className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">5. Held-Out Test Set Model Comparison</h2>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="metric" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[80, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Logistic Regression" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Multinomial Naive Bayes" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {lrTest && mnbTest && (
        <section className="grid gap-6 md:grid-cols-2">
          <div className="pg-glass rounded-2xl p-6">
            <h3 className="text-base font-bold">Logistic Regression Confusion Matrix</h3>
            <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <span className="text-xs pg-muted">True Negative (Healthy)</span>
                <p className="mt-1 text-2xl font-bold text-emerald-400">
                  {lrTest.confusion_matrix.tn.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <span className="text-xs pg-muted">False Positive</span>
                <p className="mt-1 text-2xl font-bold text-amber-400">
                  {lrTest.confusion_matrix.fp.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                <span className="text-xs pg-muted">False Negative</span>
                <p className="mt-1 text-2xl font-bold text-rose-400">
                  {lrTest.confusion_matrix.fn.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4">
                <span className="text-xs pg-muted">True Positive (Phishing)</span>
                <p className="mt-1 text-2xl font-bold text-cyan-400">
                  {lrTest.confusion_matrix.tp.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="pg-glass rounded-2xl p-6">
            <h3 className="text-base font-bold">Generated Evaluation Charts</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <img
                src="/charts/model_comparison.png"
                alt="Model comparison chart"
                className="rounded-xl border border-slate-800 object-cover"
              />
              <img
                src="/charts/confusion_matrix_lr.png"
                alt="Logistic Regression confusion matrix"
                className="rounded-xl border border-slate-800 object-cover"
              />
            </div>
          </div>
        </section>
      )}

      <section className="pg-glass rounded-2xl p-6">
        <h2 className="text-lg font-bold">6. Shared System Architecture</h2>
        <div className="mt-4 grid gap-3 text-center text-sm sm:grid-cols-4">
          <div className="pg-subcard rounded-xl p-4">
            <p className="font-bold text-cyan-400">React Website</p>
            <p className="mt-1 text-xs pg-muted">Scanner, Dashboard, History</p>
          </div>
          <div className="pg-subcard rounded-xl p-4">
            <p className="font-bold text-cyan-400">Chrome Extension MV3</p>
            <p className="mt-1 text-xs pg-muted">Popup, Badges, Auto-Scan</p>
          </div>
          <div className="pg-subcard rounded-xl p-4">
            <p className="font-bold text-blue-400">Flask REST API</p>
            <p className="mt-1 text-xs pg-muted">/health, /predict, /model-info</p>
          </div>
          <div className="pg-subcard rounded-xl p-4">
            <p className="font-bold text-emerald-400">ML + NLP Pipeline</p>
            <p className="mt-1 text-xs pg-muted">preprocess.py + model.pkl</p>
          </div>
        </div>
      </section>
    </div>
  );
}
