import React, { useState } from "react";
import { useAnalyzeSite, useListRecentChecks, getListRecentChecksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, ShieldCheck, ShieldAlert, ShieldX, Shield, Info } from "lucide-react";
import { cn } from "@/lib/utils";

function RiskBadge({ tier }: { tier: string }) {
  const styles: Record<string, { color: string; icon: React.ReactNode }> = {
    Low: { color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
    Medium: { color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: <Shield className="h-3.5 w-3.5" /> },
    High: { color: "bg-orange-500/10 text-orange-400 border-orange-500/20", icon: <ShieldAlert className="h-3.5 w-3.5" /> },
    Critical: { color: "bg-red-500/10 text-red-400 border-red-500/20", icon: <ShieldX className="h-3.5 w-3.5" /> },
  };
  const s = styles[tier] ?? styles.Medium;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-sm font-mono font-bold", s.color)}>
      {s.icon} {tier}
    </span>
  );
}

function ImpactBar({ impact }: { impact: number }) {
  const pct = Math.round(impact * 100);
  const color = impact > 0.6 ? "bg-red-500" : impact > 0.3 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 rounded-full bg-muted">
        <div className={cn("h-1.5 rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs text-muted-foreground w-8 text-right">{pct}%</span>
    </div>
  );
}

function timeAgo(isoStr: string) {
  const diff = Date.now() - new Date(isoStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

export default function Analyze() {
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<any>(null);
  const analyzeMutation = useAnalyzeSite();
  const { data: recentChecks } = useListRecentChecks();

  function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    analyzeMutation.mutate({ data: { url: url.trim() } }, {
      onSuccess: (data) => {
        setResult(data);
        queryClient.invalidateQueries({ queryKey: getListRecentChecksQueryKey() });
      },
    });
  }

  const riskGaugeColor = (tier: string) => ({
    Low: "text-emerald-400",
    Medium: "text-amber-400",
    High: "text-orange-400",
    Critical: "text-red-400",
  }[tier] ?? "text-muted-foreground");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">Site Analyzer</h1>
        <p className="text-sm text-muted-foreground mt-1">Classify site risk using local ML features with SHAP-style explainability</p>
      </div>

      {/* URL Input */}
      <form onSubmit={handleAnalyze} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com or just example.com"
            className="w-full rounded-md border border-border bg-card pl-9 pr-4 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <button type="submit" disabled={analyzeMutation.isPending || !url.trim()} className="rounded-md bg-primary px-6 py-2.5 text-sm font-mono font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
          {analyzeMutation.isPending ? "Analyzing..." : "Analyze"}
        </button>
      </form>

      {/* Result Panel */}
      {result && (
        <div className={cn("rounded-lg border p-6 space-y-5",
          result.riskTier === "Critical" ? "border-red-500/30 bg-red-500/5" :
          result.riskTier === "High" ? "border-orange-500/30 bg-orange-500/5" :
          result.riskTier === "Medium" ? "border-amber-500/30 bg-amber-500/5" :
          "border-emerald-500/30 bg-emerald-500/5"
        )}>
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <div className="font-mono text-xs text-muted-foreground mb-1">Analyzed</div>
              <div className="font-mono text-sm text-foreground">{result.url}</div>
            </div>
            <RiskBadge tier={result.riskTier} />
          </div>

          {/* Risk Score Gauge */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-xs text-muted-foreground uppercase tracking-wider">Risk Score</span>
              <span className={cn("font-mono text-2xl font-bold", riskGaugeColor(result.riskTier))}>
                {result.riskScore}<span className="text-sm text-muted-foreground">/100</span>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={cn("h-2 rounded-full transition-all",
                  result.riskTier === "Critical" ? "bg-red-500" :
                  result.riskTier === "High" ? "bg-orange-500" :
                  result.riskTier === "Medium" ? "bg-amber-500" : "bg-emerald-500"
                )}
                style={{ width: `${result.riskScore}%` }}
              />
            </div>
          </div>

          {/* SHAP-style Explainability */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Info className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="font-mono text-xs text-muted-foreground uppercase tracking-wider">Feature Impact (SHAP)</span>
            </div>
            <div className="space-y-3">
              {result.factors.map((factor: any, i: number) => (
                <div key={i}>
                  <div className="flex items-start justify-between mb-1">
                    <span className="font-mono text-xs font-medium text-foreground">{factor.name}</span>
                    <span className={cn("font-mono text-xs",
                      factor.impact > 0.6 ? "text-red-400" :
                      factor.impact > 0.3 ? "text-amber-400" : "text-emerald-400"
                    )}>
                      {factor.impact > 0 ? "+" : ""}{(factor.impact * 100).toFixed(0)}%
                    </span>
                  </div>
                  <ImpactBar impact={factor.impact} />
                  <p className="text-xs text-muted-foreground mt-1">{factor.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent Checks */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-mono text-sm font-semibold text-foreground uppercase tracking-wider mb-4">Recent Checks</h2>
        {!recentChecks || recentChecks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent checks. Analyze a URL above.</p>
        ) : (
          <div className="space-y-1">
            {recentChecks.map((check) => (
              <div key={check.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="min-w-0 flex-1">
                  <button onClick={() => setUrl(check.url)} className="font-mono text-xs text-foreground hover:text-primary transition-colors truncate block text-left">
                    {check.url}
                  </button>
                  <span className="font-mono text-xs text-muted-foreground">{timeAgo(check.checkedAt)}</span>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  <span className="font-mono text-xs text-muted-foreground">{check.riskScore}/100</span>
                  <span className={cn("font-mono text-xs font-medium",
                    check.riskTier === "Critical" ? "text-red-400" :
                    check.riskTier === "High" ? "text-orange-400" :
                    check.riskTier === "Medium" ? "text-amber-400" : "text-emerald-400"
                  )}>{check.riskTier}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
