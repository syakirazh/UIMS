// The database connection. PostgreSQL when DATABASE_URL is set; otherwise PGlite, a small
// PostgreSQL that runs inside Node, so developing and testing need nothing installed.
import { readFile } from 'node:fs/promises'

const schema = () => readFile(new URL('./schema.sql', import.meta.url), 'utf8')

// Both kinds become { query(sql, values), transaction(run), close() }. `query` returns rows.
export async function openDatabase({ url, folder } = {}) {
  const db = url ? await openPostgres(url) : await openPglite(folder)
  await db.setup(await schema())
  return db
}

async function openPostgres(url) {
  const { default: pg } = await import('pg')
  const pool = new pg.Pool({
    connectionString: url,
    max: 10,
    // Nothing may hold up the others for long
    connectionTimeoutMillis: 10_000, statement_timeout: 15_000, lock_timeout: 10_000, idle_in_transaction_session_timeout: 15_000,
  })
  pool.on('error', (error) => console.error('Database connection lost:', error.message))
  const rows = (client) => async (sql, values) => (await client.query(sql, values)).rows
  return {
    setup: (sql) => pool.query(sql),
    query: rows(pool),
    async transaction(run) {
      const client = await pool.connect()
      try {
        await client.query('begin')
        const result = await run({ query: rows(client) })
        await client.query('commit')
        client.release()
        return result
      } catch (error) {
        const failed = await client.query('rollback').then(() => null, (e) => e)
        client.release(failed)
        throw error
      }
    },
    close: () => pool.end(),
  }
}

async function openPglite(folder) {
  const { PGlite } = await import('@electric-sql/pglite')
  const lite = await PGlite.create(folder)
  const rows = (client) => async (sql, values) => (await client.query(sql, values)).rows
  return {
    setup: (sql) => lite.exec(sql),
    query: rows(lite),
    transaction: (run) => lite.transaction((tx) => run({ query: rows(tx) })),
    close: () => lite.close(),
  }
}
