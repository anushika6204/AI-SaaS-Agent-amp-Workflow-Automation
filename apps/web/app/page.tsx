"use client";

import { useState } from "react";
import { z } from "zod";

const registrationSchema = z.object({
  tenantName: z.string().min(2),
  tenantSlug: z.string().regex(/^[a-z0-9-]+$/),
  email: z.string().email(),
  password: z.string().min(12),
});

type Registration = z.infer<typeof registrationSchema>;

export default function Home() {
  const [form, setForm] = useState<Registration>({
    tenantName: "",
    tenantSlug: "",
    email: "",
    password: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    const result = registrationSchema.safeParse(form);
    if (!result.success) {
      setMessage(result.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/v1/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error?.message || "Registration failed");
      localStorage.setItem("agentsphere_token", payload.data.accessToken);
      localStorage.setItem("agentsphere_tenant", payload.data.tenantId);
      setMessage("Workspace created. You can now configure agents.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to connect");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen">
      <nav className="flex items-center justify-between border-b bg-white px-6 py-4">
        <strong className="text-xl text-brand">AgentSphere</strong>
        <span className="text-sm text-slate-500">Multi-tenant AI operations</span>
      </nav>
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-[1fr_420px]">
        <section>
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-brand">Agent operations</p>
          <h1 className="max-w-xl text-5xl font-bold leading-tight">Build, govern, and observe AI workflows.</h1>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {["Agent Builder", "Knowledge", "Execution Traces"].map((title, index) => (
              <article key={title} className="rounded-xl border bg-white p-5 shadow-sm">
                <span className="text-sm text-brand">0{index + 1}</span>
                <h2 className="mt-3 font-semibold">{title}</h2>
              </article>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border bg-white p-6 shadow-lg" aria-labelledby="workspace-heading">
          <h2 id="workspace-heading" className="text-2xl font-bold">Create a workspace</h2>
          <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
            {([
              ["tenantName", "Organization name", "text"],
              ["tenantSlug", "Workspace slug", "text"],
              ["email", "Email", "email"],
              ["password", "Password (12+ characters)", "password"],
            ] as const).map(([name, label, type]) => (
              <label key={name} className="block text-sm font-medium">
                {label}
                <input
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-brand focus:outline-none"
                  type={type}
                  value={form[name]}
                  onChange={(event) => setForm({ ...form, [name]: event.target.value })}
                  aria-label={label}
                />
              </label>
            ))}
            <button disabled={loading} className="w-full rounded-lg bg-brand px-4 py-3 font-semibold text-white disabled:opacity-50" type="submit">
              {loading ? "Creating..." : "Create workspace"}
            </button>
            {message && <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm">{message}</p>}
          </form>
        </section>
      </div>
    </main>
  );
}
