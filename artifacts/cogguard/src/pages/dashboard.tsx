import React from "react";
import { useGetStats, useListRecentChecks, useListQueuedReviews } from "@workspace/api-client-react";
import { ShieldCheck, ShieldAlert, ShieldX, Shield, Brain, Clock, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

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

function CognitiveBadge({ state }: { state: string }) {
  const colors: Record<string, string> = {
    Fresh: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Routine: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    Fatigued: "bg-red-500/10 text-red-400 border-red-500/20",
  };
  return (
    <span className={cn("inline-flex items-center rounded border px-2 py-0.5 text-sm font-mono font-bold", colors[state] ?? colors.Routine)}>
      {state}
    </span>
  );
}

function ActivityIcon({ type }: { type: string }) {
  const map: Record<string, React.ReactNode> = {
    credential_added: <Shield className="h-3.5 w-3.5 text-primary" />,
    site_checked: <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />,
    decision_made: <Activity className="h-3.5 w-3.5 text-blue-400" />,
    cognitive_update: <Brain className="h-3.5 w-3.5 text-purple-400" />,
  };
  return <>{map[type] ?? <Activity className="h-3.5 w-3.5 text-muted-foreground" />}</>;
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

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStats();
  const { data: recentChecks } = useListRecentChecks();
  const { data: queuedReviews } = useListQueuedReviews();

  const riskTiers = [
    { label: "Low", key: "Low" as const, icon: ShieldCheck, color: "text-emerald-400", bar: "bg-emerald-500" },
    { label: "Medium", key: "Medium" as const, icon: Shield, color: "text-amber-400", bar: "bg-amber-500" },
    { label: "High", key: "High" as const, icon: ShieldAlert, color: "text-orange-400", bar: "bg-orange-500" },
    { label: "Critical", key: "Critical" as const, icon: ShieldX, color: "text-red-400", bar: "bg-red-500" },
  ];

  const total = stats ? (stats.riskDistribution.Low + stats.riskDistribution.Medium + stats.riskDistribution.High + stats.riskDistribution.Critical) || 1 : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Cognitive Cyber Defense System — overview</p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Vault Entries</div>
          <div className="mt-2 font-mono text-3xl font-bold text-foreground">
            {statsLoading ? "—" : stats?.totalCredentials ?? 0}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Site Checks</div>
          <div className="mt-2 font-mono text-3xl font-bold text-foreground">
            {statsLoading ? "—" : stats?.totalSiteChecks ?? 0}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Queued Reviews</div>
          <div className="mt-2 font-mono text-3xl font-bold text-foreground">
            {statsLoading ? "—" : stats?.queuedReviewsCount ?? 0}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Cognitive State</div>
          <div className="mt-2">
            {statsLoading ? <span className="font-mono text-3xl font-bold">—</span> : (
              <CognitiveBadge state={stats?.currentCognitiveState ?? "Routine"} />
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Risk Distribution */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-mono text-sm font-semibold text-foreground uppercase tracking-wider mb-4">Risk Distribution</h2>
          {statsLoading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : (
            <div className="space-y-3">
              {riskTiers.map(({ label, key, icon: Icon, color, bar }) => {
                const count = stats?.riskDistribution[key] ?? 0;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <Icon className={cn("h-3.5 w-3.5", color)} />
                        <span className="font-mono text-xs text-foreground">{label}</span>
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">{count}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted">
                      <div className={cn("h-1.5 rounded-full transition-all", bar)} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Checks */}
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-mono text-sm font-semibold text-foreground uppercase tracking-wider mb-4">Recent Site Checks</h2>
          {!recentChecks || recentChecks.length === 0 ? (
            <div className="text-sm text-muted-foreground">No site checks yet. Try the Site Analyzer.</div>
          ) : (
            <div className="space-y-2">
              {recentChecks.slice(0, 6).map((check) => (
                <div key={check.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-foreground truncate">{check.url}</p>
                    <p className="font-mono text-xs text-muted-foreground">{timeAgo(check.checkedAt)}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <span className="font-mono text-xs text-muted-foreground">{check.riskScore}</span>
                    <RiskBadge tier={check.riskTier} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Activity Feed */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-mono text-sm font-semibold text-foreground uppercase tracking-wider mb-4">Activity Log</h2>
        {!stats?.recentActivity || stats.recentActivity.length === 0 ? (
          <div className="text-sm text-muted-foreground">No recent activity.</div>
        ) : (
          <div className="space-y-0">
            {stats.recentActivity.map((item, i) => (
              <div key={i} className="flex items-start gap-3 py-2.5 border-b border-border last:border-0">
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border bg-muted">
                  <ActivityIcon type={item.type} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">{item.description}</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground shrink-0">
                  <Clock className="h-3 w-3" />
                  {timeAgo(item.timestamp)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Queued Reviews */}
      {queuedReviews && queuedReviews.length > 0 && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-5">
          <h2 className="font-mono text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4">
            Queued for Review ({queuedReviews.length})
          </h2>
          <div className="space-y-2">
            {queuedReviews.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-1.5">
                <span className="font-mono text-xs text-foreground truncate">{r.url}</span>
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
