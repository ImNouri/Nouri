"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type Page = { id: string; slug: string; title: string };
type Service = { id: string; page_id: string; name: string; url: string };
type Check = { service_id: string; ok: boolean };

function PageDetailInner() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [page, setPage] = useState<Page | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [latest, setLatest] = useState<Record<string, Check>>({});
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [missing, setMissing] = useState(false);

  async function load() {
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();

    const { data: p } = await sb
      .from("pages")
      .select("id, slug, title")
      .eq("slug", slug)
      .eq("owner_id", u.user?.id ?? "")
      .maybeSingle();

    if (!p) {
      setMissing(true);
      return;
    }
    setPage(p);

    const { data: s } = await sb
      .from("services")
      .select("id, page_id, name, url")
      .eq("page_id", p.id)
      .order("created_at", { ascending: true });
    setServices(s ?? []);

    if (s && s.length > 0) {
      const { data: c } = await sb
        .from("checks")
        .select("service_id, ok, checked_at")
        .in("service_id", s.map((x) => x.id))
        .order("checked_at", { ascending: false })
        .limit(200);
      const map: Record<string, Check> = {};
      for (const row of c ?? []) {
        if (!map[row.service_id]) map[row.service_id] = row as Check;
      }
      setLatest(map);
    }
  }

  useEffect(() => {
    // Initial fetch on mount is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function addService() {
    if (!page) return;
    if (!url.startsWith("http")) return alert("URL must start with http");
    const { error } = await supabaseBrowser()
      .from("services")
      .insert({ page_id: page.id, name: name || url, url });
    if (error) return alert(error.message);
    setName("");
    setUrl("");
    await load();
  }

  async function checkNow(service: Service) {
    const res = await fetch("/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: service.url }),
    });
    const data = await res.json();
    const { error } = await supabaseBrowser().from("checks").insert({
      service_id: service.id,
      ok: data.ok,
      status_code: data.status,
      latency_ms: data.latencyMs,
    });
    if (error) return alert(error.message);
    await load();
  }

  async function deleteService(id: string) {
    if (!window.confirm("Delete this service and its check history?")) return;
    const { error } = await supabaseBrowser()
      .from("services")
      .delete()
      .eq("id", id);
    if (error) return alert(error.message);
    await load();
  }

  if (missing) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm text-muted">Page not found.</p>
        <Link href="/dashboard" className="mt-4 inline-block text-sm text-accent">
          ← Back to pages
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10 space-y-6">
      <Link href="/dashboard" className="text-xs text-muted hover:text-ink">
        ← Pages
      </Link>

      <header>
        <h1 className="text-3xl font-semibold tracking-tight">
          {page?.title ?? "…"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Public link:{" "}
          <a
            href={`/p?slug=${page?.slug}`}
            className="font-mono text-accent hover:underline"
          >
            /p?slug={page?.slug}
          </a>
        </p>
      </header>

      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-sm font-medium">Add a service</h2>
        <p className="mt-1 text-sm text-muted">
          A URL we check and show on this page.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            className="w-36 rounded-xl border border-line bg-base px-3 py-2.5 text-sm outline-none placeholder:text-muted/70 focus:border-muted"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="min-w-44 flex-1 rounded-xl border border-line bg-base px-3 py-2.5 font-mono text-sm outline-none placeholder:text-muted/70 focus:border-muted"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-base transition hover:brightness-110"
            onClick={addService}
          >
            Add
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-sm font-medium">Services</h2>
        <ul className="mt-4 space-y-2">
          {services.map((s) => {
            const last = latest[s.id];
            return (
              <li
                key={s.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-line/70 bg-surface-2 px-4 py-3"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {s.name}
                  </span>
                  <span className="block truncate font-mono text-xs text-muted">
                    {s.url}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {last ? (
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-xs ${
                        last.ok ? "text-accent" : "text-rose-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          last.ok
                            ? "bg-accent shadow-[0_0_8px] shadow-accent/70"
                            : "bg-rose-400 shadow-[0_0_8px] shadow-rose-400/70"
                        }`}
                      />
                      {last.ok ? "UP" : "DOWN"}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-muted">—</span>
                  )}
                  <button
                    className="rounded-lg border border-line px-3 py-1.5 text-xs transition hover:border-muted hover:text-ink"
                    onClick={() => checkNow(s)}
                  >
                    Check
                  </button>
                  <button
                    className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs text-rose-400 transition hover:border-rose-500/60"
                    onClick={() => deleteService(s.id)}
                  >
                    Delete
                  </button>
                </span>
              </li>
            );
          })}
          {services.length === 0 && (
            <li className="py-6 text-center text-sm text-muted">
              No services yet. Add one above.
            </li>
          )}
        </ul>
      </section>
    </main>
  );
}

export default function PageDetail() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-6 py-10">
          <p className="text-sm text-muted">Loading…</p>
        </main>
      }
    >
      <PageDetailInner />
    </Suspense>
  );
}
