"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type Page = { id: string; slug: string; title: string };
type Service = { id: string; page_id: string; name: string; url: string };
type Check = { service_id: string; ok: boolean };

export default function Dashboard() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [latest, setLatest] = useState<Record<string, Check>>({});
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [ready, setReady] = useState(false);

  // Returns the user's pages, creating a default one if none exist.
  async function ensurePages() {
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    setEmail(u.user?.email ?? null);

    if (!u.user) {
      setReady(true);
      return [];
    }

    const { data: existing } = await sb
      .from("pages")
      .select("id, slug, title")
      .eq("owner_id", u.user.id)
      .order("created_at", { ascending: true });

    if (existing && existing.length > 0) return existing;

    const base =
      (u.user.email ?? "me")
        .split("@")[0]
        .replace(/[^a-z0-9]+/gi, "-")
        .toLowerCase() || "me";
    const slug = `${base}-${u.user.id.slice(0, 6)}`;

    const { data: created, error } = await sb
      .from("pages")
      .insert({ slug, title: "My services", owner_id: u.user.id })
      .select("id, slug, title")
      .single();

    if (error) {
      alert(`Could not create page: ${error.message}`);
      return [];
    }
    return created ? [created] : [];
  }

  async function load() {
    const sb = supabaseBrowser();
    const p = await ensurePages();
    setPages(p);

    const { data: s } = await sb
      .from("services")
      .select("id, page_id, name, url")
      .order("created_at", { ascending: true });
    setServices(s ?? []);

    const { data: c } = await sb
      .from("checks")
      .select("service_id, ok, checked_at")
      .order("checked_at", { ascending: false })
      .limit(500);
    const map: Record<string, Check> = {};
    for (const row of c ?? []) {
      if (!map[row.service_id]) map[row.service_id] = row as Check;
    }
    setLatest(map);
    setReady(true);
  }

  useEffect(() => {
    // Initial fetch on mount is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addService() {
    const pageId = pages[0]?.id;
    if (!pageId) return alert("No page available");
    if (!url.startsWith("http")) return alert("URL must start with http");
    const { error } = await supabaseBrowser()
      .from("services")
      .insert({ page_id: pageId, name: name || url, url });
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

  async function signOut() {
    await supabaseBrowser().auth.signOut();
    router.push("/login");
  }

  const primary = pages[0];
  const upCount = services.filter((s) => latest[s.id]?.ok).length;
  const allUp = services.length > 0 && upCount === services.length;

  return (
    <div className="mx-auto flex max-w-5xl gap-6 px-6 py-8">
      <aside className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-24 space-y-6">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Account
            </p>
            <p className="mt-2 truncate text-sm">{email ?? "Not signed in"}</p>
            <button
              onClick={signOut}
              className="mt-3 w-full rounded-lg border border-line px-3 py-1.5 text-xs transition hover:border-muted"
            >
              Sign out
            </button>
          </div>

          <nav className="space-y-1 text-sm">
            <p className="px-2 text-xs font-medium uppercase tracking-wider text-muted">
              Overview
            </p>
            <Link
              href="/dashboard"
              className="block rounded-lg px-2 py-1.5 text-ink transition hover:bg-surface-2"
            >
              Services
            </Link>
            <Link
              href="/"
              className="block rounded-lg px-2 py-1.5 text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              Checker
            </Link>
          </nav>

          {primary && (
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Public link
              </p>
              <a
                href={`/p?slug=${primary.slug}`}
                className="mt-2 block break-all font-mono text-xs text-accent hover:underline"
              >
                /p?slug={primary.slug}
              </a>
            </div>
          )}

          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Health
            </p>
            <p className="mt-2 font-mono text-2xl tabular-nums">
              {upCount}
              <span className="text-sm text-muted">/{services.length} up</span>
            </p>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 space-y-6">
        <header className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Services</h1>
            <p className="mt-1 text-sm text-muted">
              {ready && services.length > 0 ? (
                <span
                  className={
                    allUp ? "text-accent" : "text-rose-400"
                  }
                >
                  {allUp ? "All systems operational" : `${services.length - upCount} down`}
                </span>
              ) : (
                "Add a URL and start monitoring."
              )}
            </p>
          </div>
          <button
            onClick={signOut}
            className="rounded-xl border border-line px-3 py-2 text-xs transition hover:border-muted lg:hidden"
          >
            Sign out
          </button>
        </header>

        <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-surface p-4">
          <input
            className="w-32 rounded-xl border border-line bg-base px-3 py-2.5 text-sm outline-none placeholder:text-muted/70 focus:border-muted"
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
            Add service
          </button>
        </div>

        <section className="rounded-2xl border border-line bg-surface p-6">
          <ul className="space-y-2">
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
                  <span className="flex shrink-0 items-center gap-3">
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

        {pages.length > 1 && (
          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-sm font-medium">Pages</h2>
            <p className="mt-1 text-sm text-muted">
              Separate public links, each with its own services.
            </p>
            <ul className="mt-4 divide-y divide-line/60">
              {pages.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <span>{p.title}</span>
                  <a
                    href={`/p?slug=${p.slug}`}
                    className="font-mono text-xs text-muted hover:text-accent"
                  >
                    /p?slug={p.slug}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
