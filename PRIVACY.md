# PhishGuard AI — Privacy Policy & Data Handling Disclosures

**Effective Date:** December 14, 2026

## 1. Overview
PhishGuard AI is a machine learning URL classification platform consisting of a public website, a Manifest V3 Google Chrome extension, and a shared Flask REST API. Privacy and minimal data collection are core design principles.

## 2. What Data Is Processed
- **Manually Submitted URLs:** When you enter a URL on the website or click **Scan Website** / **Check** in the Chrome extension, that URL string is sent to the configured PhishGuard AI `/predict` endpoint strictly for lexical Natural Language Processing (tokenization, stemming, and ML scoring).
- **Automatic Scanning (Opt-In Only):** Automatic scanning in the Chrome extension is **disabled by default** and requires explicit user consent before transmitting visited tab URLs (`http://` / `https://`) to the configured backend API.
- **Sensitive Query Parameter Minimization:** By default, both the website and Chrome extension strip the values of known sensitive query parameters (such as `token`, `access_token`, `password`, `passwd`, `secret`, `session`, `sid`, `auth`, `code`, `otp`, `pin`, and `key`) before sending URLs to the API.

## 3. What Data Is NOT Collected
- PhishGuard AI **never** collects passwords, form inputs, page HTML/DOM contents, cookies, browsing sessions, or personal identity information.
- The backend **never** visits, fetches, downloads, or resolves DNS for submitted URLs.
- The backend **does not log** submitted URLs by default.

## 4. Local Storage Only
- **Website:** Scan history and settings (theme, threshold, API URL) are stored strictly in your browser's `localStorage` and can be cleared at any time from the History or Settings page.
- **Chrome Extension:** Settings, consent flags, and scan history are stored strictly in `chrome.storage.local` on your device and can be cleared or disabled at any time.

## 5. Browser Permissions Justification (Chrome Extension)
- `tabs`: Reads the active tab URL to display it in the popup and scan it upon user request or consented automatic scanning.
- `storage`: Saves user preferences, consent status, and local scan history on the device.
- `notifications`: Displays optional desktop security alerts when a high-risk phishing URL is detected.
- `host_permissions`: Restricted strictly to the PhishGuard AI backend API hosts (never `<all_urls>`).

## 6. Security Disclaimer
ML predictions are statistical probability estimates based on URL text patterns. A **Healthy** prediction does **not** guarantee a website is safe, and automatic scanning cannot guarantee blocking every malicious page before it loads.
