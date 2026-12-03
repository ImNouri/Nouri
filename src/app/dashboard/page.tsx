"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

type Page = { id: string; slug: string; title: string };

export default function Dashboard() {
  const [email, setEmail] = useState<string | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [title, setTitle] = useState("");

  async function load() {
    const sb = supabaseBrowser();
    const { data: userData } = await sb.auth.getUser();
    setEmail(userData.user?.email ?? null);
    const { data } = await sb
      .from("pages")
      .select("id, slug, title")
      .order("created_at", { ascending: false });
    setPages(data ?? []);
  }

    useEffect(() => {
    // Initial data fetch on mount is a legitimate external sync.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  async function create() {
    const sb = supabaseBrowser();
    const { data: userData } = await sb.auth.getUser();
    const user = userData.user;
    if (!user) {
      alert("Sign in first");
      return;
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!slug) return;

    const { error } = await sb
      .from("pages")
      .insert({ slug, title, owner_id: user.id });

    if (error) {
      alert(error.message);
      return;
    }
    setTitle("");
    await load();
  }

  return (
    <main className="max-w-xl mx-auto p-8 space-y-6">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="text-sm text-gray-600">{email ?? "Not signed in"}</p>

      <div className="flex gap-2">
        <input
          className="flex-1 border rounded px-3 py-2"
          placeholder="Page title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="border rounded px-4 py-2" onClick={create}>
          Create
        </button>
      </div>

      <ul className="space-y-2">
        {pages.map((p) => (
          <li key={p.id} className="border rounded p-3">
            {p.title} <span className="text-gray-500">/{p.slug}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
