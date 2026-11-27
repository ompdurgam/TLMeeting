import "server-only";
import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { env } from "@/config/env";

const SQL_MODE = "STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION";

// Kept on globalThis so hot reload in development does not open a new pool each time
const store = globalThis as unknown as { tlPool?: Pool };

function pool(): Pool {
  if (!store.tlPool) {
    const e = env();
    store.tlPool = mysql.createPool({
      host: e.DB_HOST,
      port: e.DB_PORT,
      user: e.DB_USER,
      password: e.DB_PASSWORD,
      database: e.DB_NAME,
      connectionLimit: e.DB_POOL_SIZE,
      charset: "utf8mb4",
      dateStrings: true, // dates stay as YYYY-MM-DD text
      decimalNumbers: true,
      connectTimeout: 5000,
    });
    // XAMPP turns strict mode off: text that is too long would be cut without an error
    store.tlPool.on("connection", (c) => void c.query(`SET SESSION sql_mode = '${SQL_MODE}'`));
  }
  return store.tlPool;
}

/** Anything that can run a statement: the pool, or one connection inside a transaction. */
export type Db = Pick<PoolConnection, "query">;

export async function select<T>(sql: string, params: unknown[] = [], db: Db = pool()): Promise<T[]> {
  const [rows] = await db.query<RowDataPacket[]>(sql, params);
  return rows as T[];
}

export async function selectOne<T>(sql: string, params: unknown[] = [], db: Db = pool()): Promise<T | null> {
  return (await select<T>(sql, params, db))[0] ?? null;
}

export async function execute(sql: string, params: unknown[] = [], db: Db = pool()): Promise<ResultSetHeader> {
  const [result] = await db.query<ResultSetHeader>(sql, params);
  return result;
}

const MAX_ATTEMPTS = 3;
const deadlocked = (e: unknown) => ["ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT"].includes((e as { code?: string })?.code ?? "");

/** Runs every statement in `work` or none of them. Runs it again if MySQL stopped it to break a deadlock. */
export async function transaction<T>(work: (db: Db) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await once(work);
    } catch (e) {
      if (attempt >= MAX_ATTEMPTS || !deadlocked(e)) throw e;
    }
  }
}

async function once<T>(work: (db: Db) => Promise<T>): Promise<T> {
  const c = await pool().getConnection();
  try {
    await c.beginTransaction();
    const result = await work(c);
    await c.commit();
    return result;
  } catch (e) {
    await c.rollback().catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** JSON columns arrive as text from XAMPP's MySQL, and as objects from MySQL 8. */
export const fromJson = <T>(v: unknown): T => (typeof v === "string" ? JSON.parse(v) : v) as T;
