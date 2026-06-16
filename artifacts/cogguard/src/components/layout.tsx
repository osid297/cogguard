import React, { useCallback } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Brain, Database, LayoutDashboard, ShieldCheck, ShieldAlert, KeyRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useSubmitBehaviorSample, getGetCognitiveStateQueryKey } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { useBehavioralCapture } from "@/hooks/use-behavioral-capture";

interface LayoutProps {
  children: React.ReactNode;
}

function CognitiveCapture() {
  const queryClient = useQueryClient();
  const submitMutation = useSubmitBehaviorSample();

  const onSample = useCallback(
    (sample: { typingSpeed: number; errorCount: number; reactionTimeMs: number; mouseJitter: number }) => {
      submitMutation.mutate({ data: sample }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCognitiveStateQueryKey() });
        },
      });
    },
    [submitMutation, queryClient]
  );

  useBehavioralCapture(onSample);
  return null;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/vault", label: "Vault", icon: Database },
    { href: "/analyze", label: "Site Analyzer", icon: ShieldCheck },
    { href: "/cognitive", label: "Cognitive Monitor", icon: Brain },
    { href: "/decision", label: "Decision Engine", icon: Activity },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-background md:flex-row">
      <CognitiveCapture />

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r border-border bg-card/50 backdrop-blur-sm md:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-border px-6">
          <div className="flex items-center gap-2 text-primary">
            <ShieldAlert className="h-6 w-6" />
            <span className="font-mono text-lg font-bold tracking-tight">CogGuard_</span>
          </div>
        </div>
        <div className="flex-1 overflow-auto py-4">
          <nav className="grid gap-1 px-4">
            {navItems.map((item) => {
              const isActive =
                location === item.href ||
                (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="mt-auto border-t border-border p-4 space-y-2">
          <div className="flex items-center gap-2 px-1">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            <span className="font-mono text-xs text-muted-foreground">Behavior capture active</span>
          </div>
          <Link
            href="/unlock"
            className="flex w-full items-center justify-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-muted-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <KeyRound className="h-4 w-4" />
            Lock Vault
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex w-full flex-1 flex-col md:pl-64">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center gap-2 md:hidden">
            <ShieldAlert className="h-6 w-6 text-primary" />
            <span className="font-mono text-lg font-bold tracking-tight text-primary">CogGuard_</span>
          </div>
          <div className="ml-auto flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              System Active
            </div>
          </div>
        </header>
        <div className="flex-1 p-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </div>
      </main>
    </div>
  );
}
