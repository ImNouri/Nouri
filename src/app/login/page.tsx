"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signUp() {
    setBusy(true);
    const { error } = await supabaseBrowser().auth.signUp({ email, password });
    setMessage(error ? error.message : "Account created — you are signed in.");
    setBusy(false);
  }

  async function signIn() {
    setBusy(true);
    const { error } = await supabaseBrowser().auth.signInWithPassword({
      email,
      password,
    });
    setMessage(error ? error.message : "Signed in.");
    setBusy(false);
  }

  return (
    <main className="max-w-sm mx-auto p-8 space-y-4">
      <h1 className="text-xl font-semibold">Sign in</h1>
      <input
        className="w-full border rounded px-3 py-2"
        type="email"
        placeholder="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className="w-full border rounded px-3 py-2"
        type="password"
        placeholder="password (min 6 chars)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <div className="flex gap-2">
        <button
          className="border rounded px-3 py-2 disabled:opacity-50"
          onClick={signIn}
          disabled={busy}
        >
          Sign in
        </button>
        <button
          className="border rounded px-3 py-2 disabled:opacity-50"
          onClick={signUp}
          disabled={busy}
        >
          Sign up
        </button>
      </div>
      {message && <p className="text-sm text-gray-700">{message}</p>}
    </main>
  );
}
