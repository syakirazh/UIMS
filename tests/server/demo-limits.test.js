// @vitest-environment node
// Demo accounts on the published website see and change only demo records.
// Here admin, rahman and hafiz are the demo accounts; everyone else is real.
import { beforeEach, describe, expect, it } from 'vitest'
import { startServer } from './start.js'

const server = startServer()
const markDemo = (...names) => server.db.query('update users set is_demo = true where username = any($1::text[])', [names])
const company = { company_name: 'Demo Studio', field_of_work: 'Animation', address: '', contact_person: '', email: 'hr@demo.my', website: '', size: '', openings: '2', description: '', salary_min: '', salary_max: '', criteria: ['Keen'], skills: [] }
const newStudent = { name: 'Demo Pelajar', email: 'pelajar@demo.my', matrix_no: 'I99000001', course: 'BSc Computer Science', cgpa: '', password: 'temporary-77' }
const newLecturer = { name: 'Demo Pensyarah', email: 'pensyarah@demo.my', staff_no: '9001', department: 'Faculty of Computing & Informatics', title: '', password: 'temporary-77' }
const refused = expect.objectContaining({ ok: false })
const dates = { startDate: '2026-06-03', endDate: '2026-12-01', note: '' }
const MOTIVATION = 'I would like to learn how your teams work.'

// A real administrator, next to the demo one
const realAdmin = async () => {
  await server.db.query("insert into users (user_id, username, password, email, role, name) select 'real', 'pentadbir', password, 'pentadbir@usas.edu.my', role, 'Puan Pentadbir' from users where username = 'admin'")
  await server.db.query("insert into administrators (admin_id, user_id) values ('realadm', 'real')")
  return server.signedIn('pentadbir')
}
// What a visitor can do: Hafiz (demo) gets a place with Dr. Rahman (demo) at a real company
const placeHafiz = async (companyId) => {
  const [admin, rahman, hafiz] = [await server.signedIn('admin'), await server.signedIn('rahman'), await server.signedIn('hafiz')]
  await hafiz.upload()
  const { resume } = (await admin.state()).data.students.find((s) => s.student_id === 'st8')
  await admin.run('reviewResume', 'st8', { file_id: resume.file_id }, { approved: true, note: '' })
  await rahman.run('assignSupervisor', 'st8', 'stf1', null)
  await hafiz.run('applyToCompany', '', companyId, MOTIVATION)
  const { application_id } = (await rahman.state()).data.applications.find((a) => a.student_id === 'st8')
  expect((await rahman.run('assignToCompany', application_id, dates)).ok).toBe(true)
  const { internship_id } = (await rahman.state()).data.internships.find((i) => i.student_id === 'st8')
  return { rahman, hafiz, internship_id }
}
const companyFor = async (browser, id) => (await browser.state()).data.companies.find((c) => c.company_id === id)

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

  it('cannot remove the accounts visitors share, only accounts made in the demo', async () => {
    const admin = await server.signedIn('admin')
    expect(await admin.run('removeAccount', 'u13')).toEqual({ ok: false, error: expect.stringMatching(/Visitors share this demo account/) })
    expect((await admin.run('createStudentAccount', newStudent)).ok).toBe(true)
    const made = (await admin.state()).data.users.find((u) => u.name === 'Demo Pelajar')
    expect((await admin.run('removeAccount', made.user_id)).ok).toBe(true)
  })

  it('cannot take a number or USAS email that a real person may need', async () => {
    const admin = await server.signedIn('admin')
    expect(await admin.run('createStudentAccount', { ...newStudent, matrix_no: 'I26000055' })).toMatchObject({ ok: false, field: 'matrix_no' })
    expect(await admin.run('createStudentAccount', { ...newStudent, email: 'ali@student.usas.edu.my' })).toMatchObject({ ok: false, field: 'email' })
    expect(await admin.run('createStaffAccount', { ...newLecturer, staff_no: '0055' })).toMatchObject({ ok: false, field: 'staff_no' })
    expect(await admin.run('createStaffAccount', { ...newLecturer, email: 'lina@usas.edu.my' })).toMatchObject({ ok: false, field: 'email' })
    expect((await admin.run('createStaffAccount', newLecturer)).ok).toBe(true)
    const hafiz = { name: 'Hafiz Bin Omar', matrix_no: 'I23200041', course: 'BSc Computer Science', cgpa: '' }
    expect(await admin.run('updateAccount', 'u13', { ...hafiz, email: 'ali@student.usas.edu.my' })).toMatchObject({ ok: false, field: 'email' })
    expect(await admin.run('updateOwnDetails', { name: 'Demo', username: 'admin', email: 'dekan@usas.edu.my' })).toMatchObject({ ok: false, field: 'email' })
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
    // The rules no longer allow this, but such a record must not lock anyone out
    await server.db.query("update students set supervisor_id = 'stf2' where student_id = 'st8'")
    const { data } = await (await server.signedIn('hafiz')).state()
    expect(data.students.map((s) => s.student_id)).toEqual(['st8'])
    expect((await (await server.signedIn('admin')).state()).data.students.map((s) => s.student_id)).toEqual(['st8'])
  })

  it('review a real company for demo accounts only', async () => {
    const { rahman, hafiz, internship_id } = await placeHafiz('c7')
    const danial = await server.signedIn('danial')
    const before = (await companyFor(danial, 'c7')).rating_breakdown
    expect((await rahman.run('completeInternship', internship_id)).ok).toBe(true)
    expect((await hafiz.run('saveReview', internship_id, 1, 'Written by a visitor.')).ok).toBe(true)

    expect((await hafiz.state()).data.studentReviews.map((r) => r.comment)).toEqual(['Written by a visitor.'])
    expect((await companyFor(hafiz, 'c7')).rating_breakdown).toEqual([before[0] + 1, ...before.slice(1)])
    const { data } = await danial.state()
    expect(data.studentReviews.length).toBeGreaterThan(0)
    expect(data.studentReviews.map((r) => r.comment)).not.toContain('Written by a visitor.')
    expect((await companyFor(danial, 'c7')).rating_breakdown).toEqual(before)

    // Correcting the review moves the star instead of adding one
    expect((await hafiz.run('saveReview', internship_id, 5, 'Written by a visitor again.')).ok).toBe(true)
    expect((await companyFor(hafiz, 'c7')).rating_breakdown).toEqual([...before.slice(0, 4), before[4] + 1])
  })
})

describe('real people', () => {
  it('keep every intake slot, whatever demo students do', async () => {
    await server.db.query("update companies set openings = 1 where company_id = 'c7'")
    const farah = await server.signedIn('farah')
    const [before, { stats }] = [await companyFor(farah, 'c7'), await server.browser().state()]
    const { hafiz } = await placeHafiz('c7')
    expect((await companyFor(hafiz, 'c7')).slotsLeft).toBe(0)
    expect(await companyFor(farah, 'c7')).toEqual(before)
    expect(before.slotsLeft).toBe(1)
    expect((await server.browser().state()).stats).toEqual(stats)

    expect((await farah.run('assignSupervisor', 'st6', 'stf2', null)).ok).toBe(true)
    expect((await farah.run('assignToCompany', 'app10', dates)).ok).toBe(true)
    expect((await companyFor(farah, 'c7')).slotsLeft).toBe(0)
  })

  it('who are lecturers don\'t see demo students or demo lecturers', async () => {
    const { data } = await (await server.signedIn('farah')).state()
    expect(data.students.map((s) => s.student_id)).toContain('st6')
    expect(data.students.map((s) => s.student_id)).not.toContain('st8')
    expect(data.users.map((u) => u.name)).not.toContain('Hafiz Bin Omar')
    expect(data.staff.map((s) => s.staff_id)).not.toContain('stf1')
    expect(await (await server.signedIn('farah')).run('assignSupervisor', 'st8', 'stf2', null)).toEqual(refused)
  })

  it('are never put together with demo accounts by an administrator', async () => {
    const admin = await realAdmin()
    const pair = expect.objectContaining({ ok: false, error: expect.stringMatching(/demo account/i) })
    expect(await admin.run('assignSupervisor', 'st6', 'stf1', null)).toEqual(pair)
    expect(await admin.run('assignSupervisor', 'st8', 'stf2', null)).toEqual(pair)
    const form = { ...newStudent, matrix_no: 'I26000055' }
    expect(await admin.run('createStudentAccount', { ...form, supervisor_id: 'stf1' })).toEqual(pair)
    expect((await admin.run('createStudentAccount', { ...form, supervisor_id: 'stf2' })).ok).toBe(true)
    expect((await admin.run('assignSupervisor', 'st6', 'stf2', null)).ok).toBe(true)
  })

  it('who are administrators see which accounts are demo accounts, and hear when one is in the way', async () => {
    const admin = await realAdmin()
    const { data } = await admin.state()
    expect(data.users.filter((u) => u.is_demo).map((u) => u.username).sort()).toEqual(['admin', 'hafiz', 'rahman'])
    expect(await admin.run('createStaffAccount', { ...newLecturer, staff_no: '0001', email: 'baru@usas.edu.my' }))
      .toEqual({ ok: false, field: 'staff_no', error: expect.stringMatching(/A demo account uses this/) })
    expect((await (await server.signedIn('admin')).run('saveCompany', company)).ok).toBe(true)
    expect(await admin.run('saveCompany', company)).toEqual({ ok: false, field: 'company_name', error: expect.stringMatching(/A demo company/) })
  })

  it('who are administrators can remove a company that only demo accounts use', async () => {
    const { hafiz, rahman, internship_id } = await placeHafiz('c8')
    await rahman.run('completeInternship', internship_id)
    await hafiz.run('saveReview', internship_id, 4, 'Written by a visitor.')
    await rahman.run('saveEvaluation', internship_id, { company_performance_rating: 4, professional_score: 4, suitability_note: 'Good work here.' })
    const admin = await realAdmin()
    expect(await admin.run('removeCompany', 'c7')).toEqual(refused) // Danial applied there
    expect((await admin.run('removeCompany', 'c8')).ok).toBe(true)
    const { data } = await hafiz.state()
    expect([data.applications, data.internships, data.studentReviews]).toEqual([[], [], []])
  })
})
