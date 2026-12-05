"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";

type Page = { id: string; slug: string; title: string };
type Service = { id: string; page_id: string };
type Check = { service_id: string; ok: boolean };

export default function Dashboard() {
  const [email, setEmail] = useState<string | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [latest, setLatest] = useState<Record<string, Check>>({});
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  async function load() {
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    setEmail(u.user?.email ?? null);

    const { data: p } = await sb
      .from("pages")
      .select("id, slug, title")
      .eq("owner_id", u.user?.id ?? "")
      .order("created_at", { ascending: true });
    setPages(p ?? []);

    const ids = (p ?? []).map((x) => x.id);
    if (ids.length > 0) {
      const { data: s } = await sb
        .from("services")
        .select("id, page_id")
        .in("page_id", ids);
      setServices(s ?? []);

      const { data: c } = await sb
        .from("checks")
        .select("service_id, ok, checked_at")
        .in("service_id", (s ?? []).map((x) => x.id))
        .order("checked_at", { ascending: false })
        .limit(500);
      const map: Record<string, Check> = {};
      for (const row of c ?? []) {
        if (!map[row.service_id]) map[row.service_id] = row as Check;
      }
      setLatest(map);
    } else {
      setServices([]);
      setLatest({});
    }
  }

  useEffect(() => {
    // Initial fetch on mount is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  async function createPage() {
    if (!title.trim()) return;
    setCreating(true);
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    if (!u.user) {
      setCreating(false);
      return alert("Sign in first");
    }

    const base = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "page";
    const slug = `${base}-${Math.random().toString(36).slice(2, 7)}`;

    const { error } = await sb
      .from("pages")
      .insert({ slug, title: title.trim(), owner_id: u.user.id });

    setCreating(false);
    if (error) return alert(error.message);
    setTitle("");
    await load();
  }

  async function signOut() {
    await supabaseBrowser().auth.signOut();
    location.href = "/login";
  }

  function stats(pageId: string) {
    const ids = services.filter((s) => s.page_id === pageId).map((s) => s.id);
    return { total: ids.length, up: ids.filter((id) => latest[id]?.ok).length };
  }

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
              Pages
            </Link>
            <Link
              href="/"
              className="block rounded-lg px-2 py-1.5 text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              Checker
            </Link>
          </nav>
        </div>
      </aside>

      <main className="min-w-0 flex-1 space-y-6">
        <header className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Pages</h1>
            <p className="mt-1 text-sm text-muted">
              A page is a public status link. Name it after what it covers.
            </p>
          </div>
          <button
            onClick={signOut}
            className="rounded-xl border border-line px-3 py-2 text-xs transition hover:border-muted lg:hidden"
          >
            Sign out
          </button>
        </header>

        <div className="rounded-2xl border border-line bg-surface p-4">
          <label className="mb-2 block text-xs font-medium text-muted">
            New page name — this becomes the public title
          </label>
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-xl border border-line bg-base px-4 py-2.5 text-sm outline-none placeholder:text-muted/70 focus:border-muted"
              placeholder="Acme Status"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createPage()}
            />
            <button
              className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-base transition hover:brightness-110 disabled:opacity-40"
              onClick={createPage}
              disabled={creating || !title.trim()}
            >
              Create page
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {pages.map((p) => {
            const { total, up } = stats(p.id);
            const allUp = total > 0 && up === total;
            return (
              <Link
                key={p.id}
                href={`/dashboard/${p.slug}`}
                className="group rounded-2xl border border-line bg-surface p-5 transition hover:border-muted"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="truncate font-medium">{p.title}</h2>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-xs ${
                      total === 0
                        ? "text-muted"
                        : allUp
                          ? "text-accent"
                          : "text-rose-400"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        total === 0
                          ? "bg-muted"
                          : allUp
                            ? "bg-accent shadow-[0_0_8px] shadow-accent/70"
                            : "bg-rose-400 shadow-[0_0_8px] shadow-rose-400/70"
                      }`}
                    />
                    {total === 0 ? "EMPTY" : allUp ? "OK" : "ISSUE"}
                  </span>
                </div>
                <p className="mt-1 truncate font-mono text-xs text-muted">
                  /p?slug={p.slug}
                </p>
                <p className="mt-4 text-sm text-muted">
                  {total} service{total === 1 ? "" : "s"}
                  {total > 0 ? ` · ${up} up` : ""}
                </p>
                <p className="mt-3 text-xs text-muted transition group-hover:text-accent">
                  Manage →
                </p>
              </Link>
            );
          })}
        </div>

        {pages.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="text-sm font-medium">No pages yet</p>
            <p className="mt-1 text-sm text-muted">
              Create one above. It becomes a public status link you can share.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
