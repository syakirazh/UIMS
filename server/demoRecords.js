// Puts the demo people and records into an empty database, for developing and testing only
import { initialData } from '../src/data/mockData.js'
import { hashPassword } from './passwords.js'
import { loadRecords, saveRecords } from './records.js'

export const addDemoRecords = (db) => db.transaction(async (tx) => {
  const data = await loadRecords(tx)
  if (data.users.length) return false
  const password = hashPassword(initialData.users[0].password) // they all share one
  await saveRecords(tx, data, { ...initialData, users: initialData.users.map((u) => ({ ...u, password })) })
  return true
})
