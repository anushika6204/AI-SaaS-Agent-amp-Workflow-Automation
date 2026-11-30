export default function UsagePage() {
  const metrics = [["Executions", "24"], ["Input tokens", "18,420"], ["Cost", "$1.84"]];
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-3xl font-bold">Usage Dashboard</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">{metrics.map(([label, value]) => <article key={label} className="rounded-xl border bg-white p-6"><p className="text-sm text-slate-500">{label}</p><strong className="mt-2 block text-3xl">{value}</strong></article>)}</div>
    </main>
  );
}
