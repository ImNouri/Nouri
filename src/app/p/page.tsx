import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export const instant = false;

export default async function PublicPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;
  if (!slug) notFound();

  const sb = supabaseServer();

  const { data: page } = await sb
    .from("pages")
    .select("id, title, slug")
    .eq("slug", slug)
    .maybeSingle();

  if (!page) notFound();

  const { data: services } = await sb
    .from("services")
    .select("id, name, url")
    .eq("page_id", page.id)
    .order("created_at", { ascending: true });

  const statuses: Record<string, { ok: boolean; checked_at: string }> = {};
  if (services && services.length > 0) {
    const { data: checks } = await sb
      .from("checks")
      .select("service_id, ok, checked_at")
      .in("service_id", services.map((s) => s.id))
      .order("checked_at", { ascending: false })
      .limit(500);
    for (const c of checks ?? []) {
      if (!statuses[c.service_id]) {
        statuses[c.service_id] = { ok: c.ok, checked_at: c.checked_at };
      }
    }
  }

  const known = Object.values(statuses);
  const allUp = known.length > 0 && known.every((s) => s.ok);
  const downCount = known.filter((s) => !s.ok).length;
  const lastCheck = known
    .map((s) => s.checked_at)
    .sort()
    .at(-1);

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <header className="rounded-2xl border border-line bg-surface p-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">
          Status
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          {page.title}
        </h1>
        <p
          className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${
            allUp
              ? "border-accent/30 bg-accent/10 text-accent"
              : "border-rose-500/30 bg-rose-500/10 text-rose-400"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              allUp
                ? "bg-accent shadow-[0_0_10px] shadow-accent/70"
                : "bg-rose-400 shadow-[0_0_10px] shadow-rose-400/70"
            }`}
          />
          {allUp
            ? "All systems operational"
            : known.length === 0
              ? "No checks yet"
              : `${downCount} service${downCount === 1 ? "" : "s"} down`}
        </p>
      </header>

      <ul className="mt-4 divide-y divide-line/60 overflow-hidden rounded-2xl border border-line bg-surface">
        {(services ?? []).map((s) => {
          const st = statuses[s.id];
          return (
            <li
              key={s.id}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {s.name}
                </span>
                <span className="block truncate font-mono text-xs text-muted">
                  {s.url}
                </span>
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-xs ${
                  !st ? "text-muted" : st.ok ? "text-accent" : "text-rose-400"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    !st
                      ? "bg-muted"
                      : st.ok
                        ? "bg-accent shadow-[0_0_8px] shadow-accent/70"
                        : "bg-rose-400 shadow-[0_0_8px] shadow-rose-400/70"
                  }`}
                />
                {!st ? "UNKNOWN" : st.ok ? "UP" : "DOWN"}
              </span>
            </li>
          );
        })}
        {(services ?? []).length === 0 && (
          <li className="px-5 py-6 text-center text-sm text-muted">
            No services on this page yet.
          </li>
        )}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          {lastCheck
            ? `Last checked ${new Date(lastCheck).toLocaleString("en-GB", {
                dateStyle: "short",
                timeStyle: "short",
              })}`
            : "Not checked yet"}
        </span>
        <span className="font-mono">openstatus-lite</span>
      </div>
    </main>
  );
}
