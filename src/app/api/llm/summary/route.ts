import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { getOpenAIClient } from "@/lib/openai";

const requestSchema = z
  .object({
    days: z.number().int().positive().max(30).default(7),
    limit: z.number().int().positive().max(200).default(50),
  })
  .default({
    days: 7,
    limit: 50,
  });

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const parsed = requestSchema.safeParse(body ?? {});
  const useMock = process.env.USE_MOCK_LLM === "true";

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation error.", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { days, limit } = parsed.data;

  const since = new Date();
  since.setDate(since.getDate() - days);

  let logs: Awaited<ReturnType<typeof prisma.log.findMany>> = [];
  let dbWarning: string | null = null;

  if (!process.env.DATABASE_URL) {
    dbWarning = "DATABASE_URL is not configured. Returning empty log set.";
  } else {
    try {
      logs = await prisma.log.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        take: limit,
      });
    } catch (error) {
      dbWarning = `Failed to read logs: ${(error as Error).message}`;
    }
  }

  const byLevel = Object.fromEntries(
    Object.values(LogLevel).map((level) => [
      level,
      logs.filter((log) => log.level === level).length,
    ]),
  );

  const used = { logs: logs.length, days, byLevel };

  if (useMock) {
    const mock = {
      summary:
        logs.length === 0
          ? "ログがありません。まずは /api/logs にイベントを送信してください。"
          : `過去${days}日で${logs.length}件のイベントを観測。info:${byLevel.info} warn:${byLevel.warn} error:${byLevel.error}。安定していますがエラーが少数あります。`,
      plan: [
        "ログ基盤の疎通確認を続ける（モックLLM運用中）。",
        "実運用前に OPENAI_API_KEY を設定し USE_MOCK_LLM を false に変更。",
        "ログスキーマの拡張とメトリクス可視化を検討。",
      ],
      followUps: ["本番移行手順のチェックリストを作成", "LLMレスポンスをUIで確認"],
    };
    return NextResponse.json({ data: mock, used, mock: true, warning: dbWarning ?? undefined });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "DATABASE_URL is not configured." }, { status: 500 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const condensedLogs =
    logs.length === 0
      ? "No logs available yet."
      : logs
          .map(
            (log) =>
              `[${log.level}] ${log.source ?? "app"} - ${log.message} (payload: ${
                log.payload ? JSON.stringify(log.payload).slice(0, 240) : "none"
              })`,
          )
          .join("\n");

  const openai = getOpenAIClient();

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    messages: [
      {
        role: "system",
        content:
          "You are an operations co-pilot for a digital twin platform. Summarize activity and propose a concise weekly plan.",
      },
      {
        role: "user",
        content: `Logs from the last ${days} days (max ${limit} entries):\n${condensedLogs}\nReturn strict JSON with { "summary": string, "plan": string[], "followUps"?: string[] }.`,
      },
    ],
  });

  const rawContent = completion.choices[0]?.message?.content ?? "";
  const messageContent = Array.isArray(rawContent)
    ? rawContent
        .map((part) => {
          if (typeof part === "string") return part;
          if ("text" in part && part.text) return part.text;
          return "";
        })
        .join("")
    : rawContent;

  try {
    const parsedContent = JSON.parse(messageContent);
    return NextResponse.json({ data: parsedContent, used });
  } catch {
    return NextResponse.json(
      {
        data: {
          summary: messageContent,
          plan: [],
        },
        used,
        warning: "OpenAI response was not valid JSON; returning raw content.",
      },
    );
  }
}
