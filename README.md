# PhishGuard AI — Phishing Detection Website and Chrome Extension

**PhishGuard AI** is a full-stack cybersecurity platform that detects phishing URLs in real time using Natural Language Processing (NLP) and Machine Learning (ML). Both a modern multi-page React web application and a Manifest V3 Google Chrome extension share a single hardened Flask REST API and trained Scikit-learn model.

---

## 1. Project Introduction

Phishing remains one of the most prevalent initial-access vectors on the web, relying on deceptive domain lookalikes, excessive subdomains, and credential-themed URL paths. PhishGuard AI inspects URL strings lexically — **without ever visiting, fetching, or downloading content from the target website** — to estimate phishing probability and classify links as **Healthy** or **Phishing** with **Low**, **Medium**, or **High** risk indicators.

### Reference Materials
- Reference GitHub Repository: [codejay411/Phishing-Website-Detection-System](https://github.com/codejay411/Phishing-Website-Detection-System) (inspected for dataset and baseline NLP pipeline concept; PhishGuard AI fixes train/test vectorization data leakage, adds URL normalization consistency between training and inference, adds duplicate/conflicting-label removal, and performs leak-free 5-fold cross-validation).
- Note on reference videos (`https://youtu.be/jghcSqQXYT8` and `https://youtu.be/dJqeWceJdl8`): External YouTube video streams were inaccessible in the build environment, so development proceeded from the official reference GitHub repository and dataset.

---

## 2. Problem Statement

Signature blocklists alone cannot keep pace with freshly registered phishing domains and short-lived credential-harvesting URLs. Users need fast, privacy-preserving screening directly in both a browser extension and a public scanner interface before clicking suspicious links or entering credentials.

---

## 3. Objectives

1. Build a leak-free ML + NLP training pipeline with identical URL normalization and stemming across training and inference.
2. Benchmark **Logistic Regression** vs **Multinomial Naive Bayes** using 5-fold Stratified Cross-Validation inside the training split and evaluate once on a reserved 20% test split.
3. Expose a single hardened Flask REST API (`GET /health`, `POST /predict`, `GET /model-info`) serving both clients with identical contracts and thresholds.
4. Deliver a responsive 8-page React + Tailwind CSS cybersecurity web application with real device-local analytics and scan history.
5. Deliver a Manifest V3 Chrome Extension featuring tab-isolated risk badges, consent-first automatic scanning, desktop notifications, and an optional warning interstitial.

---

## 4. Key Features

- **Unified ML Inference**: Single trained model (`backend/models/model.pkl`) and training-fitted `CountVectorizer` (`backend/models/vectorizer.pkl`).
- **Privacy & Zero Target Fetching**: Analyzes URL strings lexically only; redacts sensitive query parameter values (`token`, `password`, `session`, `code`, `key`, etc.) client-side and server-side; does not log submitted URLs.
- **Multi-Page Web Platform**: Home hero scanner, Deep URL Scanner, real-data Analytics Dashboard, searchable/exportable Scan History, ML Engine transparency page, Extension hub, About page, and Settings.
- **Chrome Extension (MV3)**: Current-tab scanner, circular SVG probability gauge, dynamic Green/Yellow/Red/Grey badge, manual scanner, local history, consent-gated auto-scan, and warning interstitial.

---

## 5. System Architecture Diagram

```mermaid
flowchart LR
    Web["React + Vite Website<br/>(Scanner, Dashboard, History, ML Engine)"] -->|HTTPS JSON| API["Flask REST API<br/>(/health, /predict, /model-info)"]
    Ext["Chrome Extension (MV3)<br/>(Popup, Service Worker, Badges, Interstitial)"] -->|HTTPS JSON| API
    API -->|Identical Normalization & Stemming| Pre["preprocess.py<br/>(RegexpTokenizer + SnowballStemmer)"]
    Pre --> Vec["vectorizer.pkl<br/>(Training-Fitted CountVectorizer)"]
    Vec --> Model["model.pkl<br/>(Logistic Regression Classifier)"]
    API --> Metrics["metrics.json<br/>(CV & Test Evaluation Metrics)"]
```

---

## 6. Data Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Client as Website / Extension
    participant API as Flask /predict
    participant NLP as preprocess.py + CountVectorizer
    participant ML as Logistic Regression

    User->>Client: Enter URL or open tab (with consent)
    Client->>Client: Redact sensitive query param values
    Client->>API: POST /predict { url, threshold }
    API->>API: Validate URL format & rate limit
    API->>NLP: normalize_url -> RegexpTokenizer -> SnowballStemmer
    NLP->>ML: Sparse Count Vector (299,162 features)
    ML-->>API: predict_proba -> [P(Healthy), P(Phishing)]
    API-->>Client: JSON { classification, probabilities, risk_level, analysis }
    Client->>Client: Update Gauge / Badge / Local History
```

---

## 7. Technology Stack

| Layer | Technologies |
|---|---|
| **Machine Learning & NLP** | Python, Pandas, NumPy, NLTK (`RegexpTokenizer`, `SnowballStemmer`), Scikit-learn (`CountVectorizer`, `LogisticRegression`, `MultinomialNB`, `StratifiedKFold`, `Pipeline`), Pickle, Matplotlib, Seaborn |
| **Backend REST API** | Flask 3.1, Flask-CORS, Flask-Limiter, Gunicorn, Waitress, Pytest |
| **Website Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router 7, Lucide Icons, Recharts 3 |
| **Chrome Extension** | Manifest V3, HTML5, CSS3, Vanilla JavaScript, Chrome Tabs / Storage / Notifications APIs |
| **Deployment Targets** | Render (Flask + Gunicorn), Vercel (React Vite SPA), Chrome Web Store (MV3 ZIP), GitHub |

---

## 8. Dataset Information

Source dataset: `backend/dataset/phishing_site_urls.csv` (from the reference project).

| Cleaning & Split Metric | Count |
|---|---:|
| Raw CSV Rows | 549,346 |
| Null / Invalid Label Rows Dropped | 0 |
| Conflicting Normalized URL Rows Removed | 6 |
| Duplicate Normalized URL Rows Removed | 47,947 |
| Empty-Token Rows Removed | 918 |
| **Final Cleaned Unique URLs** | **500,475** |
| Healthy (`0`) Samples | 392,836 (78.49%) |
| Phishing (`1`) Samples | 107,639 (21.51%) |
| Training Split (80% Stratified) | 400,380 |
| Testing Split (20% Stratified) | 100,095 |
| Learned Vocabulary Size (`X_train` only) | 299,162 tokens |

![Cleaned Dataset Class Distribution](docs/class_distribution.png)

---

## 9. Algorithm Explanations & Worked Examples

### Preprocessing Pipeline (`backend/preprocess.py`)
1. **URL Normalization**: Trim whitespace, lowercase, remove `#fragment`, strip scheme (`http://`, `https://`), strip leading `www.`, and strip trailing `/`.
2. **Tokenization**: `RegexpTokenizer(r'[A-Za-z]+')` extracts alphabetic segments.
3. **Stemming**: `SnowballStemmer('english')` normalizes inflected words (e.g., `verification` → `verif`).
4. **Vectorization**: `CountVectorizer()` converts the space-joined stemmed tokens into a sparse term-frequency vector using the vocabulary learned strictly on the 80% training split.

### Logistic Regression & Sigmoid Example
Logistic Regression computes a linear score $z = \mathbf{w} \cdot \mathbf{x} + b$ from token counts $\mathbf{x}$, then applies the sigmoid function:

$$\sigma(z) = \frac{1}{1 + e^{-z}}$$

**Worked Example:** Suppose a URL contains suspicious stemmed tokens `login`, `paypal`, `verif`, and `updat` whose learned weights sum with the intercept to $z = +3.2$. Then:

$$P(\text{Phishing} \mid \mathbf{x}) = \frac{1}{1 + e^{-3.2}} \approx \frac{1}{1 + 0.04076} \approx 0.9608 \text{ (96.08\% Phishing, High Risk)}$$

Conversely, for a benign URL with $z = -2.6$:

$$P(\text{Phishing} \mid \mathbf{x}) = \frac{1}{1 + e^{2.6}} \approx 0.0691 \text{ (6.91\% Phishing, Healthy / Low Risk)}$$

### Multinomial Naive Bayes Example
Multinomial Naive Bayes applies Bayes' theorem under conditional token independence with Laplace smoothing:

$$P(c \mid \mathbf{x}) \propto P(c) \prod_{i} P(t_i \mid c)^{x_i}$$

**Worked Example:** Given class priors $P(\text{Phishing}) = 0.215$ and $P(\text{Healthy}) = 0.785$, if token `verif` has likelihood $0.008$ in Phishing URLs vs $0.0002$ in Healthy URLs (40× higher ratio), observing `verif` alongside `paypal` and `login` multiplies the phishing log-likelihood enough to overcome the lower prior and classify the URL as **Phishing**.

---

## 10. Actual Model Comparison

All models were compared via 5-fold Stratified Cross-Validation inside the 400,380-row training set (with `CountVectorizer` fit strictly inside each fold), then evaluated once on the held-out 100,095-row test set.

### 5-Fold Stratified Cross-Validation (Training Split)
| Model | CV Accuracy | CV Precision (Phishing) | CV Recall (Phishing) | CV F1-Score (Phishing) |
|---|---:|---:|---:|---:|
| **Logistic Regression (Selected)** | **96.32%** ± 0.06% | **96.32%** ± 0.17% | **86.18%** ± 0.20% | **90.97%** ± 0.14% |
| Multinomial Naive Bayes | 96.13% ± 0.03% | 95.52% ± 0.10% | 86.06% ± 0.15% | 90.54% ± 0.08% |

### Held-Out 20% Test Set Evaluation (`100,095` URLs)
| Model | Accuracy | Precision (Phishing) | Recall (Phishing) | F1-Score (Phishing) | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| **Logistic Regression (Selected)** | **96.36%** | **96.10%** | **86.59%** | **91.10%** | **0.9901** |
| Multinomial Naive Bayes | 96.22% | 95.45% | 86.54% | 90.78% | 0.9884 |

- **Logistic Regression Confusion Matrix (Test Set)**: TN = `77,811`, FP = `756`, FN = `2,887`, TP = `18,641`
- **Multinomial Naive Bayes Confusion Matrix (Test Set)**: TN = `77,679`, FP = `888`, FN = `2,897`, TP = `18,631`

![Model Comparison](docs/model_comparison.png)
![Logistic Regression Confusion Matrix](docs/confusion_matrix_lr.png)
![Multinomial Naive Bayes Confusion Matrix](docs/confusion_matrix_mnb.png)

---

## 11. Local Installation & Running Instructions

### Quick Launch (Windows)
Double-click `start.bat` in the `PhishGuard-AI` root folder (or run `.\start.bat` in terminal). It uses relative paths to start the backend API (`http://127.0.0.1:5000`), start the React Vite frontend (`http://127.0.0.1:5173`), and open the website in Google Chrome.

### 1. Backend & ML Training
```bash
cd PhishGuard-AI/backend
pip install -r requirements.txt
python train.py          # Trains models, writes models/*.pkl, metrics.json, and charts
pytest -v tests/test_api.py
python app.py            # Starts Flask API on http://127.0.0.1:5000
```
*(On Windows production-like local serving, Waitress can also be used: `python -c "from waitress import serve; from app import app; serve(app, host='127.0.0.1', port=5000)"`)*

### 2. React Website
```bash
cd PhishGuard-AI/website
npm install
npm run dev              # Starts Vite dev server on http://127.0.0.1:5173
```

### 3. Chrome Extension (Developer Mode)
1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `PhishGuard-AI/extension/`.
4. Click the PhishGuard AI toolbar icon or open Extension **Settings** to confirm the backend URL (`http://127.0.0.1:5000`).

---

## 12. API Documentation

Base URL (local): `http://127.0.0.1:5000`

### `GET /health`
Returns server and model readiness (`200 OK` when loaded, `503` if model artifacts are missing).
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_name": "Logistic Regression",
  "default_threshold": 0.5,
  "timestamp": "2026-12-14T11:55:00+00:00",
  "version": "1.0.0"
}
```

### `POST /predict`
Classifies a URL text string (`Content-Type: application/json`, rate-limited at `60 per minute` by default).
Request:
```json
{
  "url": "http://secure-login-paypal-verify-account.example-security-check.com/webscr/update",
  "threshold": 0.5
}
```
Response (`200 OK`):
```json
{
  "classification": "Phishing",
  "phishing_probability": 1.0,
  "healthy_probability": 0.0,
  "risk_level": "High",
  "threshold": 0.5,
  "model_name": "Logistic Regression",
  "timestamp": "2026-12-14T11:55:00+00:00",
  "analysis": {
    "domain": "secure-login-paypal-verify-account.example-security-check.com",
    "has_https": false,
    "has_ip_address": false,
    "url_length": 82,
    "subdomain_depth": 1,
    "token_count": 11,
    "stemmed_tokens_preview": ["secur", "login", "paypal", "verif", "account"]
  },
  "recommendations": ["..."],
  "disclaimer": "Predictions are automated statistical estimates from URL text patterns; a Healthy result does not guarantee website safety."
}
```

### `GET /model-info`
Returns dataset counts, preprocessing metadata, 5-fold cross-validation scores, selected model rationale, and held-out test set evaluation metrics (`backend/models/metrics.json`).

---

## 13. Website & Extension Usage Guides

- **Website**: Use `/` for quick hero scans, `/scanner` for clipboard paste + full lexical token analysis, `/dashboard` for real device-local charts, `/history` for searching/filtering/exporting CSV, `/ml-engine` for pipeline & confusion matrices, `/extension` for ZIP download & install steps, `/about`, and `/settings` for theme, threshold, privacy redaction, and API endpoint settings.
- **Chrome Extension**: Click **Scan Website** in the popup for one-click scanning of the active tab, or enable **Automatic Scanning** after reviewing and accepting the explicit privacy consent prompt. Badge colors indicate **Green (`OK`)** for Low risk, **Yellow (`!`)** for Medium/uncertain risk, **Red (`RISK`)** for High risk, and **Grey (`--`)** for unscanned pages or unavailable backend.

---

## 14. Deployment Instructions

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [PRIVACY.md](PRIVACY.md) for Render (`render.yaml`), Vercel (`website/vercel.json`), and Chrome Web Store submission steps.

---

## 15. Screenshots

| Home Hero Scanner | Deep URL Scanner (Synthetic Phishing) |
|---|---|
| ![Website Home](screenshots/website-home.png) | ![Website Scanner](screenshots/website-scanner-phishing.png) |

| Analytics Dashboard | ML Engine Metrics |
|---|---|
| ![Website Dashboard](screenshots/website-dashboard.png) | ![Website ML Engine](screenshots/website-ml-engine.png) |

| Extension Popup | Extension Warning Interstitial | Extension Settings |
|---|---|---|
| ![Extension Popup](screenshots/extension-popup.png) | ![Extension Warning](screenshots/extension-warning.png) | ![Extension Settings](screenshots/extension-settings.png) |

---

## 16. Limitations & Future Improvements

### Limitations
- Lexical URL-only modeling does not inspect page HTML/DOM, JavaScript behavior, TLS certificate issuers, or domain registration age.
- Compromised legitimate websites or URL shorteners can receive Healthy scores.
- Automatic Chrome scanning inspects tabs after navigation updates and does not guarantee blocking every malicious page before initial network load.

### Future Improvements
- Add character n-gram TF-IDF features and structural domain entropy scoring.
- Add optional local WebAssembly/ONNX offline inference fallback when the API is unreachable.
- Integrate opt-in threat intelligence feed cross-checks.

---

## 17. 30 Viva Questions and Answers

1. **What is PhishGuard AI?**  
   PhishGuard AI is an integrated ML/NLP phishing URL detection platform consisting of a shared Flask REST API, a React + Tailwind website, and a Manifest V3 Chrome extension.
2. **Why does PhishGuard AI inspect URLs instead of fetching webpage HTML?**  
   Inspecting URL strings lexically avoids executing malicious scripts, prevents SSRF on the backend server, preserves user privacy, and responds in milliseconds.
3. **What dataset was used and how was it cleaned?**  
   We used `phishing_site_urls.csv` (`549,346` raw rows), normalized URLs and labels, removed `6` conflicting-label URLs, `47,947` duplicate normalized URLs, and `918` empty-token URLs, leaving `500,475` unique URLs (`392,836` Healthy, `107,639` Phishing).
4. **Why is removing duplicate URLs before splitting important?**  
   If identical URLs appear in both training and test sets, test accuracy becomes artificially inflated (data leakage). Deduplicating normalized URLs ensures zero train/test overlap.
5. **What is data leakage in NLP vectorization, and how did you prevent it?**  
   Fitting `CountVectorizer` on the full dataset leaks test-set vocabulary and frequencies into training. We performed the stratified 80:20 split first, ran 5-fold CV using `sklearn.pipeline.Pipeline`, and fit the final `CountVectorizer` strictly on the training split.
6. **Why did you normalize URLs by stripping `http://`, `https://`, and `www.`?**  
   Nearly all URLs in the training CSV lack `http://`/`https://`, whereas live browser URLs include them. Normalizing identically in training and prediction prevents scheme tokens from skewing live predictions.
7. **What does `RegexpTokenizer(r'[A-Za-z]+')` do?**  
   It extracts contiguous alphabetic words from URLs while discarding punctuation such as `/`, `.`, `-`, `?`, and `=`.
8. **Why use `SnowballStemmer('english')`?**  
   Stemming collapses morphological variants (e.g., `verify`, `verifying`, `verification`) to a common root (`verif`), reducing vocabulary sparsity and improving generalization.
9. **How does `CountVectorizer` represent a URL?**  
   It maps each stemmed token to an index in the learned vocabulary (`299,162` tokens) and produces a sparse vector of token occurrence counts.
10. **Why use a stratified 80:20 split instead of a random split?**  
    Because the dataset is imbalanced (~78.5% Healthy, ~21.5% Phishing), stratification preserves the exact class proportion in both training and test sets.
11. **How does Logistic Regression classify a URL?**  
    It computes $z = \mathbf{w}\cdot\mathbf{x} + b$ and passes $z$ through the sigmoid function $\sigma(z) = 1 / (1 + e^{-z})$ to output a phishing probability between 0 and 1.
12. **How does Multinomial Naive Bayes work on URL tokens?**  
    It applies Bayes' theorem assuming conditional independence of token frequencies given the class label, multiplying class prior probability by smoothed token likelihoods.
13. **Which model performed better and why was it selected?**  
    Logistic Regression was selected because it outperformed Multinomial Naive Bayes on 5-fold CV phishing F1-score (`90.97%` vs `90.54%`), phishing recall (`86.18%` vs `86.06%`), and accuracy (`96.32%` vs `96.13%`), and achieved `96.36%` test accuracy (`0.9901` ROC-AUC).
14. **Why look at phishing recall and F1-score in addition to accuracy?**  
    With 78.5% Healthy URLs, a naive classifier predicting everything Healthy would still get 78.5% accuracy. Phishing recall and F1-score measure how well actual phishing URLs are caught without excessive false alarms.
15. **What do TP, TN, FP, and FN mean in your confusion matrix?**  
    On the `100,095` test URLs for Logistic Regression: TN=`77,811` (Healthy correctly cleared), FP=`756` (Healthy flagged as Phishing), FN=`2,887` (Phishing missed), TP=`18,641` (Phishing caught).
16. **How is the Flask backend shared between the website and extension?**  
    Both clients call `GET /health`, `POST /predict`, and `GET /model-info` using the exact same JSON schema, probability threshold, and risk-level mapping.
17. **What are the risk-level thresholds in `/predict`?**  
    With default threshold `0.50`: `Low` (Green) when probability `< 0.35`, `Medium` (Yellow) for uncertain/borderline scores (`0.35` to `< max(threshold, 0.60)`), and `High` (Red) when `>= max(threshold, 0.60)`.
18. **How does the backend protect against abuse and invalid inputs?**  
    It enforces strict URL string/length/scheme validation (blocking `javascript:`, `data:`, whitespace, and malformed hosts), `Flask-Limiter` rate limiting, strict CORS origins, security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and loads models once at startup.
19. **Why must untrusted Pickle files never be loaded?**  
    Python's `pickle` executes arbitrary code during deserialization (`__reduce__`). PhishGuard AI only loads locally trained `.pkl` artifacts generated by `train.py` from a fixed verified path.
20. **How do the clients protect sensitive URL parameters?**  
    Both the website and extension (and backend `redact_sensitive_query_params`) strip values of sensitive query keys like `token`, `password`, `session`, `otp`, and `api_key` before scoring.
21. **What happens if the Flask backend goes offline?**  
    Neither client falsely reports a site as safe: the website shows `API Offline` / an explicit error banner, and the Chrome extension sets its badge to Grey (`--`) and reports `Backend Unavailable`.
22. **Why did the Chrome extension use Manifest V3?**  
    Manifest V3 is Google Chrome's current security-hardened standard, replacing persistent background pages with event-driven service workers and disallowing remote/inline script execution.
23. **How does the extension prevent stale predictions across browser tabs?**  
    `background.js` stores results in a `tabId`-keyed cache alongside the exact `url` and re-verifies `tab.url === scannedUrl` after async API responses before updating the badge or UI.
24. **Why does automatic scanning require explicit user consent?**  
    Automatically sending every visited URL to a remote API has privacy implications; therefore auto-scan defaults to OFF and displays an explicit consent prompt before enabling.
25. **What permissions does the extension request and why?**  
    Only `tabs`, `storage`, `notifications`, and API `host_permissions` — never `<all_urls>`, cookies, or page DOM access.
26. **How does the warning interstitial work?**  
    When consented automatic scanning detects a suspicious URL, `background.js` optionally redirects the tab to `warning.html`, allowing the user to leave the site or dismiss the warning for that URL in the current session.
27. **Why does PhishGuard AI store scan history locally instead of in a central database?**  
    Keeping scan history in browser `localStorage` (website) and `chrome.storage.local` (extension) avoids collecting users' personal browsing histories on a server.
28. **Why use Waitress locally on Windows and Gunicorn on Render?**  
    Gunicorn relies on Unix `fcntl`/forking and does not run natively on Windows, whereas Render deploys on Linux where Gunicorn (`app:app`) runs cleanly with multiple workers/threads.
29. **Why is `vercel.json` needed for the React website?**  
    Single-page applications using React Router client-side routes (like `/scanner` or `/ml-engine`) need a rewrite rule sending unknown paths to `/index.html` so direct page reloads do not return 404.
30. **Does a Healthy classification guarantee a website is safe?**  
    No. It is a statistical estimate based solely on URL text patterns. Legitimate compromised sites or zero-day attacks can still be dangerous, so users should always verify domains and HTTPS before entering credentials.
