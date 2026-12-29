import type { DbClient } from './db.js'

export interface AuditLogEntry {
  actorUserId: string | null
  action: string
  targetType: string
  targetId?: string | null
  summary?: string
  clientIp?: string | null
}

// Append-only audit entry. Never put passwords, session tokens, IC numbers or request bodies in `summary`.
export async function recordAuditLog(db: DbClient, entry: AuditLogEntry): Promise<void> {
  await db.query(
    `insert into audit_logs (actor_user_id, action, target_type, target_id, summary, client_ip)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      entry.actorUserId,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      (entry.summary ?? '').slice(0, 500),
      entry.clientIp ?? null,
    ],
  )
}

// Ends all sessions for the user ("log out from all devices")
export async function revokeAllUserSessions(db: DbClient, userId: string): Promise<number> {
  const deleted = await db.query(
    `delete from sessions where user_id = $1 returning token_hash`,
    [userId],
  )
  return deleted.length
}

// Unparseable timestamps count as expired
export function isSessionIdleExpired(lastActiveAt: string | Date, idleTimeoutMinutes: number): boolean {
  const lastActiveMs = new Date(lastActiveAt).getTime()
  if (Number.isNaN(lastActiveMs)) return true
  return Date.now() - lastActiveMs > idleTimeoutMinutes * 60_000
}
