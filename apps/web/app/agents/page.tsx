export default function AgentsPage() {
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-3xl font-bold">Agent Builder</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr_280px]">
        <aside className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Steps</h2><p className="mt-3 text-sm">Model, knowledge, tools, approval</p></aside>
        <section className="rounded-xl border bg-white p-6"><label className="block text-sm font-medium">Prompt<textarea className="mt-2 h-64 w-full rounded-lg border p-3" defaultValue="You are a helpful tenant-scoped agent." /></label></section>
        <aside className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Configuration</h2><p className="mt-3 text-sm">Draft · 8 max steps</p></aside>
      </div>
    </main>
  );
}
