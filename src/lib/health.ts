import { prisma } from "./prisma";

export type HealthStatus = {
  status: "ok" | "degraded";
  db: "ok" | "error" | "not_configured";
  openai: "ok" | "missing";
};

export const getHealthStatus = async (): Promise<HealthStatus> => {
  const status: HealthStatus = {
    status: "degraded",
    db: "not_configured",
    openai: process.env.OPENAI_API_KEY ? "ok" : "missing",
  };

  if (!process.env.DATABASE_URL) {
    return status;
  }

  try {
    await prisma.$runCommandRaw({ ping: 1 });
    status.db = "ok";
  } catch (error) {
    console.error("Database health check failed", error);
    status.db = "error";
  }

  status.status = status.db === "ok" && status.openai === "ok" ? "ok" : "degraded";
  return status;
};
