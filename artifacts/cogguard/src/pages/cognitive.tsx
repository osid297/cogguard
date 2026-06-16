import React, { useState } from "react";
import { useGetCognitiveState, useSubmitBehaviorSample, getGetCognitiveStateQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Brain, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

function StateIndicator({ state }: { state: string }) {
  const map: Record<string, { color: string; bg: string; border: string; glow: string }> = {
    Fresh: { color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30", glow: "shadow-emerald-500/20" },
    Routine: { color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/30", glow: "shadow-blue-500/20" },
    Fatigued: { color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/30", glow: "shadow-red-500/20" },
  };
  const s = map[state] ?? map.Routine;
  return (
    <div className={cn("rounded-xl border p-8 text-center shadow-lg", s.bg, s.border, s.glow)}>
      <div className={cn("inline-flex items-center justify-center w-16 h-16 rounded-full border-2 mb-4", s.border, s.bg)}>
        <Brain className={cn("w-8 h-8", s.color)} />
      </div>
      <div className={cn("font-mono text-4xl font-bold tracking-tight", s.color)}>{state}</div>
      <p className="text-sm text-muted-foreground mt-2">Current Cognitive State</p>
    </div>
  );
}

function MetricGauge({ label, value, max, unit, description }: { label: string; value: number; max: number; unit: string; description: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className="font-mono text-sm font-bold text-foreground">{value.toFixed(1)}<span className="text-xs text-muted-foreground ml-0.5">{unit}</span></span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-muted-foreground mt-2">{description}</p>
    </div>
  );
}

export default function CognitiveMonitor() {
  const queryClient = useQueryClient();
  const { data: cogState, isLoading } = useGetCognitiveState();
  const submitMutation = useSubmitBehaviorSample();

  const [sample, setSample] = useState({
    typingSpeed: 65,
    errorCount: 1,
    reactionTimeMs: 230,
    mouseJitter: 0.15,
  });

  function handleSubmit() {
    submitMutation.mutate({ data: sample }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCognitiveStateQueryKey() });
      },
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">Cognitive Monitor</h1>
        <p className="text-sm text-muted-foreground mt-1">Behavioral baseline analysis for fatigue detection</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* State Indicator */}
        <div className="lg:col-span-1">
          {isLoading ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center">
              <Brain className="mx-auto h-10 w-10 text-muted-foreground animate-pulse" />
              <p className="text-sm text-muted-foreground mt-3">Loading...</p>
            </div>
          ) : cogState ? (
            <StateIndicator state={cogState.state} />
          ) : null}

          {cogState && (
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground uppercase tracking-wider">Confidence</span>
                  <span className="font-mono text-sm font-bold text-foreground">{((cogState.confidence) * 100).toFixed(0)}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-muted">
                  <div className="h-1.5 rounded-full bg-primary" style={{ width: `${cogState.confidence * 100}%` }} />
                </div>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground uppercase tracking-wider">Samples</span>
                  <span className="font-mono text-sm font-bold text-foreground">{cogState.sampleCount}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{cogState.sampleCount < 5 ? "Need 5+ samples for baseline" : "Baseline established"}</p>
              </div>
            </div>
          )}
        </div>

        {/* Metrics */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-mono text-sm font-semibold text-foreground uppercase tracking-wider">Behavioral Metrics</h2>

          {cogState ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricGauge label="Typing Speed" value={cogState.metrics.avgTypingSpeed} max={120} unit="WPM" description="Words per minute — lower than baseline may indicate fatigue" />
              <MetricGauge label="Error Rate" value={cogState.metrics.errorRate} max={5} unit="/key" description="Errors per keystroke — elevated rate signals cognitive overload" />
              <MetricGauge label="Reaction Time" value={cogState.metrics.avgReactionTime} max={800} unit="ms" description="Latency from page load to first interaction" />
              <MetricGauge label="Mouse Jitter" value={cogState.metrics.mouseJitter} max={1} unit="" description="Angular velocity variance — tremor increases under fatigue" />
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">No metrics yet.</div>
          )}

          {/* Submit Sample (Demo) */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-4 mt-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              <h3 className="font-mono text-sm font-semibold text-foreground">Submit Behavioral Sample</h3>
              <span className="text-xs font-mono text-muted-foreground ml-auto">(Demo)</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-1">Typing Speed (WPM)</label>
                <input type="number" value={sample.typingSpeed} onChange={(e) => setSample(s => ({ ...s, typingSpeed: +e.target.value }))} className="w-full rounded border border-border bg-background px-3 py-1.5 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              </div>
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-1">Error Count</label>
                <input type="number" value={sample.errorCount} onChange={(e) => setSample(s => ({ ...s, errorCount: +e.target.value }))} className="w-full rounded border border-border bg-background px-3 py-1.5 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              </div>
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-1">Reaction Time (ms)</label>
                <input type="number" value={sample.reactionTimeMs} onChange={(e) => setSample(s => ({ ...s, reactionTimeMs: +e.target.value }))} className="w-full rounded border border-border bg-background px-3 py-1.5 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              </div>
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-1">Mouse Jitter (0–1)</label>
                <input type="number" step="0.01" min="0" max="1" value={sample.mouseJitter} onChange={(e) => setSample(s => ({ ...s, mouseJitter: +e.target.value }))} className="w-full rounded border border-border bg-background px-3 py-1.5 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
              </div>
            </div>
            <button onClick={handleSubmit} disabled={submitMutation.isPending} className="w-full rounded-md bg-primary px-4 py-2 text-sm font-mono font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
              {submitMutation.isPending ? "Submitting..." : "Submit Sample"}
            </button>
            <p className="text-xs text-muted-foreground">
              Simulate fatigued state: typing speed &lt; 40 WPM, error count &gt; 3, reaction time &gt; 500ms, jitter &gt; 0.5
            </p>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="font-mono text-sm font-semibold text-foreground uppercase tracking-wider mb-3">How Cognitive Load Estimation Works</h2>
        <div className="grid gap-4 sm:grid-cols-3 text-sm text-muted-foreground">
          <div>
            <p className="font-mono text-xs font-semibold text-foreground mb-1">1. Baseline Collection</p>
            <p>During initial use, the system collects a rolling window of behavioral samples to establish your personal baseline. Minimum 5 samples required.</p>
          </div>
          <div>
            <p className="font-mono text-xs font-semibold text-foreground mb-1">2. Z-Score Analysis</p>
            <p>Each new sample is compared against the baseline using z-scores. Positive composite z-scores (slower, more errors, more jitter) signal fatigue per OODA loop theory.</p>
          </div>
          <div>
            <p className="font-mono text-xs font-semibold text-foreground mb-1">3. State Classification</p>
            <p>The system classifies state as Fresh (z &lt; -0.5), Routine (-0.5 to 1.0), or Fatigued (z &gt; 1.0). All data stays local — never transmitted.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
