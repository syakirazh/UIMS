// Jobs done on the server itself, not through the website:
//   npx tsx server/manage.ts create-admin <username> <email> "<full name>"
//   npx tsx server/manage.ts reset-password <username>
//   npx tsx server/manage.ts add-companies
// Passwords are typed when asked, so they never end up in the command history.
import { pathToFileURL } from 'node:url'
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { ROLES } from '../shared/constants.js'
import { sampleCompanies } from '../shared/sampleCompanies.js'
import { uid } from '../shared/workflow.js'
import { openDatabase } from './db.js'
import { hashPassword } from './passwords.js'
import { loadRecords, lockRecords, saveRecords } from './records.js'

const MIN_ADMIN_PASSWORD = 10

const checkPassword = (password) => {
  if (password.length < MIN_ADMIN_PASSWORD) throw new Error(`Use at least ${MIN_ADMIN_PASSWORD} characters.`)
  return hashPassword(password)
}

const edit = (db, change) => db.transaction(async (tx) => {
  await lockRecords(tx)
  const data = await loadRecords(tx)
  const after = change(data)
  await saveRecords(tx, data, after)
})

export const createAdmin = (db, { username, email, name }, password) => edit(db, (data) => {
  if (!username || !name || !/^\S+@\S+\.\S+$/.test(email || '')) throw new Error('Give a username, an email and a full name.')
  const user = { user_id: uid('u'), username, password: checkPassword(password), email, role: ROLES.ADMIN, name }
  return { ...data, users: [...data.users, user], administrators: [...data.administrators, { admin_id: uid('adm'), user_id: user.user_id }] }
})

export const resetPassword = (db, username, password) => db.transaction(async (tx) => {
  const changed = await tx.query('update users set password = $1 where lower(username) = lower($2) returning user_id', [checkPassword(password), username])
  if (!changed.length) throw new Error(`There is no account called ${username}.`)
  await tx.query('delete from sessions where user_id = $1', [changed[0].user_id])
})

// Their sample star counts stay behind: here, ratings come from real students only
export const addCompanies = (db) => edit(db, (data) => {
  const names = new Set(data.companies.map((c) => c.company_name.toLowerCase()))
  const missing = sampleCompanies.filter((c) => !names.has(c.company_name.toLowerCase()))
    .map((c) => ({ ...c, company_id: uid('c'), registered_by: null, rating_breakdown: [0, 0, 0, 0, 0] }))
  return { ...data, companies: [...data.companies, ...missing] }
})

function askPassword(question) {
  return new Promise((resolve) => {
    const silent = new Writable({ write: (chunk, encoding, done) => done() })
    const input = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY })
    process.stdout.write(question)
    input.question('', (answer) => { input.close(); process.stdout.write('\n'); resolve(answer) })
  })
}

async function newPassword() {
  const password = await askPassword('New password (it stays hidden while you type): ')
  if (process.stdin.isTTY && await askPassword('Type it again: ') !== password) throw new Error('The two passwords are different.')
  return password
}

const COMMANDS = {
  'create-admin': async (db, [username, email, name]) => createAdmin(db, { username, email, name }, await newPassword()),
  'reset-password': async (db, [username]) => resetPassword(db, username, await newPassword()),
  'add-companies': addCompanies,
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name, ...args] = process.argv.slice(2)
  if (!COMMANDS[name] || !process.env.DATABASE_URL) {
    console.error(COMMANDS[name] ? 'DATABASE_URL is not set.' : `Commands: ${Object.keys(COMMANDS).join(', ')}`)
    process.exit(1)
  }
  const db = await openDatabase({ url: process.env.DATABASE_URL })
  try {
    await COMMANDS[name](db, args)
    console.log('Done.')
  } catch (error) {
    console.error(error.code === '23505' ? 'That username or email is already used.' : error.message)
    process.exitCode = 1
  } finally {
    await db.close()
  }
}
