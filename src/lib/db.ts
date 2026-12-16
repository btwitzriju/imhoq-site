import mysql from "mysql2/promise";

const g = globalThis as unknown as { pool?: mysql.Pool };
export const pool =
  g.pool ??
  mysql.createPool({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 5,
    charset: "utf8mb4",
    timezone: "Z",
  });
if (process.env.NODE_ENV !== "production") g.pool = pool;

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.query(sql, params);
  return rows as unknown as T[];
}
export async function run(sql: string, params: unknown[] = []) {
  const [res] = await pool.query(sql, params);
  return res as mysql.ResultSetHeader;
}
