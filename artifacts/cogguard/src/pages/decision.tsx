import React, { useState } from "react";
import { useEvaluateDecision, useListCredentials, useListQueuedReviews, getListQueuedReviewsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, Clock, ShieldX, ShieldAlert, ShieldCheck, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

function ActionBadge({ action }: { action: string }) {
  const map: Record<string, { color: string; label: string; icon: React.ReactNode }> = {
    allow: { color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", label: "ALLOW", icon: <ShieldCheck className="h-4 w-4" /> },
    warn: { color: "bg-amber-500/10 text-amber-400 border-amber-500/30", label: "WARN", icon: <ShieldAlert className="h-4 w-4" /> },
    block: { color: "bg-red-500/10 text-red-400 border-red-500/30", label: "BLOCK", icon: <ShieldX className="h-4 w-4" /> },
    queue: { color: "bg-blue-500/10 text-blue-400 border-blue-500/30", label: "QUEUE", icon: <Clock className="h-4 w-4" /> },
  };
  const s = map[action] ?? map.warn;
  return (
    <span className={cn("inline-flex items-center gap-2 rounded border px-3 py-1.5 text-sm font-mono font-bold tracking-wider", s.color)}>
      {s.icon} {s.label}
    </span>
  );
}

function RiskBadge({ tier }: { tier: string }) {
  const colors: Record<string, string> = {
    Low: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    High: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    Critical: "bg-red-500/10 text-red-400 border-red-500/20",
  };
  return (
    <span className={cn("inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-mono font-medium", colors[tier] ?? colors.Medium)}>
      {tier}
    </span>
  );
}

function timeAgo(isoStr: string) {
  const diff = Date.now() - new Date(isoStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

export default function DecisionEngine() {
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [credentialId, setCredentialId] = useState<number | "">("");
  const [result, setResult] = useState<any>(null);

  const decisionMutation = useEvaluateDecision();
  const { data: credentials } = useListCredentials();
  const { data: queuedReviews } = useListQueuedReviews();

  function handleEvaluate(e: React.FormEvent) {
    e.preventDefault();
    if (!url || !credentialId) return;
    decisionMutation.mutate({ data: { url, credentialId: credentialId as number } }, {
      onSuccess: (data) => {
        setResult(data);
        queryClient.invalidateQueries({ queryKey: getListQueuedReviewsQueryKey() });
      },
    });
  }

  const resultBg = result ? ({
    allow: "border-emerald-500/30 bg-emerald-500/5",
    warn: "border-amber-500/30 bg-amber-500/5",
    block: "border-red-500/30 bg-red-500/5",
    queue: "border-blue-500/30 bg-blue-500/5",
  }[result.action as string] ?? "border-border bg-card") : "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">Decision Engine</h1>
        <p className="text-sm text-muted-foreground mt-1">Adaptive autofill gating based on site risk and cognitive state</p>
      </div>

      {/* Decision Matrix Reference */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-mono text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Decision Matrix</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr>
                <th className="text-left py-1.5 pr-4 text-muted-foreground font-medium">State \ Risk</th>
                {["Low", "Medium", "High", "Critical"].map((t) => (
                  <th key={t} className="py-1.5 px-3 text-center font-medium text-muted-foreground">{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { state: "Fresh", decisions: ["allow", "allow", "warn", "block"] },
                { state: "Routine", decisions: ["allow", "warn", "warn", "block"] },
                { state: "Fatigued", decisions: ["warn", "warn", "block", "queue"] },
              ].map(({ state, decisions }) => (
                <tr key={state} className="border-t border-border">
                  <td className="py-2 pr-4 font-semibold text-foreground">{state}</td>
                  {decisions.map((d, i) => (
                    <td key={i} className="py-2 px-3 text-center">
                      <span className={cn("rounded px-2 py-0.5",
                        d === "allow" ? "text-emerald-400" :
                        d === "warn" ? "text-amber-400" :
                        d === "block" ? "text-red-400" : "text-blue-400"
                      )}>{d}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Evaluate Form */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-mono text-sm font-semibold text-foreground mb-4">Evaluate Autofill Request</h2>
        <form onSubmit={handleEvaluate} className="space-y-3">
          <div>
            <label className="block text-xs font-mono text-muted-foreground mb-1.5 uppercase tracking-wider">Target URL</label>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" required className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
          </div>
          <div>
            <label className="block text-xs font-mono text-muted-foreground mb-1.5 uppercase tracking-wider">Credential</label>
            <select value={credentialId} onChange={(e) => setCredentialId(+e.target.value)} required className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="">Select credential...</option>
              {(credentials ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.siteName} — {c.username}</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={decisionMutation.isPending || !url || !credentialId} className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-mono font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
            {decisionMutation.isPending ? "Evaluating..." : "Evaluate Decision"}
          </button>
        </form>
      </div>

      {/* Result */}
      {result && (
        <div className={cn("rounded-lg border p-6 space-y-4", resultBg)}>
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-sm font-semibold text-foreground">Decision Result</h3>
            <ActionBadge action={result.action} />
          </div>
          <p className="text-sm text-muted-foreground">{result.reason}</p>
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
            <div>
              <span className="block font-mono text-xs text-muted-foreground uppercase tracking-wider mb-1">Site Risk</span>
              <RiskBadge tier={result.riskTier} />
            </div>
            <div>
              <span className="block font-mono text-xs text-muted-foreground uppercase tracking-wider mb-1">Cognitive State</span>
              <span className={cn("font-mono text-sm font-medium",
                result.cognitiveState === "Fresh" ? "text-emerald-400" :
                result.cognitiveState === "Fatigued" ? "text-red-400" : "text-blue-400"
              )}>{result.cognitiveState}</span>
            </div>
            {result.cooldownSeconds && (
              <div>
                <span className="block font-mono text-xs text-muted-foreground uppercase tracking-wider mb-1">Cool-down</span>
                <span className="font-mono text-sm text-amber-400">{result.cooldownSeconds}s</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Queued Reviews */}
      {queuedReviews && queuedReviews.length > 0 && (
        <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="h-4 w-4 text-blue-400" />
            <h2 className="font-mono text-sm font-semibold text-blue-400">Queued Reviews ({queuedReviews.length})</h2>
          </div>
          <div className="space-y-2">
            {queuedReviews.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2 border-b border-blue-500/10 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-foreground truncate">{r.url}</p>
                  <p className="font-mono text-xs text-muted-foreground">{timeAgo(r.queuedAt)}</p>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  <RiskBadge tier={r.riskTier} />
                  <span className="font-mono text-xs text-muted-foreground">{r.cognitiveState}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
