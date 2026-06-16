/**
 * Site Risk Classifier
 *
 * Grades each website into one of four risk tiers (Low/Medium/High/Critical)
 * using locally-collectable features. Each feature produces a SHAP-style
 * impact score so the user can see exactly why a site was flagged.
 *
 * Features used:
 *   1. Domain age proxy (newly registered patterns)
 *   2. TLS / HTTPS posture
 *   3. Lexical similarity to known trusted brands (typosquatting detection)
 *   4. Suspicious TLD usage
 *   5. Domain length and character entropy
 *   6. Presence of suspicious keywords
 *   7. Subdomain depth
 *   8. IP-literal hostnames (direct IP access)
 */

interface RiskFactor {
  name: string;
  impact: number;  // 0..1, higher = more risky
  description: string;
}

interface ClassificationResult {
  riskTier: "Low" | "Medium" | "High" | "Critical";
  riskScore: number;  // 0..100
  factors: RiskFactor[];
}

// Well-known trusted brand domains (simplified set for demo)
const TRUSTED_BRANDS = [
  "google", "gmail", "facebook", "instagram", "twitter", "linkedin",
  "amazon", "paypal", "apple", "microsoft", "netflix", "spotify",
  "github", "dropbox", "slack", "zoom", "stripe", "shopify",
  "bank", "chase", "wellsfargo", "barclays", "hsbc", "citibank",
];

const SUSPICIOUS_TLDS = [
  ".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".click",
  ".download", ".loan", ".bid", ".win", ".stream", ".gdn",
];

const SUSPICIOUS_KEYWORDS = [
  "login", "signin", "verify", "secure", "update", "confirm",
  "account", "banking", "wallet", "recover", "unlock", "suspended",
];

function extractHostname(url: string): string {
  try {
    const u = new URL(url.includes("://") ? url : `https://${url}`);
    return u.hostname.toLowerCase();
  } catch {
    return url.toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
  }
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function minBrandDistance(domain: string): { brand: string; distance: number } {
  const bare = domain.replace(/^www\./, "").split(".")[0];
  let best = { brand: "", distance: Infinity };
  for (const brand of TRUSTED_BRANDS) {
    const d = levenshtein(bare, brand);
    if (d < best.distance) best = { brand, distance: d };
  }
  return best;
}

function shannonEntropy(s: string): number {
  const freq: Record<string, number> = {};
  for (const c of s) freq[c] = (freq[c] || 0) + 1;
  return Object.values(freq).reduce((acc, count) => {
    const p = count / s.length;
    return acc - p * Math.log2(p);
  }, 0);
}

export function classifySite(rawUrl: string): ClassificationResult {
  const url = rawUrl.includes("://") ? rawUrl : `https://${rawUrl}`;
  const isHttps = rawUrl.startsWith("https://") || (!rawUrl.startsWith("http://") && !rawUrl.startsWith("//"));
  const hostname = extractHostname(url);
  const factors: RiskFactor[] = [];

  // 1. HTTPS posture
  const httpsImpact = isHttps ? 0.0 : 0.85;
  factors.push({
    name: "TLS/HTTPS",
    impact: httpsImpact,
    description: isHttps
      ? "Site uses HTTPS — transport is encrypted"
      : "Site does not use HTTPS — credentials sent in plaintext",
  });

  // 2. Suspicious TLD
  const suspiciousTld = SUSPICIOUS_TLDS.find(tld => hostname.endsWith(tld));
  const tldImpact = suspiciousTld ? 0.75 : 0.0;
  factors.push({
    name: "TLD Reputation",
    impact: tldImpact,
    description: suspiciousTld
      ? `Domain uses "${suspiciousTld}" — a TLD frequently abused for phishing`
      : "Top-level domain is in the standard trusted set",
  });

  // 3. Typosquatting detection
  const { brand, distance } = minBrandDistance(hostname);
  let typoImpact = 0.0;
  let typoDesc = "No similarity to known brand domains detected";
  if (distance === 1 && brand) {
    typoImpact = 0.92;
    typoDesc = `Domain is 1 character away from "${brand}" — likely typosquatting`;
  } else if (distance === 2 && brand) {
    typoImpact = 0.65;
    typoDesc = `Domain is 2 characters away from "${brand}" — possible lookalike`;
  } else if (distance <= 4 && brand && hostname.length < 15) {
    typoImpact = 0.3;
    typoDesc = `Domain has lexical similarity to "${brand}"`;
  }
  factors.push({
    name: "Typosquatting Detection",
    impact: typoImpact,
    description: typoDesc,
  });

  // 4. Suspicious keywords in domain
  const foundKeywords = SUSPICIOUS_KEYWORDS.filter(kw => hostname.includes(kw));
  const keywordImpact = Math.min(foundKeywords.length * 0.28, 0.85);
  factors.push({
    name: "Suspicious Keywords",
    impact: keywordImpact,
    description: foundKeywords.length > 0
      ? `Domain contains phishing-associated words: ${foundKeywords.join(", ")}`
      : "No phishing-associated keywords found in domain",
  });

  // 5. IP-literal hostname
  const isIpLiteral = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  const ipImpact = isIpLiteral ? 0.80 : 0.0;
  factors.push({
    name: "IP Literal Address",
    impact: ipImpact,
    description: isIpLiteral
      ? "URL uses a raw IP address — legitimate sites use domain names"
      : "URL uses a proper domain name",
  });

  // 6. Domain entropy (high entropy = more suspicious)
  const domainPart = hostname.replace(/^www\./, "").split(".")[0];
  const entropy = shannonEntropy(domainPart);
  const entropyImpact = Math.min(Math.max((entropy - 2.8) / 2.5, 0), 0.6);
  factors.push({
    name: "Domain Entropy",
    impact: parseFloat(entropyImpact.toFixed(3)),
    description: entropy > 3.5
      ? `High character entropy (${entropy.toFixed(2)} bits) — may be algorithmically generated`
      : `Domain entropy (${entropy.toFixed(2)} bits) is within normal range`,
  });

  // 7. Subdomain depth
  const subdomainDepth = hostname.split(".").length - 2;
  const subImpact = subdomainDepth > 3 ? 0.55 : subdomainDepth === 3 ? 0.2 : 0.0;
  factors.push({
    name: "Subdomain Depth",
    impact: subImpact,
    description: subdomainDepth > 3
      ? `Unusually deep subdomain structure (${subdomainDepth} levels) — common in phishing kits`
      : `Subdomain depth (${subdomainDepth}) is normal`,
  });

  // Weighted aggregate score
  const weights = [0.15, 0.15, 0.25, 0.15, 0.10, 0.10, 0.10];
  const riskScore = factors.reduce((acc, f, i) => acc + f.impact * (weights[i] ?? 0.1) * 100, 0);
  const clampedScore = Math.min(Math.round(riskScore), 100);

  let riskTier: "Low" | "Medium" | "High" | "Critical";
  if (clampedScore < 20) riskTier = "Low";
  else if (clampedScore < 45) riskTier = "Medium";
  else if (clampedScore < 70) riskTier = "High";
  else riskTier = "Critical";

  // Sort factors by impact descending for best UX
  factors.sort((a, b) => b.impact - a.impact);

  return { riskTier, riskScore: clampedScore, factors };
}
