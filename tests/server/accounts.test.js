// @vitest-environment node
// Signing in, sessions, registration and account management, over real requests
import { describe, expect, it } from 'vitest'
import { malaysianDate } from '../../server/app.js'
import { addCompanies, createAdmin, resetPassword } from '../../server/manage.js'
import { startServer } from './start.js'

const server = startServer()

const registration = {
  name: 'Ali Bin Abu', username: 'ali', password: 'intern-2030', email: 'ali@student.usas.edu.my',
  matrix_no: 'i26200009', course: 'BSc Computer Science', cgpa: '3.5', phone: '012',
}
const staffForm = { name: 'Puan Lina', username: 'lina', password: 'intern-2030', email: 'lina@usas.edu.my', staff_no: '0101', department: 'Faculty of Business & Management', title: '' }
const register = (browser, changes) => browser.request('/register', { body: { ...registration, ...changes } })

describe('signing in', () => {
  it('gives the same answer for a wrong name and a wrong password', async () => {
    const browser = server.browser()
    const [name, password] = [await browser.login('nobody'), await browser.login('aisyah', 'wrong')]
    expect(name).toEqual({ ok: false, error: 'Wrong matrix/staff number or password.' })
    expect(password).toEqual(name)
    expect((await browser.state()).userId).toBeNull()
  })

  it('takes a matrix number for students, a staff number for lecturers and a username only for administrators', async () => {
    const tries = async (id) => (await server.browser().request('/login', { body: { id, password: 'uims2026' } })).result.ok
    expect(await tries('I21200001')).toBe(true) // aisyah
    expect(await tries('0002')).toBe(true) // farah
    expect(await tries('admin')).toBe(true)
    expect(await tries('aisyah')).toBe(false)
    expect(await tries('farah')).toBe(false)
    expect(await tries('aisyah@student.usas.edu.my')).toBe(false)
  })

  it('keeps the person signed in with a cookie scripts cannot read', async () => {
    const browser = server.browser()
    expect((await browser.login(' i21200001 ')).ok).toBe(true)
    expect(browser.setCookie).toMatch(/HttpOnly/)
    expect(browser.setCookie).toMatch(/SameSite=Strict/)
    expect((await browser.state()).userId).toBe('u1')
  })

  it('ends the session on the server when signing out', async () => {
    const browser = await server.signedIn('aisyah')
    const { cookie } = browser
    await browser.request('/logout', { body: {} })
    browser.cookie = cookie // someone kept a copy
    expect((await browser.state()).userId).toBeNull()
  })

  it('refuses an expired or invented session', async () => {
    const browser = await server.signedIn('aisyah')
    await server.db.query("update sessions set expires_at = now() - interval '1 minute'")
    expect((await browser.state()).userId).toBeNull()
    browser.cookie = 'uims_session=invented'
    expect((await browser.state()).userId).toBeNull()
    expect((await browser.request('/actions/markNotificationsRead', { body: { args: [[]] } })).status).toBe(401)
  })

  it('stops password guessing, without locking out other people', async () => {
    const browser = server.browser()
    for (let i = 0; i < 10; i += 1) await browser.login('aisyah', `guess${i}`)
    expect((await browser.login('aisyah')).error).toMatch(/Too many attempts/)
    expect((await browser.login('rahman')).ok).toBe(true)
  })

  it('never stores a password or session as it is', async () => {
    const browser = await server.signedIn('aisyah')
    await register(server.browser())
    const users = await server.db.query('select password from users')
    expect(users.every((u) => u.password.startsWith('scrypt$'))).toBe(true)
    const [session] = await server.db.query('select token_hash from sessions')
    expect(browser.cookie).not.toContain(session.token_hash)
  })
})

describe('requests from elsewhere', () => {
  it('ignores a change another website tries to send', async () => {
    const browser = await server.signedIn('aisyah')
    const { status } = await browser.request('/actions/markNotificationsRead', { body: { args: [[]] }, headers: { 'X-UIMS': '' } })
    expect(status).toBe(403)
  })

  it('answers broken requests without breaking', async () => {
    const browser = await server.signedIn('admin')
    expect((await browser.request('/login', { body: '{broken' })).status).toBe(400)
    expect((await browser.request('/actions/doesNotExist', { body: {} })).status).toBe(404)
    expect((await browser.request('/actions/constructor', { body: {} })).status).toBe(404)
    expect((await browser.run('saveCompany')).ok).toBe(false)
    expect((await browser.run('saveCompany', { company_name: { a: 1 } })).ok).toBe(false)
    expect((await browser.request('/nothing')).status).toBe(404)
  })
})

describe('registration', () => {
  it('creates a student and signs them in', async () => {
    const browser = server.browser()
    const { result, state } = await register(browser)
    expect(result).toEqual({ ok: true, user: { name: 'Ali Bin Abu' } })
    expect(state.data.users.find((u) => u.user_id === state.userId).username).toBe('I26200009')
    expect(state.data.students).toEqual([expect.objectContaining({ matrix_no: 'I26200009', cgpa: 3.5, supervisor_id: null, resume: null })])
    expect((await browser.state()).userId).toBe(state.userId)
  })

  it.each([
    ['email', { email: 'ali@gmail.com' }],
    ['email', { email: 'AISYAH@student.usas.edu.my' }],
    ['matrix_no', { matrix_no: '123' }],
    ['matrix_no', { matrix_no: 'USAS2026001' }],
    ['matrix_no', { matrix_no: 'I21200001' }],
    ['password', { password: 'short' }],
    ['cgpa', { cgpa: '5' }],
    ['course', { course: 'Anything' }],
    ['course', { course: 'BSc Data Science' }],
  ])('refuses a wrong %s', async (field, changes) => {
    const { result } = await register(server.browser(), changes)
    expect(result).toMatchObject({ ok: false, field })
  })

  it('cannot be used to become staff or choose a supervisor', async () => {
    const { state } = await register(server.browser(), { role: 'administrator', supervisor_id: 'stf1', resume: { status: 'approved' } })
    expect(state.data.users[0].role).toBe('student')
    expect(state.data.students[0]).toMatchObject({ supervisor_id: null, resume: null })
  })

  it('gives one of two people who register the same matrix number at once a clear answer', async () => {
    const results = await Promise.all([
      register(server.browser()),
      register(server.browser(), { email: 'other@student.usas.edu.my' }),
    ])
    expect(results.map((r) => r.result.ok).sort()).toEqual([false, true])
    expect(results.find((r) => !r.result.ok).result.field).toBe('matrix_no')
  })
})

describe('passwords', () => {
  it('changes a password and signs out the other browsers', async () => {
    const [here, there] = [await server.signedIn('aisyah'), await server.signedIn('aisyah')]
    expect(await here.run('changePassword', 'wrong', 'newpass1')).toMatchObject({ ok: false, field: 'current' })
    expect(await here.run('changePassword', 'uims2026', 'uims2026')).toMatchObject({ ok: false, field: 'next' })
    expect(await here.run('changePassword', 'uims2026', 'my-I21200001')).toMatchObject({ ok: false, field: 'next', error: expect.stringMatching(/matrix or staff number/) })
    expect(await here.run('changePassword', 'uims2026', 'newpass1')).toEqual({ ok: true })
    expect((await here.state()).userId).toBe('u1')
    expect((await there.state()).userId).toBeNull()
    expect((await there.login('aisyah')).ok).toBe(false)
    expect((await there.login('aisyah', 'newpass1')).ok).toBe(true)
  })

  it('signs a person out when an administrator resets their password', async () => {
    const [admin, student] = [await server.signedIn('admin'), await server.signedIn('aisyah')]
    const form = { name: 'Aisyah K', username: 'aisyah', email: 'aisyah@student.usas.edu.my', matrix_no: 'I21200001', course: 'BSc Multimedia', cgpa: '3.9' }
    expect((await admin.run('updateAccount', 'u1', { ...form, password: '' })).ok).toBe(true)
    expect((await student.state()).data.students[0]).toMatchObject({ course: 'BSc Multimedia', cgpa: 3.9 })
    expect((await admin.run('updateAccount', 'u1', { ...form, password: 'temporary1' })).ok).toBe(true)
    expect((await student.state()).userId).toBeNull()
    expect((await student.login('aisyah', 'temporary1')).ok).toBe(true)
  })
})

describe('accounts', () => {
  it('checks the matrix number when an administrator creates or edits a student', async () => {
    const admin = await server.signedIn('admin')
    const { password, phone, ...form } = registration
    const create = (matrix_no) => admin.run('createStudentAccount', { ...form, password: 'temporary-77', matrix_no })
    expect(await create('USAS2026001')).toMatchObject({ ok: false, field: 'matrix_no', error: 'I or D and 8 digits, e.g. I23200001' })
    expect((await create('d26200009')).ok).toBe(true)
    const { user_id } = (await admin.state()).data.users.find((u) => u.username === 'D26200009') // from the matrix number
    expect((await admin.state()).data.students.find((s) => s.user_id === user_id).matrix_no).toBe('D26200009')
    expect(await admin.run('updateAccount', user_id, { ...form, matrix_no: '123', password: '' })).toMatchObject({ ok: false, field: 'matrix_no' })
    expect(await admin.run('updateAccount', user_id, { ...form, matrix_no: 'I21200001', password: '' })).toMatchObject({ ok: false, field: 'matrix_no' })
    expect((await admin.run('updateAccount', user_id, { ...form, matrix_no: 'd26200019', password: '' })).ok).toBe(true)
    expect((await admin.state()).data.users.find((u) => u.user_id === user_id).username).toBe('D26200019')
  })

  it('needs a unique 4-digit staff number, kept out of the password', async () => {
    const admin = await server.signedIn('admin')
    const create = (changes) => admin.run('createStaffAccount', { ...staffForm, ...changes })
    for (const staff_no of ['', '1', '00012', 'A001']) {
      expect(await create({ staff_no }), staff_no).toMatchObject({ ok: false, field: 'staff_no', error: expect.stringMatching(/Required|4 digits/) })
    }
    expect(await create({ staff_no: '0001' })).toMatchObject({ ok: false, field: 'staff_no', error: 'That staff number is already used.' })
    expect(await create({ password: 'lecturer0101' })).toMatchObject({ ok: false, field: 'password', error: expect.stringMatching(/staff number/) })
    expect((await create({ username: 'chosen-name' })).ok).toBe(true)
    expect((await admin.state()).data.users.find((u) => u.email === 'lina@usas.edu.my').username).toBe('0101')
  })

  it('keeps the matrix number out of a new student\'s password', async () => {
    expect((await register(server.browser(), { password: 'i26200009abc' })).result).toMatchObject({ ok: false, field: 'password' })
    const admin = await server.signedIn('admin')
    const { password, phone, ...form } = registration
    expect(await admin.run('createStudentAccount', { ...form, password: 'pw-I26200009' })).toMatchObject({ ok: false, field: 'password' })
  })

  it('lets an administrator create, change and remove staff', async () => {
    const admin = await server.signedIn('admin')
    expect(await admin.run('createStaffAccount', staffForm)).toEqual({ ok: true, user: { name: 'Puan Lina' } })
    const { user_id } = (await admin.state()).data.users.find((u) => u.username === '0101') // from the staff number
    const lina = server.browser()
    expect((await lina.login('0101', 'intern-2030')).ok).toBe(true)
    expect((await lina.state()).data.notifications[0].text).toMatch(/temporary/)
    expect((await admin.run('updateAccount', user_id, { ...staffForm, title: 'Dean', password: '' })).ok).toBe(true)
    expect((await lina.state()).data.staff.find((s) => s.user_id === user_id)).toMatchObject({ title: 'Dean', staff_no: '0101' })
    expect(await admin.run('removeAccount', user_id)).toEqual({ ok: true })
    expect((await lina.state()).userId).toBeNull()
    expect((await lina.login('0101', 'intern-2030')).ok).toBe(false)
  })

  it('removes a student with everything of theirs, but keeps internship records', async () => {
    const [admin, hafiz] = [await server.signedIn('admin'), await server.signedIn('hafiz')]
    await hafiz.upload()
    expect((await admin.run('removeAccount', 'u13')).ok).toBe(true)
    expect(await server.db.query('select 1 from resume_files')).toEqual([])
    expect((await admin.run('removeAccount', 'u6')).ok).toBe(true) // Danial has applications
    expect(await server.db.query("select 1 from applications where student_id = 'st6'")).toEqual([])
    expect((await admin.run('removeAccount', 'u1')).error).toMatch(/internship records/)
  })

  it('lets only administrators change their own details, and nothing else with them', async () => {
    const [admin, student] = [await server.signedIn('admin'), await server.signedIn('aisyah')]
    const details = { name: 'Puan Boss', username: 'boss', email: 'boss@usas.edu.my' }
    expect((await student.run('updateOwnDetails', details)).ok).toBe(false)
    expect(await admin.run('updateOwnDetails', { ...details, username: 'AISYAH' })).toMatchObject({ ok: false, field: 'username' })
    expect(await admin.run('updateOwnDetails', { ...details, email: 'x' })).toMatchObject({ ok: false, field: 'email' })
    expect((await admin.run('updateOwnDetails', { ...details, role: 'student', user_id: 'u1', password: 'changed-by-form' })).ok).toBe(true)
    const [saved] = await server.db.query("select user_id, role, name, email from users where username = 'boss'")
    expect(saved).toEqual({ user_id: 'u12', role: 'administrator', name: 'Puan Boss', email: 'boss@usas.edu.my' })
    expect((await server.browser().login('boss')).ok).toBe(true)
  })

  it('does not let administrators touch administrator accounts', async () => {
    const admin = await server.signedIn('admin')
    expect((await admin.run('removeAccount', 'u12')).ok).toBe(false)
    expect((await admin.run('updateAccount', 'u12', { ...staffForm, password: 'changed1' })).ok).toBe(false)
  })
})

describe('jobs done on the server itself', () => {
  it('creates an administrator, resets a password and adds the companies once', async () => {
    await expect(createAdmin(server.db, { username: 'boss', email: 'boss@usas.edu.my', name: 'Boss' }, 'short')).rejects.toThrow(/10 characters/)
    await createAdmin(server.db, { username: 'boss', email: 'boss@usas.edu.my', name: 'Boss' }, 'a long password')
    const boss = server.browser()
    expect((await boss.login('boss', 'a long password')).ok).toBe(true)
    expect((await boss.state()).data.students.length).toBe(8)
    await resetPassword(server.db, 'BOSS', 'another password')
    expect((await boss.state()).userId).toBeNull()

    await addCompanies(server.db) // all are there already
    expect((await server.db.query('select 1 from companies')).length).toBe(8)
    await server.db.query('truncate applications, internships, student_reviews, supervisor_comments, companies')
    await addCompanies(server.db)
    expect((await server.db.query('select 1 from companies')).length).toBe(8)
  })

  it('uses the date in Malaysia', () => {
    expect(malaysianDate(new Date('2026-12-31T15:59:00Z'))).toBe('2026-12-31')
    expect(malaysianDate(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01')
  })
})
