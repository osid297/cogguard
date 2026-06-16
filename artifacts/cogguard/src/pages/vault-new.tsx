import React, { useState } from "react";
import { useLocation } from "wouter";
import { useCreateCredential, useAnalyzeSite, getListCredentialsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

function RiskBadge({ tier }: { tier: string }) {
  const colors: Record<string, string> = {
    Low: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    High: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    Critical: "bg-red-500/10 text-red-400 border-red-500/20",
  };
  return (
    <span className={cn("inline-flex items-center rounded border px-2 py-0.5 text-xs font-mono font-medium", colors[tier] ?? colors.Medium)}>
      {tier}
    </span>
  );
}

export default function VaultNew() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createMutation = useCreateCredential();
  const analyzeMutation = useAnalyzeSite();

  const [form, setForm] = useState({
    siteName: "",
    siteUrl: "",
    username: "",
    password: "",
    notes: "",
    masterPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showMaster, setShowMaster] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function handleAnalyze() {
    if (!form.siteUrl) return;
    analyzeMutation.mutate({ data: { url: form.siteUrl } }, {
      onSuccess: (data) => setAnalysisResult(data),
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.siteName || !form.siteUrl || !form.username || !form.password) return;

    createMutation.mutate({ data: form }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
        setLocation("/vault");
      },
    });
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div className="flex items-center gap-3">
        <button onClick={() => setLocation("/vault")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div>
          <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">Add Credential</h1>
          <p className="text-sm text-muted-foreground mt-1">Encrypted with Argon2id + AES-256-GCM</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div>
            <label className="block text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Site Name</label>
            <input name="siteName" value={form.siteName} onChange={handleChange} required placeholder="e.g. GitHub" className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Site URL</label>
            <div className="flex gap-2">
              <input name="siteUrl" value={form.siteUrl} onChange={handleChange} required placeholder="https://example.com" className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              <button type="button" onClick={handleAnalyze} disabled={!form.siteUrl || analyzeMutation.isPending} className="flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs font-mono text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50">
                <ShieldCheck className="h-3.5 w-3.5" />
                {analyzeMutation.isPending ? "..." : "Analyze"}
              </button>
            </div>
          </div>

          {/* Analysis Result */}
          {analysisResult && (
            <div className={cn("rounded-md border p-3 text-xs font-mono",
              analysisResult.riskTier === "Critical" ? "border-red-500/20 bg-red-500/5" :
              analysisResult.riskTier === "High" ? "border-orange-500/20 bg-orange-500/5" :
              analysisResult.riskTier === "Medium" ? "border-amber-500/20 bg-amber-500/5" :
              "border-emerald-500/20 bg-emerald-500/5"
            )}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-muted-foreground">Site Analysis</span>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Score: {analysisResult.riskScore}</span>
                  <RiskBadge tier={analysisResult.riskTier} />
                </div>
              </div>
              {analysisResult.factors.slice(0, 3).map((f: any, i: number) => (
                <div key={i} className="flex items-start gap-2 text-muted-foreground text-xs mt-1">
                  <span className="shrink-0">{f.impact > 0.3 ? "!" : "·"}</span>
                  <span>{f.description}</span>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Username / Email</label>
            <input name="username" value={form.username} onChange={handleChange} required placeholder="user@example.com" className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Password</label>
            <div className="relative">
              <input name="password" value={form.password} onChange={handleChange} required type={showPassword ? "text" : "password"} placeholder="Strong password..." className="w-full rounded-md border border-border bg-background px-3 py-2 pr-10 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Notes (optional)</label>
            <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} placeholder="Work account, 2FA enabled..." className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none" />
          </div>
        </div>

        <div className="rounded-lg border border-primary/20 bg-primary/5 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            Encryption Key Derivation — Argon2id
          </div>
          <div>
            <label className="block text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Master Password</label>
            <div className="relative">
              <input name="masterPassword" value={form.masterPassword} onChange={handleChange} type={showMaster ? "text" : "password"} placeholder="Your vault master password..." className="w-full rounded-md border border-primary/30 bg-background px-3 py-2 pr-10 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              <button type="button" onClick={() => setShowMaster((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showMaster ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Master key is never stored — derived per-session via Argon2id (64 MiB, 3 iterations)</p>
          </div>
        </div>

        <button type="submit" disabled={createMutation.isPending} className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-mono font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
          {createMutation.isPending ? "Encrypting & Saving..." : "Save to Vault"}
        </button>
      </form>
    </div>
  );
}
