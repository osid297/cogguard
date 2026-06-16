# CogGuard — Cognitive Cyber Defense System

A research prototype demonstrating that password manager security can be significantly improved by coupling cryptographic rigor with real-time cognitive load estimation. CogGuard uses behavioral telemetry to detect user fatigue and adjusts autofill decisions accordingly — blocking high-risk operations when the user is most susceptible to phishing and social-engineering attacks.

---

## Core Concepts

| Component | Description |
|-----------|-------------|
| **Crypto Layer** | Argon2id key derivation (64 MiB, 3 iterations, 4 threads) + AES-256-GCM per-entry encryption. Master key is never stored — derived on demand. |
| **Site Risk Classifier** | 7-feature heuristic model with SHAP-style impact attribution. Scores 0–100, tier-labeled Low / Medium / High / Critical. |
| **Cognitive Load Estimator** | Z-score analysis across 4 behavioral signals (typing speed, error rate, reaction time, mouse jitter). Classifies Fresh / Routine / Fatigued states. |
| **Decision Matrix** | 3×4 lookup table (cognitive state × risk tier) producing Allow / Warn / Block / Queue decisions for autofill gating. |

---

## Architecture

```
artifacts/
  api-server/          Express 5 API — crypto, classifier, estimator, decision engine
  cogguard/            React + Vite frontend — 5-page dashboard SPA

lib/
  api-spec/            OpenAPI 3.1 contract (source of truth)
  api-client-react/    Auto-generated TanStack Query hooks + Zod schemas
  db/                  Drizzle ORM schema + migrations (PostgreSQL)
  api-zod/             Shared Zod validation schemas
```

### Data Flow

```
User behavior (keystrokes, mouse, timing)
        ↓
Cognitive Load Estimator  ←→  PostgreSQL (behavior_samples)
        ↓
Current State: Fresh / Routine / Fatigued
        ↓
Decision Matrix ← Site Risk Classifier ← URL features (7 signals)
        ↓
Decision: Allow / Warn / Block / Queue
        ↓
Autofill gate
```

---

## Cryptographic Design

### Key Derivation (Argon2id)

```
masterPassword + random_salt  →  Argon2id(m=65536, t=3, p=4)  →  32-byte key
```

Parameters follow OWASP recommendations for interactive logins. The salt is stored alongside the ciphertext; the derived key is held only in server process memory for the duration of a request.

### Encryption (AES-256-GCM)

```
plaintext + key + random_nonce (12 bytes)  →  ciphertext + 16-byte auth tag
```

Nonce, ciphertext, and auth tag are concatenated and stored as hex. Decryption fails with an authentication error if any byte is tampered.

### Zero-Knowledge Property

The master password never leaves the client's request body, is never persisted, and the derived key is never written to disk or logged. An attacker with full database access obtains only:
- The Argon2id salt (not sufficient to decrypt without the master password)
- AES-GCM nonces and ciphertexts
- No key material

---

## Site Risk Classifier

### Feature Set

| # | Feature | Weight | Signal |
|---|---------|--------|--------|
| 1 | Homograph / lookalike characters | 30 | `paypa1`, `g00gle` |
| 2 | TLD suspicion score | 25 | `.tk`, `.xyz`, `.pw` |
| 3 | URL entropy | 15 | High randomness in domain |
| 4 | Subdomain depth | 10 | `login.verify.secure.bank.com` |
| 5 | Domain length | 10 | Unusually long domains |
| 6 | Keyword presence | 25 | `login`, `secure`, `verify`, `auth` in path |
| 7 | Protocol | 5 | HTTP (not HTTPS) |

### Risk Tiers

| Score | Tier | Typical URLs |
|-------|------|-------------|
| 0–15 | Low | `github.com`, `linkedin.com` |
| 16–35 | Medium | `mail.google.com`, `192.168.1.1` |
| 36–65 | High | `paypa1-secure.tk` |
| 66–100 | Critical | `ch4se-verify-account.xyz/login/confirm` |

### SHAP-style Explainability

Each classification returns a `factors` array with per-feature `impact` values (0–1) and human-readable `description` strings. This mirrors SHAP (SHapley Additive exPlanations) output without requiring a trained ML model — suitable for a lightweight, offline prototype.

---

## Cognitive Load Estimator

Based on OODA loop theory (Boyd, 1976) and empirical fatigue research (Grandjean, 1979): decision quality degrades as cognitive load increases, making users more susceptible to social engineering.

### Algorithm

1. **Baseline collection** — rolling window of the last 20 behavioral samples
2. **Z-score per signal** — `z = (x − μ) / σ` where μ, σ are computed from the baseline
3. **Composite z** — weighted mean: typing speed (×−1), errors, reaction time, jitter
4. **Classification**:
   - `z < −0.5` → **Fresh** (sharper than baseline)
   - `−0.5 ≤ z ≤ 1.0` → **Routine**
   - `z > 1.0` → **Fatigued**

### Signals

| Signal | Unit | Fatigue Indicator |
|--------|------|-------------------|
| Typing speed | WPM | Decrease vs. baseline |
| Error rate | errors/key | Increase vs. baseline |
| Reaction time | ms | Increase vs. baseline |
| Mouse jitter | angular variance | Increase vs. baseline |

---

## Decision Matrix

The engine cross-references cognitive state with site risk tier:

```
              Low      Medium    High     Critical
Fresh        ALLOW    ALLOW     WARN     BLOCK
Routine      ALLOW    WARN      WARN     BLOCK
Fatigued     WARN     WARN      BLOCK    QUEUE
```

**Action semantics:**

- **ALLOW** — autofill proceeds immediately
- **WARN** — autofill proceeds but user sees a risk explanation
- **BLOCK** — autofill is refused; user must manually copy-paste
- **QUEUE** — decision is deferred until cognitive state improves (fatigued + extreme risk)

The QUEUE action is novel to this system and directly addresses the fatigue-phishing correlation: deferring a decision to a later session when the user is in a Fresh state.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/credentials` | Create encrypted credential |
| GET | `/api/credentials` | List all (decrypted passwords omitted) |
| GET | `/api/credentials/:id/reveal` | Decrypt single password |
| DELETE | `/api/credentials/:id` | Remove credential |
| POST | `/api/analyze-site` | Classify URL risk with SHAP factors |
| GET | `/api/recent-checks` | Last 20 site analyses |
| POST | `/api/behavior-sample` | Submit behavioral telemetry |
| GET | `/api/cognitive-state` | Current cognitive state + metrics |
| POST | `/api/decision` | Evaluate autofill decision |
| GET | `/api/queued-reviews` | Pending deferred decisions |
| GET | `/api/stats` | Dashboard stats |
| POST | `/api/unlock` | Validate master password |
| GET | `/api/healthz` | Health check |

---

## Running Locally

```bash
# Install dependencies
pnpm install

# Push database schema
pnpm --filter @workspace/db run push

# Start API server (port 8080, proxied to /api)
pnpm --filter @workspace/api-server run dev

# Start frontend (port 23290, proxied to /)
pnpm --filter @workspace/cogguard run dev
```

Environment variables required:
- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Session signing secret

---

## Stack

- **Runtime**: Node.js 24, TypeScript 5.9
- **API**: Express 5, Pino logging, Zod v4 validation
- **Database**: PostgreSQL + Drizzle ORM
- **Crypto**: `argon2` (native bindings), Node.js `crypto` (AES-256-GCM)
- **Frontend**: React 18, Vite 7, TanStack Query, Wouter, Tailwind CSS v4, shadcn/ui
- **Codegen**: Orval (OpenAPI → React Query hooks + Zod schemas)

---

## Research Context

This prototype accompanies a university research paper on cognitive factors in cybersecurity. The core thesis: existing password managers treat all autofill decisions as equivalent regardless of user state, missing an opportunity to apply adaptive security gating. CogGuard demonstrates that behavioral biometrics — collected passively from normal keyboard and mouse interaction — can serve as a lightweight, privacy-preserving signal for dynamic security policy.

**Key references:**
- Boyd, J.R. (1976). *Destruction and Creation*. OODA loop theory of decision cycles.
- Grandjean, E. (1979). Fatigue in industry. *British Journal of Industrial Medicine*.
- Bonneau, J. et al. (2012). The quest to replace passwords. *IEEE S&P*.
- Lundgren, M. & Bergström, E. (2021). Cognitive load and password security behavior. *HAISA*.
- Lundqvist, A. (2018). Password managers and user behavior. *NDSS*.

---

## Demo Script Outline

**Scene 1 — Unlock (0:00–0:30)**
Show the Argon2id lock screen. Highlight that no key is stored.

**Scene 2 — Dashboard (0:30–1:00)**
Walk through live stats: vault size, cognitive state badge, risk distribution chart.

**Scene 3 — Site Analyzer (1:00–2:00)**
Analyze `https://paypa1-secure-login.tk` — show SHAP breakdown. Contrast with `https://github.com`.

**Scene 4 — Cognitive Monitor (2:00–2:45)**
Submit a "fatigued" sample (typing speed 35 WPM, 5 errors, 600ms reaction). Watch state flip to Fatigued.

**Scene 5 — Decision Engine (2:45–3:30)**
With Fatigued state active, evaluate autofill for the phishing URL → QUEUE. Evaluate for GitHub → WARN. Discuss the matrix.

**Scene 6 — Vault (3:30–4:00)**
Show encrypted credential list, reveal a password using the master key, filter by risk tier.
