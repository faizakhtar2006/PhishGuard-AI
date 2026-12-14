# PhishGuard AI — Deployment & Publication Guide

> **Important:** Do not publicly deploy, publish, or purchase paid services without explicit project owner approval.

---

## 1. Flask Backend Deployment (Render)

1. Push the repository to GitHub (ensuring `backend/models/model.pkl`, `backend/models/vectorizer.pkl`, and `backend/models/metrics.json` are present, or run `python train.py` during build if using external artifact storage).
2. In Render, choose **New -> Blueprint** and select `render.yaml` from the repository root (or create a **Web Service** manually with root directory `backend`).
3. Configure environment variables in Render:
   - `ALLOWED_ORIGINS`: Set to your deployed Vercel URL and Chrome Extension origin, e.g. `https://phishguard-ai.vercel.app,chrome-extension://<YOUR_EXTENSION_ID>`
   - `FLASK_DEBUG`: `false`
   - `RATELIMIT_PREDICT`: `60 per minute`
4. Render builds with `pip install -r requirements.txt` and starts Gunicorn:
   ```bash
   gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 60
   ```
5. Verify deployment at `https://<your-render-service>.onrender.com/health`.

---

## 2. React Website Deployment (Vercel)

1. Import the GitHub repository into Vercel and set the **Root Directory** to `website`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Add environment variable in Vercel:
   - `VITE_API_BASE_URL`: `https://<your-render-service>.onrender.com`
4. `website/vercel.json` is already included so client-side React Router paths (`/scanner`, `/dashboard`, `/history`, `/ml-engine`, `/extension`, `/about`, `/settings`) rewrite cleanly to `/index.html`.
5. Deploy and verify `API Online` status in the navbar.

---

## 3. Chrome Extension Packaging & Chrome Web Store Submission

### A. Connect Extension to Production Backend
1. Update `extension/manifest.json` `host_permissions` to include your exact Render HTTPS domain (already includes `https://*.onrender.com/*`).
2. Update `DEFAULT_SETTINGS.apiEndpoint` and `DEFAULT_SETTINGS.websiteUrl` in `extension/background.js` (or configure them in Extension Settings).
3. Repackage `extension/` into `phishguard-ai-extension.zip` (also copied to `website/public/phishguard-ai-extension.zip`).

### B. Developer Mode Testing (Local Unpacked)
1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select `PhishGuard-AI/extension/`.
4. Pin **PhishGuard AI** to the toolbar and test against your Flask backend.

### C. Chrome Web Store Submission Checklist
1. Register a Chrome Web Store Developer account.
2. Upload the production `phishguard-ai-extension.zip` archive.
3. Complete the **Privacy Practices** tab using `PRIVACY.md`:
   - Single Purpose: Phishing URL risk classification using lexical ML analysis.
   - Justification for `tabs`, `storage`, `notifications`, and API `host_permissions`.
   - Certify no sale of user data, no cookie/password collection, and opt-in consent for automatic URL scanning.
4. Provide store screenshots (from `screenshots/extension-*.png`) and link the hosted privacy policy.
5. After Chrome Web Store approval, add the live store URL to `website/src/pages/Extension.jsx`.
