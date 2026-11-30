export default function ExecutionsPage() {
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-3xl font-bold">Execution Traces</h1>
      <div className="mt-6 overflow-hidden rounded-xl border bg-white">
        <table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-4">Execution</th><th>Status</th><th>Steps</th><th>Tokens</th></tr></thead><tbody><tr><td className="p-4 font-mono">execution_demo</td><td>completed</td><td>3</td><td>120</td></tr></tbody></table>
      </div>
    </main>
  );
}
