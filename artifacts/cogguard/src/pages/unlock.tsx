import React, { useState } from "react";
import { useLocation } from "wouter";
import { useUnlockVault } from "@workspace/api-client-react";
import { ShieldAlert, Eye, EyeOff, Lock, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Unlock() {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const unlockMutation = useUnlockVault();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    unlockMutation.mutate({ data: { masterPassword: password } }, {
      onSuccess: () => {
        setLocation("/");
      },
      onError: () => {
        setError("Invalid master password. Please try again.");
      },
    });
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a2e_1px,transparent_1px),linear-gradient(to_bottom,#1a1a2e_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />

      <div className="relative w-full max-w-sm px-4">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl border border-primary/30 bg-primary/10 mb-4">
            <ShieldAlert className="w-8 h-8 text-primary" />
          </div>
          <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">CogGuard_</h1>
          <p className="text-sm text-muted-foreground mt-1">Cognitive Cyber Defense System</p>
        </div>

        {/* Form Card */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xl">
          <div className="mb-5">
            <h2 className="font-mono text-sm font-semibold text-foreground">Unlock Vault</h2>
            <p className="text-xs text-muted-foreground mt-1">Enter your master password to derive the decryption key</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-1.5">Master Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your master password..."
                  required
                  minLength={8}
                  className="w-full rounded-md border border-border bg-background pl-9 pr-10 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  autoFocus
                />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs font-mono text-red-400 bg-red-500/10 border border-red-500/20 rounded px-3 py-2">{error}</p>
            )}

            <button
              type="submit"
              disabled={unlockMutation.isPending || password.length < 8}
              className="w-full rounded-md bg-primary py-2.5 text-sm font-mono font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {unlockMutation.isPending ? "Deriving key..." : "Unlock Vault"}
            </button>
          </form>

          {/* Crypto badges */}
          <div className="mt-4 pt-4 border-t border-border space-y-1.5">
            {[
              { icon: Cpu, label: "Argon2id", desc: "64 MiB · 3 iterations · memory-hard" },
              { icon: ShieldAlert, label: "AES-256-GCM", desc: "Zero-knowledge · key never stored" },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-center gap-2.5 rounded-md border border-border bg-muted/20 px-3 py-1.5">
                <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="font-mono text-xs font-medium text-foreground">{label}</span>
                <span className="font-mono text-xs text-muted-foreground">{desc}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          All data stays local. No telemetry. No cloud sync.
        </p>
      </div>
    </div>
  );
}
