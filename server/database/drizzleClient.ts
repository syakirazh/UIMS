// Drizzle is attached to the same connection the raw SQL helpers use.
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import * as schema from './schema.js'

export { schema }

export function attachDrizzleToPool(pool: any) {
  return drizzlePg(pool, { schema })
}

export function attachDrizzleToPglite(lite: any) {
  return drizzlePglite(lite, { schema })
}
