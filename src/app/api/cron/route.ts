import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";


export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");

  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = supabaseServer();

  const { data: services, error } = await sb
    .from("services")
    .select("id, url, name");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const results: Array<{ id: string; ok: boolean; status: number | null; latencyMs: number }> = [];

  for (const s of services ?? []) {
    const started = Date.now();
    let ok = false;
    let status: number | null = null;
    try {
      const res = await fetch(s.url, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
        headers: { "user-agent": "openstatus-lite/0.1" },
        cache: "no-store",
      });
      status = res.status;
      ok = res.ok;
    } catch {
      ok = false;
    }
    results.push({ id: s.id, ok, status, latencyMs: Date.now() - started });
  }

  if (results.length > 0) {
    const { error: insertError } = await sb.from("checks").insert(
      results.map((r) => ({
        service_id: r.id,
        ok: r.ok,
        status_code: r.status,
        latency_ms: r.latencyMs,
      })),
    );
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ checked: results.length, results });
}
