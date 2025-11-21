import { NextRequest, NextResponse } from "next/server";
import { LogLevel } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const MAX_LIMIT = 100;

const logSchema = z.object({
  level: z.nativeEnum(LogLevel),
  message: z.string().min(1, "message is required"),
  source: z.string().max(120).optional(),
  payload: z
    .union([z.record(z.any()), z.array(z.any())])
    .optional()
    .transform((value) => value ?? null),
});

const isLogLevel = (value: string): value is LogLevel =>
  Object.values(LogLevel).includes(value as LogLevel);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limitParam = Number.parseInt(searchParams.get("limit") ?? "25", 10);
  const limit = Number.isNaN(limitParam)
    ? 25
    : Math.min(Math.max(limitParam, 1), MAX_LIMIT);
  const levelParam = searchParams.get("level");
  const where = levelParam && isLogLevel(levelParam) ? { level: levelParam } : undefined;

  const logs = await prisma.log.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json({ data: logs });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);

  if (!body) {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = logSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation error.", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const log = await prisma.log.create({
    data: parsed.data,
  });

  return NextResponse.json({ data: log }, { status: 201 });
}
