import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const LENGTH = 32
// Each check takes 32 MB and about a tenth of a second, which makes stolen hashes slow to guess
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const slowHash = promisify(scrypt)

const sameBytes = (a, b) => a.length === b.length && timingSafeEqual(a, b)
const partsOf = (stored) => stored.split('$').slice(1).map((part) => Buffer.from(part, 'base64'))

export function hashPassword(text) {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('base64')}$${scryptSync(text, salt, LENGTH, COST).toString('base64')}`
}

export function matchesPassword(text, stored) {
  const [salt, hash] = partsOf(stored)
  return sameBytes(scryptSync(text, salt, LENGTH, COST), hash)
}

// The same as hashPassword, while other requests go on
export async function hashPasswordAsync(text) {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('base64')}$${(await slowHash(text, salt, LENGTH, COST)).toString('base64')}`
}

// The same check for signing in: other requests go on while it runs
export async function verifyPassword(text, stored) {
  const [salt, hash] = partsOf(stored)
  return sameBytes(await slowHash(text, salt, LENGTH, COST), hash)
}

// Checked when a username doesn't exist, so the answer takes equally long
export const NO_PASSWORD = hashPassword(randomBytes(16).toString('hex'))

export const newToken = () => randomBytes(32).toString('base64url')
export const hashToken = (token) => createHash('sha256').update(token).digest('hex')
export const matchesHash = (token, hash) => sameBytes(Buffer.from(hashToken(token)), Buffer.from(hash))
