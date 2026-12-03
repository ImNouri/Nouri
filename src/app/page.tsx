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
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className="text-center">
        <h1 className="text-4xl font-semibold tracking-tight">
          Is your site up?
        </h1>
        <p className="mt-3 text-slate-600">
          Paste a URL. Get an answer in under a second.
        </p>
      </div>

      <form
        onSubmit={check}
        className="mx-auto mt-10 flex max-w-xl gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
      >
        <input
          className="flex-1 rounded-lg px-3 py-2 outline-none placeholder:text-slate-400"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          className="rounded-lg bg-slate-900 px-5 py-2 font-medium text-white transition hover:bg-slate-700 disabled:opacity-40"
          disabled={loading || !url}
        >
          {loading ? "Checking…" : "Check"}
        </button>
      </form>

      {result && (
        <div className="mx-auto mt-6 max-w-xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-2 font-medium ${
                result.ok ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  result.ok ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              {result.ok ? "Up" : "Down"}
            </span>
            <span className="font-mono text-sm text-slate-500">
              {result.status ? `HTTP ${result.status}` : "no response"}
            </span>
          </div>
          <p className="mt-2 font-mono text-sm text-slate-600">
            {result.latencyMs} ms
          </p>
          {result.error && (
            <p className="mt-2 text-sm text-rose-600">{result.error}</p>
          )}
        </div>
      )}

      <div className="mx-auto mt-12 max-w-xl rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-medium">Want a public status page?</p>
        <p className="mt-1 text-sm text-slate-600">
          Sign in, add your services, and share one link that stays current.
        </p>
        <a
          href="/dashboard"
          className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Open dashboard
        </a>
      </div>
    </main>
  );
}
