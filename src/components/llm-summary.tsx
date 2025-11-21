"use client";

import { useMemo, useState } from "react";

type SummaryData = {
  summary: string;
  plan: string[];
  followUps?: string[];
};

type SummaryApiResponse = {
  data?: SummaryData;
  used?: {
    logs: number;
    days: number;
    byLevel?: Record<string, number>;
  };
  mock?: boolean;
  warning?: string;
  error?: string;
  details?: unknown;
};

const formatError = (payload: unknown) => {
  if (!payload) return "Unknown error";
  if (typeof payload === "string") return payload;
  if (typeof payload === "object" && "error" in (payload as Record<string, unknown>)) {
    return String((payload as Record<string, unknown>).error);
  }
  return JSON.stringify(payload);
};

export const LLMSummaryPanel = () => {
  const [days, setDays] = useState(7);
  const [limit, setLimit] = useState(40);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<SummaryApiResponse | null>(null);

  const levelBadges = useMemo(() => {
    const levels = response?.used?.byLevel ?? {};
    return Object.entries(levels).map(([level, count]) => (
      <span
        key={level}
        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm"
      >
        {level}: {count}
      </span>
    ));
  }, [response]);

  const fetchSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/llm/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days, limit }),
      });

      const json = (await res.json()) as SummaryApiResponse;
      if (!res.ok || json.error) {
        setError(formatError(json));
        setResponse(null);
        return;
      }
      setResponse(json);
    } catch (err) {
      setError(formatError(String(err)));
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">ログ集計 → LLMサマリ</h2>
          <p className="text-sm text-slate-700">
            指定期間のログを集計し、LLMにプラン生成を依頼します。初期は USE_MOCK_LLM=true でダミー応答。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {response?.mock ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 shadow-sm">
              Mock LLM
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-sm">
              Real LLM
            </span>
          )}
          {response?.used ? (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm">
              {response.used.logs} logs / {response.used.days} days
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 shadow-inner">
            <span>Days</span>
            <input
              type="number"
              min={1}
              max={30}
              value={days}
              onChange={(e) => setDays(Number.parseInt(e.target.value, 10))}
              className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900"
            />
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 shadow-inner">
            <span>Limit</span>
            <input
              type="number"
              min={1}
              max={200}
              value={limit}
              onChange={(e) => setLimit(Number.parseInt(e.target.value, 10))}
              className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={fetchSummary}
          disabled={loading}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:translate-y-0 disabled:opacity-70"
        >
          {loading ? "集計中..." : "サマリを生成"}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      {response?.warning ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {response.warning}
        </div>
      ) : null}

      <div className="mt-4 space-y-4">
        <div className="flex flex-wrap gap-2">{levelBadges}</div>

        {response?.data ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Summary</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{response.data.summary}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Plan</p>
              <ul className="mt-1 space-y-1 text-sm text-slate-900">
                {response.data.plan.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-slate-300" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            {response.data.followUps ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Follow ups</p>
                <ul className="mt-1 space-y-1 text-sm text-slate-900">
                  {response.data.followUps.map((item, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="mt-1 h-2 w-2 rounded-full bg-slate-300" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-600">
            期間と上限を指定して「サマリを生成」を押してください。
          </div>
        )}
      </div>
    </div>
  );
};
