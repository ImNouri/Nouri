
import { notFound } from "next/navigation";
import { unstable_noStore as noStore } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";


export default async function PublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  noStore();
  const { slug } = await params;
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
      .in(
        "service_id",
        services.map((s) => s.id),
      )
      .order("checked_at", { ascending: false })
      .limit(500);

    for (const c of checks ?? []) {
      if (!statuses[c.service_id]) {
        statuses[c.service_id] = { ok: c.ok, checked_at: c.checked_at };
      }
    }
  }

  const allUp = Object.values(statuses).every((s) => s.ok);

  return (
    <main className="max-w-xl mx-auto p-8 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">{page.title}</h1>
        <p className={allUp ? "text-green-600" : "text-red-600"}>
          {allUp ? "All systems operational" : "Some systems are down"}
        </p>
      </header>

      <ul className="space-y-2">
        {(services ?? []).map((s) => {
          const st = statuses[s.id];
          return (
            <li
              key={s.id}
              className="border rounded p-3 flex justify-between text-sm"
            >
              <span>{s.name}</span>
              <span
                className={
                  !st ? "text-gray-400" : st.ok ? "text-green-600" : "text-red-600"
                }
              >
                {!st ? "unknown" : st.ok ? "Up" : "Down"}
              </span>
            </li>
          );
        })}
      </ul>

      <footer className="text-xs text-gray-500">
        Updated every 30 seconds. Powered by openstatus-lite.
      </footer>
    </main>
  );
}
