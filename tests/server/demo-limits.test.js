// @vitest-environment node
// Demo accounts on the published website see and change only demo records.
// Here admin, rahman and hafiz are the demo accounts; everyone else is real.
import { beforeEach, describe, expect, it } from 'vitest'
import { startServer } from './start.js'

const server = startServer()
const markDemo = (...names) => server.db.query('update users set is_demo = true where username = any($1::text[])', [names])
const company = { company_name: 'Demo Studio', field_of_work: 'Animation', address: '', contact_person: '', email: 'hr@demo.my', website: '', size: '', openings: '2', description: '', salary_min: '', salary_max: '', criteria: ['Keen'], skills: [] }
const newStudent = { name: 'Demo Pelajar', email: 'pelajar@demo.my', matrix_no: 'I26990001', course: 'BSc Computer Science', cgpa: '', password: 'temporary-77' }
const refused = expect.objectContaining({ ok: false })

beforeEach(async () => {
  await markDemo('admin', 'rahman', 'hafiz')
  // As on the website: the real companies weren't registered from a demo account
  await server.db.query('update companies set registered_by = null')
})

describe('a demo administrator', () => {
  it('sees only the demo people, and every company with its real free slots', async () => {
    const { data } = await (await server.signedIn('admin')).state()
    expect(data.users.map((u) => u.name).sort()).toEqual(['Dr. Rahman Hashim', 'Hafiz Bin Omar', 'System Administrator'])
    expect(data.students.map((s) => s.student_id)).toEqual(['st8'])
    expect(data.applications).toEqual([])
    expect(data.internships).toEqual([])
    const real = (await (await server.signedIn('farah')).state()).data.companies
    expect(data.companies.map((c) => [c.company_id, c.slotsLeft])).toEqual(real.map((c) => [c.company_id, c.slotsLeft]))
  })

  it('cannot change real accounts or companies', async () => {
    const admin = await server.signedIn('admin')
    const before = await server.db.query('select * from users order by user_id')
    expect(await admin.run('updateAccount', 'u1', { name: 'Changed', email: 'x@usas.edu.my', matrix_no: 'I21200001', course: 'BSc Computer Science', cgpa: '3' })).toEqual(refused)
    expect(await admin.run('removeAccount', 'u7')).toEqual(refused)
    expect(await admin.run('saveCompany', company, 'c1')).toEqual(refused)
    expect(await admin.run('removeCompany', 'c8')).toEqual(refused)
    expect(await server.db.query('select * from users order by user_id')).toEqual(before)
  })

  it('makes demo accounts and companies, which real students and staff never see', async () => {
    const admin = await server.signedIn('admin')
    expect((await admin.run('createStudentAccount', newStudent)).ok).toBe(true)
    expect((await admin.request('/demo-accounts')).accounts.map((a) => a.name)).toContain('Demo Pelajar')
    expect((await admin.run('saveCompany', company)).ok).toBe(true)
    const made = (await admin.state()).data.companies.find((c) => c.company_name === 'Demo Studio')
    expect((await admin.run('saveCompany', { ...company, openings: '3' }, made.company_id)).ok).toBe(true)
    for (const name of ['aisyah', 'farah']) {
      expect((await (await server.signedIn(name)).state()).data.companies.map((c) => c.company_name)).not.toContain('Demo Studio')
    }
    expect((await server.browser().state()).stats.companies).toBe(8)
    expect((await (await server.signedIn('hafiz')).state()).data.companies.map((c) => c.company_name)).toContain('Demo Studio')
  })

  it('cannot change any password, which visitors share', async () => {
    const admin = await server.signedIn('admin')
    expect(await admin.run('changePassword', 'uims2026', 'another-pass-1')).toMatchObject({ ok: false, field: 'next' })
    const { password, ...rest } = newStudent
    expect(await admin.run('updateAccount', 'u13', { ...rest, name: 'Hafiz Bin Omar', email: 'hafiz@student.usas.edu.my', matrix_no: 'I23200041', password: 'temporary-88' }))
      .toMatchObject({ ok: false, field: 'password' })
    expect(await (await server.browser()).login('admin')).toEqual(expect.objectContaining({ ok: true }))
  })

  it('cannot change how visitors sign in to demo accounts', async () => {
    const admin = await server.signedIn('admin')
    const hafiz = { name: 'Hafiz Bin Omar', email: 'hafiz@student.usas.edu.my', course: 'BSc Computer Science', cgpa: '' }
    expect(await admin.run('updateAccount', 'u13', { ...hafiz, matrix_no: 'I23990009' })).toMatchObject({ ok: false, field: 'matrix_no' })
    expect((await admin.run('updateAccount', 'u13', { ...hafiz, name: 'Hafiz Omar', matrix_no: 'I23200041' })).ok).toBe(true)
    const me = { name: 'Demo Admin', email: 'admin@usas.edu.my' }
    expect(await admin.run('updateOwnDetails', { ...me, username: 'someone' })).toMatchObject({ ok: false, field: 'username' })
    expect((await admin.run('updateOwnDetails', { ...me, username: 'admin' })).ok).toBe(true)
  })

  it('opens and hears about demo resumes only', async () => {
    const [admin, real, demo] = [await server.signedIn('admin'), await server.signedIn('danial'), await server.signedIn('hafiz')]
    await real.upload()
    const file = (await real.state()).data.students[0].resume.file_id
    expect((await admin.request(`/files/${file}`)).status).toBe(404)
    expect((await admin.state()).data.notifications).toEqual([])
    await demo.upload()
    expect((await admin.state()).data.notifications.map((n) => n.text)).toEqual(['Hafiz Bin Omar submitted a resume.'])
  })
})

describe('demo staff and students', () => {
  it('cannot take a real student, but can take a demo one', async () => {
    const rahman = await server.signedIn('rahman')
    expect((await rahman.state()).data.students.map((s) => s.student_id)).toEqual(['st8'])
    expect(await rahman.run('assignSupervisor', 'st6', 'stf1', null)).toEqual(refused)
    expect((await rahman.run('assignSupervisor', 'st8', 'stf1', null)).ok).toBe(true)
  })

  it('still see their own records when a real lecturer supervises them', async () => {
    expect((await (await server.signedIn('farah')).run('assignSupervisor', 'st8', 'stf2', null)).ok).toBe(true)
    const { data } = await (await server.signedIn('hafiz')).state()
    expect(data.students.map((s) => s.student_id)).toEqual(['st8'])
    expect((await (await server.signedIn('admin')).state()).data.students.map((s) => s.student_id)).toEqual(['st8'])
  })

  it('may add a review to a real company\'s rating', async () => {
    await markDemo('aisyah', 'farah')
    expect((await (await server.signedIn('farah')).run('completeInternship', 'int1')).ok).toBe(true)
    const [{ rating_breakdown: before }] = await server.db.query("select rating_breakdown from companies where company_id = 'c2'")
    expect((await (await server.signedIn('aisyah')).run('saveReview', 'int1', 5, 'I learned a great deal here.')).ok).toBe(true)
    const [{ rating_breakdown: after }] = await server.db.query("select rating_breakdown from companies where company_id = 'c2'")
    expect(after[4]).toBe(before[4] + 1)
  })

  it('places a demo student without taking a real company\'s places', async () => {
    const [student, staff, admin, real] = [
      await server.signedIn('hafiz'), await server.signedIn('rahman'), await server.signedIn('admin'), await server.signedIn('farah'),
    ]
    const company = async () => (await real.state()).data.companies.find((c) => c.company_id === 'c5')
    const before = await company()
    await student.upload()
    const resume = (await student.state()).data.students[0].resume
    expect((await admin.run('reviewResume', 'st8', resume, { approved: true, note: '' })).ok).toBe(true)
    expect((await staff.run('assignSupervisor', 'st8', 'stf1', null)).ok).toBe(true)
    expect((await student.run('applyToCompany', 'st8', 'c5', 'I would like to learn how your teams work.')).ok).toBe(true)
    const application = (await student.state()).data.applications.at(-1)
    expect((await staff.run('assignToCompany', application.application_id, { staffId: 'stf1', startDate: '2026-07-01', endDate: '2026-12-31', note: '' })).ok).toBe(true)
    expect(await company()).toMatchObject({
      slotsLeft: before.slotsLeft, internsCount: before.internsCount, applicantsCount: before.applicantsCount,
    })
  })
})
