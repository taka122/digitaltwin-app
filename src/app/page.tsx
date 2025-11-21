import { getHealthStatus } from "@/lib/health";
import { LLMSummaryPanel } from "@/components/llm-summary";

export const dynamic = "force-dynamic";

const stack = [
  {
    title: "Frontend",
    items: ["Next.js 14 (App Router)", "TypeScript + Tailwind CSS", "Geist font & light-first theme"],
  },
  {
    title: "API / DB",
    items: ["Route Handlers under /api", "Prisma ORM (MongoDB)", "Health endpoint + log ingestion"],
  },
  {
    title: "ML / LLM",
    items: ["Python + scikit-learn scripts", "OpenAI weekly summary planner", "Batch inference helper"],
  },
];

const commands = [
  { label: "Install JS deps", value: "npm install" },
  { label: "Start dev server", value: "npm run dev" },
  { label: "Sync Prisma schema", value: "npm run prisma:push" },
  { label: "Train sample model", value: "npm run ml:train" },
  { label: "Batch inference", value: "npm run ml:batch" },
];

const apis = [
  { method: "GET", path: "/api/health", detail: "Checks Mongo + OpenAI config.", note: "" },
  {
    method: "GET",
    path: "/api/logs?limit=25&level=info",
    detail: "List recent logs (Mongo via Prisma).",
    note: "limit up to 100",
  },
  {
    method: "POST",
    path: "/api/logs",
    detail: "Ingest a log event.",
    note: `{"level":"info","message":"booted","source":"web","payload":{"release":"v0.0.1"}}`,
  },
  {
    method: "POST",
    path: "/api/llm/summary",
    detail: "Weekly summary + plan from stored logs (OpenAI).",
    note: `{"days":7,"limit":50}`,
  },
];

const mlSteps = [
  "Create a Python venv in ./ml: python -m venv ml/.venv && source ml/.venv/bin/activate",
  "Install ML deps: pip install -r ml/requirements.txt",
  "Train & save a baseline: npm run ml:train",
  "Run batch inference: npm run ml:batch -- --input ml/data.csv",
];

const Pill = ({ text }: { text: string }) => (
  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
    {text}
  </span>
);

const Code = ({ text }: { text: string }) => (
  <code className="whitespace-pre-wrap rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs text-slate-50 shadow-sm ring-1 ring-slate-800/70">
    {text}
  </code>
);

export default async function Home() {
  const health = await getHealthStatus();

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-6 py-12 lg:px-10 lg:py-16">
      <header className="space-y-6">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-sky-100 px-3 py-1 text-sm font-semibold text-sky-800 shadow-sm">
            Digital Twin Ops
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
              health.status === "ok"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {health.status === "ok" ? "Ready" : "Needs config"}
          </span>
        </div>
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
            Next.js + Prisma + MongoDB + ML starter
          </h1>
          <p className="max-w-2xl text-lg text-slate-700">
            A cohesive toolkit for digital twin operations: App Router frontend, Prisma-backed APIs,
            Mongo logging, Python scikit-learn workflows, and OpenAI-powered weekly summaries.
          </p>
          <div className="flex flex-wrap gap-2">
            {health.db === "ok" ? <Pill text="MongoDB connected" /> : <Pill text="Mongo needs DATABASE_URL" />}
            {health.openai === "ok" ? <Pill text="OPENAI_API_KEY set" /> : <Pill text="Set OPENAI_API_KEY" />}
            <Pill text="Tailwind ready" />
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {stack.map((block) => (
          <div
            key={block.title}
            className="rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">{block.title}</h3>
              <div className="h-2 w-2 rounded-full bg-sky-400" />
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {block.items.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1 h-2 w-2 rounded-full bg-slate-300" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">API surface</h2>
            <Pill text="App Router route handlers" />
          </div>
          <div className="mt-4 space-y-3">
            {apis.map((api) => (
              <div
                key={api.path + api.method}
                className="flex flex-col gap-1 rounded-xl border border-slate-100 bg-slate-50/70 p-4 shadow-inner"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-md bg-slate-900 px-2 py-1 text-xs font-semibold uppercase text-white">
                    {api.method}
                  </span>
                  <span className="font-mono text-sm text-slate-800">{api.path}</span>
                </div>
                <p className="text-sm text-slate-700">{api.detail}</p>
                {api.note ? <Code text={api.note} /> : null}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Runbook</h2>
              <Pill text=".env example provided" />
            </div>
            <div className="mt-3 space-y-3">
              {commands.map((cmd) => (
                <div key={cmd.label} className="space-y-1 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                  <p className="text-sm font-semibold text-slate-800">{cmd.label}</p>
                  <Code text={cmd.value} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">ML workflow</h2>
              <Pill text="Python + scikit-learn" />
            </div>
            <ol className="mt-3 space-y-2 text-sm text-slate-700">
              {mlSteps.map((step) => (
                <li key={step} className="flex gap-2">
                  <span className="mt-1 h-2 w-2 rounded-full bg-slate-300" />
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white/70 p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Quick API smoke tests</h2>
            <p className="text-sm text-slate-700">
              Use curl or HTTPie after adding .env. Health check works even without Mongo to confirm wiring.
            </p>
          </div>
          <Pill text="server: npm run dev" />
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
            <p className="text-sm font-semibold text-slate-800">Log ingestion</p>
            <Code
              text={`curl -X POST http://localhost:3000/api/logs \\\n  -H "Content-Type: application/json" \\\n  -d '{"level":"info","message":"edge node synced","source":"ingest","payload":{"node":"alpha"}}'`}
            />
          </div>
          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
            <p className="text-sm font-semibold text-slate-800">Weekly summary</p>
            <Code
              text={`curl -X POST http://localhost:3000/api/llm/summary \\\n  -H "Content-Type: application/json" \\\n  -d '{"days":7,"limit":40}'`}
            />
          </div>
        </div>
      </section>

      <LLMSummaryPanel />
    </main>
  );
}
