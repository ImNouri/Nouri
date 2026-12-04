"use client";

import { useState } from "react";

type Result =
  | { ok: boolean; status: number | null; latencyMs: number; error?: string }
  | null;

export default function Home() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<Result>(null);
  const [loading, setLoading] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const res = await fetch("/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url }),
    });
    setResult(await res.json());
    setLoading(false);
  }

  return (
    <main className="mx-auto max-w-3xl px-6 pt-20 pb-12">
      <div className="max-w-xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Self-hosted monitoring
        </span>
        <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Know when your service
          <span className="text-muted"> goes down.</span>
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Paste a URL and get an answer instantly. Publish a status page your
          users can check without asking you.
        </p>
      </div>

      <form
        onSubmit={check}
        className="mt-10 flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2 sm:flex-row"
      >
        <input
          className="flex-1 rounded-xl bg-transparent px-4 py-3 font-mono text-sm text-ink outline-none placeholder:text-muted/70 focus:bg-surface-2"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          className="rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-base transition hover:brightness-110 disabled:opacity-40"
          disabled={loading || !url}
        >
          {loading ? "Checking…" : "Check status"}
        </button>
      </form>

      {result && (
        <div className="mt-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-2 text-sm font-medium ${
                result.ok ? "text-accent" : "text-rose-400"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  result.ok
                    ? "bg-accent shadow-[0_0_10px] shadow-accent/70"
                    : "bg-rose-400 shadow-[0_0_10px] shadow-rose-400/70"
                }`}
              />
              {result.ok ? "Up" : "Down"}
            </span>
            <span className="font-mono text-xs tabular-nums text-muted">
              {result.status ? `HTTP ${result.status}` : "no response"}
            </span>
          </div>
          <p className="mt-3 font-mono text-sm tabular-nums text-muted">
            {result.latencyMs} ms
          </p>
          {result.error && (
            <p className="mt-2 text-xs text-rose-400">{result.error}</p>
          )}
        </div>
      )}

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {[
          ["Row-level security", "Ownership enforced by Postgres, not just app code."],
          ["Public pages", "One link that stays current, no login needed."],
          ["Scheduled checks", "Cron sweeps every service on a schedule."],
          ["Open source", "AGPL-3.0. Read the code, self-host it."],
        ].map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm font-medium">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
