// Starts the UIMS server. Settings come from the environment:
//   DATABASE_URL   PostgreSQL address. Without it, a small local database with the demo people is used.
//   PORT, HOST     where to listen (4000 on this computer only)
//   PROXY_KEY_HASH SHA-256 of the Cloudflare website's PROXY_KEY; requests without that key are refused
import { mkdir } from 'node:fs/promises'
import { createApp } from './app.js'
import { openDatabase } from './db.js'

const { DATABASE_URL, PROXY_KEY_HASH, PORT = 4000, HOST = '127.0.0.1', NODE_ENV } = process.env
const production = NODE_ENV === 'production'
if (production && !(DATABASE_URL && PROXY_KEY_HASH)) {
  console.error('DATABASE_URL and PROXY_KEY_HASH must be set.')
  process.exit(1)
}

const LOCAL_FOLDER = '.uims-database'
if (!DATABASE_URL) await mkdir(LOCAL_FOLDER, { recursive: true })
const db = await openDatabase({ url: DATABASE_URL, folder: LOCAL_FOLDER })
if (!DATABASE_URL) {
  const { addDemoRecords } = await import('./demoRecords.js')
  await addDemoRecords(db)
}

const server = createApp(db, { secure: production, proxyKeyHash: PROXY_KEY_HASH, log: (event) => console.log(JSON.stringify(event)) }).listen(PORT, HOST, (error) => {
  if (error) throw error
  console.log(`UIMS server ready on http://${HOST}:${PORT} (${DATABASE_URL ? 'PostgreSQL' : 'local demo database'})`)
})

// Finish what is running before stopping
let stopping = false
const stop = () => {
  if (stopping) return
  stopping = true
  server.close(async () => { await db.close(); process.exit(0) })
  setTimeout(() => process.exit(0), 5000).unref()
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
