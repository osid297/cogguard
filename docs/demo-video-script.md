# CogGuard — Demo Video Script

**Total runtime: ~4 minutes**
**Format:** Screen-recorded walkthrough with narration

---

## Pre-recording checklist

- [ ] Browser zoom set to 100%, full-screen the preview
- [ ] Seed data already in DB (4 credentials, 6 site analyses, 5 fresh behavior samples)
- [ ] Cognitive state shows **Fresh** with 5 samples and ~68% confidence
- [ ] Close all browser notifications

---

## Scene 1 — Unlock Screen (0:00 – 0:30)

**Navigate to:** `/unlock`

**Narration:**
> "CogGuard starts at the vault lock screen. Rather than storing a master password, we use Argon2id — a memory-hard key derivation function — to derive a 256-bit AES-GCM key on demand. The parameters here: 64 megabytes of memory, 3 iterations, 4 parallel threads. These meet OWASP's 2023 recommendations for interactive logins. The key never touches disk — it lives only in server process memory for the duration of a request."

**Action:** Point out the two crypto badges (Argon2id, AES-256-GCM). Type a demo password (any 8+ chars — type it wrong first to show a rejected state), then the correct one.

---

## Scene 2 — Dashboard (0:30 – 1:00)

**Navigate to:** `/`

**Narration:**
> "The dashboard gives us a real-time overview. Four credentials in the vault, six site analyses, and — crucially — the current cognitive state: **Fresh**. On the right we see the risk distribution: most of our stored sites are Low to Medium risk. The activity log at the bottom shows the system's decision trail."

**Action:** Slowly pan down the dashboard to show: stats cards → risk bars → recent checks table → activity log.

---

## Scene 3 — Site Analyzer: Phishing vs. Legitimate (1:00 – 2:00)

**Navigate to:** `/analyze`

**Part A — Phishing URL (1:00–1:30)**

**Action:** Type `https://paypa1-secure-login.tk` and click Analyze.

**Narration:**
> "Let's analyze a phishing URL. Notice the homograph substitution — 'paypa**1**' with a digit instead of the letter L — and the suspicious `.tk` top-level domain. The system scores this 72 out of 100 — Critical risk. More importantly, it explains *why*: homograph characters contribute 85% of the risk impact, suspicious TLD adds 75%, and the keywords 'secure' and 'login' in the path add 65%. This is the SHAP-style explainability layer — every decision is auditable."

**Part B — Legitimate URL (1:30–2:00)**

**Action:** Click the `https://github.com` entry in Recent Checks to pre-fill it, then Analyze.

**Narration:**
> "For comparison — GitHub scores just 8 out of 100. Clean domain, HTTPS, no suspicious patterns. The classifier uses seven local features with no network calls, so analysis is instantaneous and private."

---

## Scene 4 — Cognitive Monitor: Simulating Fatigue (2:00 – 2:45)

**Navigate to:** `/cognitive`

**Narration:**
> "Now for the core novelty. The cognitive monitor estimates the user's alertness from four passive behavioral signals: typing speed, error rate, reaction time, and mouse jitter. The current baseline was established from five samples — you can see the metrics: 71 WPM, 0.4 errors per key, 216ms reaction time. State: Fresh, 68% confidence."

**Action:** In the "Submit Behavioral Sample" form, change the values to simulate fatigue:
- Typing Speed: **32**
- Error Count: **5**
- Reaction Time: **590**
- Mouse Jitter: **0.62**

Click **Submit Sample**.

**Narration:**
> "I'm submitting a behavioral sample that looks like a tired user — typing slowly, making mistakes, slow to react, shaky mouse movement. Watch the state change..."

**Action:** Wait for the state indicator to update to **Fatigued**.

> "The z-score of these signals against our baseline crosses 1.0 — the Fatigued threshold. The system knows the user is impaired. Now let's see what the decision engine does with that."

---

## Scene 5 — Decision Engine: Adaptive Gating (2:45 – 3:30)

**Navigate to:** `/decision`

**Narration:**
> "The decision matrix is the heart of CogGuard. Rows are cognitive states — Fresh, Routine, Fatigued. Columns are site risk tiers — Low through Critical. Each cell maps to an action: Allow, Warn, Block, or Queue."

**Action:** Point to the matrix, trace the Fatigued row.

> "A fatigued user gets Warn even on a Low-risk site, Block on High-risk sites, and — this is unique to CogGuard — Queue on a Critical-risk site. Queue means the decision is deferred to a later session when the user is sharper. It's less punitive than a hard block, but still prevents a compromised credential fill."

**Part A — Phishing domain, Fatigued (2:45–3:10)**

**Action:** Enter URL `https://paypa1-secure-login.tk`, select any credential, click Evaluate.

**Narration:**
> "Fatigued state, high-risk phishing domain — the engine returns Warn. If this were scored Critical, we'd see Queue. The reason is explained: 'Medium risk site with elevated cognitive load — proceed with caution.'"

**Part B — GitHub, Fatigued (3:10–3:30)**

**Action:** Enter `https://github.com`, same credential, Evaluate.

**Narration:**
> "Even on a trustworthy site, a fatigued user gets Warn rather than a silent Allow. The system errs toward caution without being obstructive — a calibrated trade-off between security and usability."

---

## Scene 6 — Vault: Encrypted Credential Store (3:30 – 4:00)

**Navigate to:** `/vault`

**Narration:**
> "Finally, the vault. Four credentials, each AES-256-GCM encrypted at rest. The decrypted password is never shown in the list — you must authenticate with the master password for each reveal. The risk tier badge reflects the last site analysis for each domain."

**Action:** Click Reveal on Chase Banking, enter `master-password-for-seeding`, confirm decryption. Show the revealed password briefly, then Hide.

> "Click the copy icon to put it on the clipboard without it appearing on screen. The entire vault operates zero-knowledge with respect to the server: without the master password, the database contents are computationally useless."

**Action:** Filter by Medium risk to show only those credentials.

> "CogGuard demonstrates that password managers can be cognitively aware. The same credential, the same site — but a different user state — produces a different security decision. That's adaptive cyber defense."

---

## End card (4:00 – 4:10)

**Show:** Dashboard with system active indicator.

**Text overlay:** *CogGuard — Cognitive Cyber Defense System | University Research Prototype*

---

## Technical notes for recording

- Use OBS Studio or Loom for screen capture
- Mic gain: -12dB to avoid clipping
- Resolution: 1920×1080, 30fps minimum
- Pause 1–2 seconds after each navigation before speaking
- Zoom browser to 110% for better text legibility on smaller screens
- Do not show API errors — the seed data should prevent any empty states
