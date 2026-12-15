"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { staffApi } from "@/services/staff";
import "../staff/staff.css";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await staffApi.login(String(data.get("username")), String(data.get("password")));
      router.replace("/staff");
    } catch (err) { setError(err instanceof Error ? err.message : "Sign-in failed."); }
    finally { setBusy(false); }
  }
  return <section className="staff container-shell">
    <form className="staff-panel mx-auto max-w-md" onSubmit={submit}>
      <h1>Restaurant sign-in</h1>
      <label>Username<input name="username" autoComplete="username" required /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
      <button disabled={busy}>Sign in</button>
      {error && <p role="alert">{error}</p>}
    </form>
  </section>;
}
