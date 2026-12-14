import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

const globalForPrisma = globalThis as unknown as {
  prisma_pg: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const raw = process.env.DATABASE_URL ?? "";
  let connectionString =
    raw.startsWith("postgresql://") || raw.startsWith("postgres://")
      ? raw
      : "postgresql://pannuy:pannuy_local@localhost:5432/pannuy_dev";

  const isSupabase = connectionString.includes("supabase.com");

  // Own the pg pool so Vercel can be told about it. Paused serverless
  // instances can't run the idle timer, so without attachDatabasePool they
  // sit on their connection and exhaust the pooler (EMAXCONNSESSION), which
  // 500s login, search and the homepage.
  const pool = new Pool({
    // Strip sslmode from URL so the ssl config below takes full control
    connectionString: isSupabase
      ? connectionString.replace(/[?&]sslmode=[^&]*/g, "").replace(/[?&]$/, "")
      : connectionString,
    ssl: isSupabase ? { rejectUnauthorized: false } : undefined,
    // Cap at 1 connection per serverless instance. The Supabase session pooler
    // (port 5432) holds one server connection per client session and is capped
    // at pool_size 15. With max:1, up to 15 instances can run concurrently.
    max: 1,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 15_000,
  });
  // Keeps the instance alive just long enough to close idle connections
  // before it is suspended. No-op outside Vercel.
  attachDatabasePool(pool);

  const adapter = new PrismaPg(pool);

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

export const prisma = globalForPrisma.prisma_pg ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma_pg = prisma;
}

export default prisma;
