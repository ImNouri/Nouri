"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

type Page = { id: string; slug: string; title: string };
type Service = { id: string; page_id: string; name: string; url: string };

export default function Dashboard() {
  const [email, setEmail] = useState<string | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [title, setTitle] = useState("");
  const [svcName, setSvcName] = useState("");
  const [svcUrl, setSvcUrl] = useState("");
  const [targetPage, setTargetPage] = useState<string>("");

  async function load() {
    const sb = supabaseBrowser();
    const { data: userData } = await sb.auth.getUser();
    setEmail(userData.user?.email ?? null);

    const { data: p } = await sb
      .from("pages")
      .select("id, slug, title")
      .order("created_at", { ascending: false });
    setPages(p ?? []);

    const { data: s } = await sb
      .from("services")
      .select("id, page_id, name, url")
      .order("created_at", { ascending: false });
    setServices(s ?? []);
  }

  useEffect(() => {
    // Initial fetch on mount is intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  async function createPage() {
    const sb = supabaseBrowser();
    const { data: userData } = await sb.auth.getUser();
    const user = userData.user;
    if (!user) return alert("Sign in first");

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!slug) return;

    const { error } = await sb.from("pages").insert({ slug, title, owner_id: user.id });
    if (error) return alert(error.message);
    setTitle("");
    await load();
  }

  async function createService() {
    const pageId = targetPage || pages[0]?.id;
    if (!pageId) return alert("Create a page first");
    if (!svcUrl.startsWith("http")) return alert("URL must start with http");

    const { error } = await supabaseBrowser()
      .from("services")
      .insert({ page_id: pageId, name: svcName || svcUrl, url: svcUrl });
    if (error) return alert(error.message);
    setSvcName("");
    setSvcUrl("");
    await load();
  }

  return (
    <main className="max-w-2xl mx-auto p-8 space-y-8">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="text-sm text-gray-600">{email ?? "Not signed in"}</p>

      <section className="space-y-2">
        <h2 className="font-medium">Pages</h2>
        <div className="flex gap-2">
          <input
            className="flex-1 border rounded px-3 py-2"
            placeholder="Page title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button className="border rounded px-4 py-2" onClick={createPage}>
            Create
          </button>
        </div>
        <ul className="space-y-1">
          {pages.map((p) => (
            <li key={p.id} className="text-sm">
              {p.title} <span className="text-gray-500">/{p.slug}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-medium">Services</h2>
        <div className="flex gap-2">
          <select
            className="border rounded px-2 py-2"
            value={targetPage}
            onChange={(e) => setTargetPage(e.target.value)}
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <input
            className="border rounded px-3 py-2 w-40"
            placeholder="Name"
            value={svcName}
            onChange={(e) => setSvcName(e.target.value)}
          />
          <input
            className="flex-1 border rounded px-3 py-2"
            placeholder="https://example.com"
            value={svcUrl}
            onChange={(e) => setSvcUrl(e.target.value)}
          />
          <button className="border rounded px-4 py-2" onClick={createService}>
            Add
          </button>
        </div>
        <ul className="space-y-1">
          {services.map((s) => (
            <li key={s.id} className="text-sm">
              {s.name} <span className="text-gray-500">{s.url}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
