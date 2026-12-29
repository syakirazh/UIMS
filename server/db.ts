// The database connection. PostgreSQL when DATABASE_URL is set; otherwise PGlite.
import { readFile } from 'node:fs/promises'
import { attachDrizzleToPool, attachDrizzleToPglite } from './database/drizzleClient.js'

export type DbRow = Record<string, any>

export interface DbClient {
  query: (sql: string, values?: unknown[]) => Promise<DbRow[]>
}

export interface Database extends DbClient {
  drizzle: any
  setup: (sql: string) => Promise<unknown>
  transaction: <T>(run: (tx: DbClient) => Promise<T>) => Promise<T>
  close: () => Promise<unknown>
}

const schema = (): Promise<string> => readFile(new URL('./schema.sql', import.meta.url), 'utf8')

export async function openDatabase({ url, folder }: { url?: string; folder?: string } = {}): Promise<Database> {
  const db = url ? await openPostgres(url) : await openPglite(folder)
  await db.setup(await schema())
  return db
}

async function openPostgres(url: string): Promise<Database> {
  const { default: pg } = await import('pg')
  const pool = new pg.Pool({
    connectionString: url,
    max: 10,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
    lock_timeout: 10_000,
    idle_in_transaction_session_timeout: 15_000,
  })
  pool.on('error', (error) => console.error('Database connection lost:', error.message))
  const rows = (client: { query: (sql: string, values?: unknown[]) => Promise<{ rows: DbRow[] }> }) =>
    async (sql: string, values?: unknown[]): Promise<DbRow[]> => (await client.query(sql, values)).rows
  return {
    drizzle: attachDrizzleToPool(pool),
    setup: (sql) => pool.query(sql),
    query: rows(pool),
    async transaction<T>(run: (tx: DbClient) => Promise<T>): Promise<T> {
      const client = await pool.connect()
      try {
        await client.query('begin')
        const result = await run({ query: rows(client) })
        await client.query('commit')
        client.release()
        return result
      } catch (error) {
        const failed = await client.query('rollback').then(() => null, (e: Error) => e)
        client.release(failed ?? undefined)
        throw error
      }
    },
    close: () => pool.end(),
  }
}

async function openPglite(folder?: string): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite')
  const lite = await PGlite.create(folder)
  const rows = (client: { query: (sql: string, values?: unknown[]) => Promise<{ rows: DbRow[] }> }) =>
    async (sql: string, values?: unknown[]): Promise<DbRow[]> => (await client.query(sql, values)).rows
  return {
    drizzle: attachDrizzleToPglite(lite),
    setup: (sql) => lite.exec(sql),
    query: rows(lite),
    transaction: <T>(run: (tx: DbClient) => Promise<T>): Promise<T> =>
      lite.transaction((tx: any) => run({ query: rows(tx) })),
    close: () => lite.close(),
  }
}
