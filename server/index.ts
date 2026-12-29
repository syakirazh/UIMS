import { mkdir } from 'node:fs/promises'
import { createApp } from './app.js'
import { openDatabase } from './db.js'
import { fixtureVcProvider } from './vcAuth.js'

const { DATABASE_URL, PROXY_KEY_HASH, PORT = '4000', HOST = '127.0.0.1', NODE_ENV } = process.env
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

const port = Number(PORT)
const server = createApp(db, {
  secure: production,
  proxyKeyHash: PROXY_KEY_HASH,
  ...(process.env.VC_PROVIDER === 'fixture' ? { vcProvider: fixtureVcProvider } : {}),
  log: (event: unknown) => console.log(JSON.stringify(event)),
}).listen(port, HOST, (error?: Error) => {
  if (error) throw error
  console.log(`UIMS server ready on http://${HOST}:${port} (${DATABASE_URL ? 'PostgreSQL' : 'local demo database'})`)
})

let stopping = false
const stop = () => {
  if (stopping) return
  stopping = true
  server.close(async () => {
    await db.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(0), 5000).unref()
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
