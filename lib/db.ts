import { Pool, type PoolConfig, type QueryResult, type QueryResultRow } from "pg";

const DEFAULT_DATABASE_URL =
  "postgresql://video_calling_user:video_calling_password@localhost:5432/video_calling";

declare global {
  var __videoCallingPool: Pool | undefined;
  var __videoCallingPoolShutdownHooksRegistered: boolean | undefined;
}

function getDatabaseUrl(): string {
  const value = process.env.DATABASE_URL;
  if (value) {
    return value;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production.");
  }

  return DEFAULT_DATABASE_URL;
}

function createPoolConfig(): PoolConfig {
  return {
    connectionString: getDatabaseUrl(),
    max: Number(process.env.PG_POOL_MAX ?? "20"),
    idleTimeoutMillis: Number(process.env.PG_IDLE_TIMEOUT_MS ?? "30000"),
    connectionTimeoutMillis: Number(process.env.PG_CONNECTION_TIMEOUT_MS ?? "10000"),
    allowExitOnIdle: false,
  };
}

function registerShutdownHooks(pool: Pool): void {
  if (globalThis.__videoCallingPoolShutdownHooksRegistered) {
    return;
  }

  globalThis.__videoCallingPoolShutdownHooksRegistered = true;

  let isShuttingDown = false;

  const closePool = async (reason: string) => {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;

    try {
      await pool.end();
      console.info(`[db] PostgreSQL pool closed gracefully (${reason}).`);
    } catch (error) {
      console.error(`[db] PostgreSQL pool close failed (${reason}).`, error);
    }
  };

  process.once("SIGINT", () => {
    void closePool("SIGINT");
  });

  process.once("SIGTERM", () => {
    void closePool("SIGTERM");
  });

  process.once("beforeExit", () => {
    void closePool("beforeExit");
  });
}

function getPool(): Pool {
  if (!globalThis.__videoCallingPool) {
    globalThis.__videoCallingPool = new Pool(createPoolConfig());
    registerShutdownHooks(globalThis.__videoCallingPool);
  }

  return globalThis.__videoCallingPool;
}

export async function dbQuery<T extends QueryResultRow>(
  queryText: string,
  values: unknown[] = [],
): Promise<QueryResult<T>> {
  return getPool().query<T>(queryText, values);
}

export async function closeDatabasePool(): Promise<void> {
  if (!globalThis.__videoCallingPool) {
    return;
  }

  const pool = globalThis.__videoCallingPool;
  globalThis.__videoCallingPool = undefined;
  globalThis.__videoCallingPoolShutdownHooksRegistered = false;

  await pool.end();
}
