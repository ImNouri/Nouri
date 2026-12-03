import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let url: unknown;
  try {
    ({ url } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof url !== "string" || !url.startsWith("http")) {
    return NextResponse.json({ error: "url must be an http(s) URL" }, { status: 400 });
  }

  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "openstatus-lite/0.1" },
    });
    return NextResponse.json({
      ok: res.ok,
      status: res.status,
      latencyMs: Date.now() - started,
    });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      status: null,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
