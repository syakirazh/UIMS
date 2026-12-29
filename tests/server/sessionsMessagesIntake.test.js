// @vitest-environment node
// Tests for active session devices, coordinator/supervisor chat, and intake sessions (LI cohorts)
import { describe, expect, it } from 'vitest'
import { createAdmin } from '../../server/manage.js'
import { startServer } from './start.js'

const server = startServer()

describe('session devices API', () => {
  it('lists active sessions without exposing token_hash and lets a user revoke other devices only', async () => {
    const a1 = server.browser()
    const a2 = server.browser()
    const other = server.browser()

    expect((await a1.login('I21200001')).ok).toBe(true) // aisyah browser 1
    expect((await a2.login('I21200001')).ok).toBe(true) // aisyah browser 2
    expect((await other.login('I21200022')).ok).toBe(true) // arjun

    const listRes = await a1.request('/sessions')
    expect(listRes.result.ok).toBe(true)
    expect(listRes.sessions.length).toBe(2)
    expect(listRes.sessions.some((s) => s.current)).toBe(true)
    expect(listRes.sessions.every((s) => !('token_hash' in s))).toBe(true)

    // Another user cannot revoke aisyah's session
    const targetId = listRes.sessions.find((s) => !s.current).id
    const crossRevoke = await other.request('/sessions/revoke', { body: { id: targetId } })
    expect(crossRevoke.result.ok).toBe(false)

    // Aisyah revokes her other browser cleanly
    const revokeOthers = await a1.request('/sessions/revoke-others', { body: {} })
    expect(revokeOthers.result.ok).toBe(true)
    expect((await a2.state()).userId).toBeNull()
    expect((await a1.state()).userId).not.toBeNull()
  })
})

describe('messages API authorization and threads', () => {
  it('allows student to chat with coordinator and assigned supervisor, blocking unassigned staff', async () => {
    const student = server.browser()
    const assignedSv = server.browser()
    const unassignedSv = server.browser()
    const coordinator = server.browser()

    expect((await student.login('I21200001')).ok).toBe(true) // aisyah (supervised by farah 0002)
    expect((await assignedSv.login('0002')).ok).toBe(true) // farah
    expect((await unassignedSv.login('0001')).ok).toBe(true) // rahman (NOT aisyah's supervisor)
    expect((await coordinator.login('admin')).ok).toBe(true)

    const studentState = await student.state()
    const studentUserId = studentState.userId

    // Student sees coordinator + assigned supervisor contacts
    const contactsRes = await student.request('/messages')
    expect(contactsRes.result.ok).toBe(true)
    expect(contactsRes.contacts.some((c) => c.role === 'administrator')).toBe(true)
    const svContact = contactsRes.contacts.find((c) => c.role === 'staff')
    expect(svContact).toBeTruthy()

    // Student messages assigned supervisor
    const sendToSv = await student.request('/messages', {
      body: { body: 'Hello supervisor', peerUserId: svContact.user_id },
    })
    expect(sendToSv.result.ok).toBe(true)

    // Unassigned supervisor cannot send to or mark read for aisyah
    const badSend = await unassignedSv.request('/messages', {
      body: { body: 'Should be blocked', studentUserId },
    })
    expect(badSend.result.ok).toBe(false)

    const badRead = await unassignedSv.request('/messages/read', {
      body: { studentUserId },
    })
    expect(badRead.result.ok).toBe(false)

    // Assigned supervisor can read and reply
    const svThread = await assignedSv.request(`/messages?studentUserId=${encodeURIComponent(studentUserId)}`)
    expect(svThread.result.ok).toBe(true)
    expect(svThread.messages.some((m) => m.body === 'Hello supervisor')).toBe(true)

    const okRead = await assignedSv.request('/messages/read', {
      body: { studentUserId, peerUserId: svContact.user_id },
    })
    expect(okRead.result.ok).toBe(true)

    // Student messages coordinator separately
    const adminContact = contactsRes.contacts.find((c) => c.role === 'administrator')
    const sendToAdmin = await student.request('/messages', {
      body: { body: 'Hello coordinator', peerUserId: adminContact.user_id },
    })
    expect(sendToAdmin.result.ok).toBe(true)

    const coordThread = await coordinator.request(`/messages?studentUserId=${encodeURIComponent(studentUserId)}`)
    expect(coordThread.messages.some((m) => m.body === 'Hello coordinator')).toBe(true)
    expect(coordThread.messages.some((m) => m.body === 'Hello supervisor')).toBe(false)
  })

  it('keeps a message to any administrator in the shared coordinator inbox', async () => {
    await createAdmin(server.db, { username: 'second', email: 'second@usas.edu.my', name: 'Second Admin' }, 'a long password')
    const secondId = (await server.db.query("select user_id from users where username = 'second'"))[0].user_id
    const second = server.browser()
    expect((await second.login('second', 'a long password')).ok).toBe(true)
    const [student, coordinator] = [await server.signedIn('aisyah'), await server.signedIn('admin')]
    expect((await student.request('/messages', { body: { body: 'Hello admin team', peerUserId: secondId } })).result.ok).toBe(true)
    const studentThread = await student.request('/messages')
    expect(studentThread.messages.some((m) => m.body === 'Hello admin team')).toBe(true)
    const studentUserId = (await student.state()).userId
    for (const admin of [second, coordinator]) {
      const thread = await admin.request(`/messages?studentUserId=${encodeURIComponent(studentUserId)}`)
      expect(thread.messages.some((m) => m.body === 'Hello admin team')).toBe(true)
    }
  })
})

describe('intake sessions API', () => {
  it('restricts creating and activating LI intake sessions to administrators only', async () => {
    const student = server.browser()
    const admin = server.browser()

    expect((await student.login('I21200001')).ok).toBe(true)
    expect((await admin.login('admin')).ok).toBe(true)

    const blockedCreate = await student.request('/intake-sessions', {
      body: { label: '2027/2028 Sem 1', start_date: '2027-03-01', end_date: '2027-08-31' },
    })
    expect(blockedCreate.result.ok).toBe(false)

    const created = await admin.request('/intake-sessions', {
      body: { label: '2027/2028 Sem 1', start_date: '2027-03-01', end_date: '2027-08-31', is_active: true },
    })
    expect(created.result.ok).toBe(true)
    const added = created.sessions.find((s) => s.label === '2027/2028 Sem 1')
    expect(added?.is_active).toBe(true)

    const listAsStudent = await student.request('/intake-sessions')
    expect(listAsStudent.result.ok).toBe(true)
    expect(listAsStudent.sessions.some((s) => s.label === '2027/2028 Sem 1')).toBe(true)
  })
})
