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
    <main className="max-w-xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-6">openstatus-lite</h1>
      <form onSubmit={check} className="flex gap-2">
        <input
          className="flex-1 border rounded px-3 py-2"
          placeholder="https://example.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          className="border rounded px-4 py-2 font-medium disabled:opacity-50"
          disabled={loading || !url}
        >
          {loading ? "Checking…" : "Check"}
        </button>
      </form>

      {result && (
        <div className="mt-6 border rounded p-4">
          <p className="font-medium">
            {result.ok ? "Up" : "Down"}
            {result.status ? ` — HTTP ${result.status}` : ""}
          </p>
          <p className="text-sm text-gray-600">{result.latencyMs} ms</p>
          {result.error && (
            <p className="text-sm text-red-600 mt-2">{result.error}</p>
          )}
        </div>
      )}
    </main>
  );
}
