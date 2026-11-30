export default function KnowledgePage() {
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-3xl font-bold">Knowledge</h1>
      <section className="mt-6 rounded-xl border border-dashed bg-white p-10 text-center">
        <p className="font-semibold">Upload PDF, TXT, or Markdown</p>
        <p className="mt-2 text-sm text-slate-500">Files are validated and processed by the tenant-isolated document pipeline.</p>
      </section>
    </main>
  );
}
