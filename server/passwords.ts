import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const LENGTH = 32
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const slowHash = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: typeof COST,
) => Promise<Buffer>

const sameBytes = (a: Buffer, b: Buffer): boolean => a.length === b.length && timingSafeEqual(a, b)
const partsOf = (stored: string): Buffer[] => stored.split('$').slice(1).map((part) => Buffer.from(part, 'base64'))

export function hashPassword(text: string): string {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('base64')}$${scryptSync(text, salt, LENGTH, COST).toString('base64')}`
}

export const VC_MANAGED_PREFIX = 'scrypt$vc-only$'
export const NO_PASSWORD = `${VC_MANAGED_PREFIX}${randomBytes(24).toString('base64')}`
export const isVcManagedPassword = (stored: string): boolean => String(stored ?? '').startsWith(VC_MANAGED_PREFIX)

// Valid-shaped hash that no password matches, so a missing account costs the same scrypt work as a wrong password
export const NO_MATCH_PASSWORD = `scrypt$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(32).toString('base64')}`

export function matchesPassword(text: string, stored: string): boolean {
  if (isVcManagedPassword(stored)) return false
  const [salt, hash] = partsOf(stored)
  return sameBytes(scryptSync(text, salt, LENGTH, COST), hash)
}

export async function hashPasswordAsync(text: string): Promise<string> {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('base64')}$${(await slowHash(text, salt, LENGTH, COST)).toString('base64')}`
}

export async function verifyPassword(text: string, stored: string): Promise<boolean> {
  if (isVcManagedPassword(stored)) return false
  const [salt, hash] = partsOf(stored)
  return sameBytes(await slowHash(text, salt, LENGTH, COST), hash)
}

// VC_MANAGED_PREFIX marks accounts that authenticate only through Virtual Campus.

export const newToken = (): string => randomBytes(32).toString('base64url')
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex')
export const matchesHash = (token: string, hash: string): boolean => sameBytes(Buffer.from(hashToken(token)), Buffer.from(hash))
