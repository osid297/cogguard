import React, { useState } from "react";
import { useListCredentials, useDeleteCredential, useRevealCredential, getListCredentialsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Eye, EyeOff, Trash2, ExternalLink, Copy, Check, ShieldCheck } from "lucide-react";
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

export default function Vault() {
  const queryClient = useQueryClient();
  const { data: credentials, isLoading } = useListCredentials();
  const deleteMutation = useDeleteCredential();
  const revealMutation = useRevealCredential();

  const [search, setSearch] = useState("");
  const [filterTier, setFilterTier] = useState<string>("All");
  const [revealedId, setRevealedId] = useState<number | null>(null);
  const [revealedPassword, setRevealedPassword] = useState<string>("");
  const [masterPasswordInput, setMasterPasswordInput] = useState("");
  const [showMasterInput, setShowMasterInput] = useState<number | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const filtered = (credentials ?? []).filter((c) => {
    const matchSearch = !search || c.siteName.toLowerCase().includes(search.toLowerCase()) || c.siteUrl.toLowerCase().includes(search.toLowerCase()) || c.username.toLowerCase().includes(search.toLowerCase());
    const matchTier = filterTier === "All" || c.riskTier === filterTier;
    return matchSearch && matchTier;
  });

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    });
  }

  function handleReveal(id: number) {
    if (showMasterInput === id) {
      revealMutation.mutate(
        { id, data: { masterPassword: masterPasswordInput } },
        {
          onSuccess: (data) => {
            setRevealedId(id);
            setRevealedPassword(data.password);
            setShowMasterInput(null);
            setMasterPasswordInput("");
          },
          onError: () => {
            alert("Invalid master password");
          },
        }
      );
    } else {
      setShowMasterInput(id);
      setRevealedId(null);
      setRevealedPassword("");
    }
  }

  function handleDelete(id: number) {
    if (deleteConfirm === id) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
          setDeleteConfirm(null);
        },
      });
    } else {
      setDeleteConfirm(id);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">Vault</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {credentials?.length ?? 0} credentials — AES-256-GCM encrypted
          </p>
        </div>
        <Link href="/vault/new">
          <button className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
            <Plus className="h-4 w-4" />
            Add Credential
          </button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Search site, URL, username..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <div className="flex gap-2">
          {["All", "Low", "Medium", "High", "Critical"].map((tier) => (
            <button
              key={tier}
              onClick={() => setFilterTier(tier)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-mono font-medium transition-colors",
                filterTier === tier
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-muted-foreground"
              )}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      {/* Credentials Table */}
      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading vault...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-12 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="font-mono text-sm text-muted-foreground">
            {credentials?.length === 0 ? "Vault is empty. Add your first credential." : "No credentials match the filter."}
          </p>
          {credentials?.length === 0 && (
            <Link href="/vault/new">
              <button className="mt-4 flex items-center gap-2 mx-auto rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                <Plus className="h-4 w-4" /> Add Credential
              </button>
            </Link>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="px-4 py-3 text-left font-mono text-xs font-medium text-muted-foreground uppercase tracking-wider">Site</th>
                <th className="px-4 py-3 text-left font-mono text-xs font-medium text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Username</th>
                <th className="px-4 py-3 text-left font-mono text-xs font-medium text-muted-foreground uppercase tracking-wider">Risk</th>
                <th className="px-4 py-3 text-right font-mono text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cred) => (
                <React.Fragment key={cred.id}>
                  <tr className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{cred.siteName}</div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono mt-0.5">
                        <span className="truncate max-w-[180px]">{cred.siteUrl}</span>
                        <a href={cred.siteUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3 w-3 hover:text-primary transition-colors" />
                        </a>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-foreground">{cred.username}</span>
                        <button onClick={() => copyToClipboard(cred.username, `user-${cred.id}`)}>
                          {copied === `user-${cred.id}` ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-muted-foreground hover:text-primary transition-colors" />}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <RiskBadge tier={cred.riskTier} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleReveal(cred.id)}
                          className="flex items-center gap-1 rounded border border-border bg-muted/30 px-2 py-1 text-xs font-mono text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                        >
                          {revealedId === cred.id ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          Reveal
                        </button>
                        <button
                          onClick={() => handleDelete(cred.id)}
                          className={cn(
                            "flex items-center gap-1 rounded border px-2 py-1 text-xs font-mono transition-colors",
                            deleteConfirm === cred.id
                              ? "border-red-500/40 bg-red-500/10 text-red-400"
                              : "border-border bg-muted/30 text-muted-foreground hover:border-red-500/40 hover:text-red-400"
                          )}
                        >
                          <Trash2 className="h-3 w-3" />
                          {deleteConfirm === cred.id ? "Confirm" : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {/* Master password input row */}
                  {showMasterInput === cred.id && (
                    <tr className="border-b border-border bg-muted/10">
                      <td colSpan={4} className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            placeholder="Enter master password to reveal..."
                            value={masterPasswordInput}
                            onChange={(e) => setMasterPasswordInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleReveal(cred.id)}
                            className="flex-1 rounded border border-border bg-card px-3 py-1.5 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            autoFocus
                          />
                          <button
                            onClick={() => handleReveal(cred.id)}
                            disabled={revealMutation.isPending}
                            className="rounded border border-primary bg-primary/10 px-3 py-1.5 text-xs font-mono text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
                          >
                            {revealMutation.isPending ? "Decrypting..." : "Decrypt"}
                          </button>
                          <button
                            onClick={() => { setShowMasterInput(null); setMasterPasswordInput(""); }}
                            className="text-xs font-mono text-muted-foreground hover:text-foreground"
                          >
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                  {/* Revealed password row */}
                  {revealedId === cred.id && (
                    <tr className="border-b border-border bg-emerald-500/5">
                      <td colSpan={4} className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">Password:</span>
                          <span className="font-mono text-sm text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {revealedPassword}
                          </span>
                          <button onClick={() => copyToClipboard(revealedPassword, `pw-${cred.id}`)}>
                            {copied === `pw-${cred.id}` ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />}
                          </button>
                          <button
                            onClick={() => { setRevealedId(null); setRevealedPassword(""); }}
                            className="ml-auto text-xs font-mono text-muted-foreground hover:text-foreground"
                          >
                            Hide
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
