// @vitest-environment node
// What each person receives and may do, tried over real requests as someone might without our pages.
// The demo people are described at the top of tests/rules.test.jsx.
import { describe, expect, it } from 'vitest'
import { PDF, startServer, TODAY } from './start.js'

const server = startServer()
const place = { startDate: '2026-07-01', endDate: '2026-12-31', note: '' }
const MOTIVATION = 'I would like to learn how your teams work.'

describe('what people receive', () => {
  it('gives visitors only the figures of the home page', async () => {
    const state = await server.browser().state()
    expect(state).toMatchObject({ userId: null, data: null, today: TODAY, stats: { companies: 8 } })
  })

  it('never sends a password', async () => {
    for (const name of ['aisyah', 'rahman', 'admin']) {
      expect((await (await server.signedIn(name)).state()).text).not.toMatch(/"password"|scrypt/)
    }
  })

  it('gives a student their own records, and reviews without names', async () => {
    const { data } = await (await server.signedIn('aisyah')).state()
    expect(data.students.map((s) => s.student_id)).toEqual(['st1'])
    expect(data.users.map((u) => u.name).sort()).toEqual(['Aisyah Binti Karim', 'Ms. Farah Aziz'])
    expect(data.users.find((u) => u.role === 'staff')).toEqual({ user_id: 'u9', role: 'staff', name: 'Ms. Farah Aziz' })
    expect(data.applications.every((a) => a.student_id === 'st1')).toBe(true)
    const others = data.internships.filter((i) => i.student_id !== 'st1')
    expect(others.length).toBeGreaterThan(0)
    for (const i of others) expect(Object.keys(i)).toEqual(['internship_id', 'company_id', 'status'])
    expect(data.companies.find((c) => c.company_id === 'c2').internsCount).toBeGreaterThan(0)
  })

  it('gives staff their own students, and little about students without a supervisor', async () => {
    const { data } = await (await server.signedIn('rahman')).state()
    expect(data.students.map((s) => s.student_id).sort()).toEqual(['st3', 'st4', 'st6', 'st8'])
    expect(data.students.find((s) => s.student_id === 'st3').phone).not.toBe('')
    expect(data.students.find((s) => s.student_id === 'st6')).toMatchObject({ phone: '', bio: '', cgpa: null, resume: null })
    expect(data.applications.filter((a) => a.student_id === 'st6').every((a) => a.motivation === '')).toBe(true)
    expect(data.applications.some((a) => a.student_id === 'st1')).toBe(false)
  })

  it('gives administrators everything except other people\'s notifications', async () => {
    const [student, admin, farah] = [await server.signedIn('hafiz'), await server.signedIn('admin'), await server.signedIn('farah')]
    await student.upload() // tells the administrator
    await farah.run('completeInternship', 'int1') // tells Aisyah
    const { data } = await admin.state()
    expect(data.students.length).toBe(8)
    expect(data.notifications.map((n) => n.user_id)).toEqual(['u12'])
    const id = data.notifications[0].notification_id
    await farah.run('markNotificationsRead', [id])
    expect((await admin.state()).data.notifications[0].read).toBe(false)
    await admin.run('markNotificationsRead', [id])
    expect((await admin.state()).data.notifications[0].read).toBe(true)
  })
})

describe('students', () => {
  it('apply, and change their mind', async () => {
    const student = await server.signedIn('danial')
    expect((await student.run('applyToCompany', 'st6', 'c5', MOTIVATION)).error).toMatch(/supervisor before you can apply/)
    await (await server.signedIn('rahman')).run('assignSupervisor', 'st6', 'stf1', null)
    expect((await student.run('applyToCompany', 'st6', 'c5', 'Too short')).ok).toBe(false)
    expect((await student.run('applyToCompany', 'st6', 'nowhere', MOTIVATION)).ok).toBe(false)
    expect((await student.run('applyToCompany', 'st6', 'c5', MOTIVATION)).ok).toBe(true)
    const application = (await student.state()).data.applications.at(-1)
    expect(application).toMatchObject({ company_id: 'c5', status: 'applied', date_applied: TODAY })
    expect((await student.run('withdrawApplication', application.application_id)).ok).toBe(true)
  })

  it('cannot act for another student', async () => {
    const student = await server.signedIn('danial')
    await (await server.signedIn('rahman')).run('assignSupervisor', 'st6', 'stf1', null)
    await student.run('applyToCompany', 'st3', 'c5', MOTIVATION) // names Arjun, but counts for Danial
    expect(await server.db.query("select student_id from applications where company_id = 'c5' and motivation = $1", [MOTIVATION])).toEqual([{ student_id: 'st6' }])
    const [arjuns] = await server.db.query("select application_id from applications where student_id = 'st3' and status in ('applied', 'under_review')")
    expect((await student.run('withdrawApplication', arjuns.application_id)).ok).toBe(false)
    expect((await student.run('saveReview', 'int3', 1, 'This was not my internship.')).ok).toBe(false)
  })

  it('cannot use their profile to approve a resume or pick a supervisor', async () => {
    const student = await server.signedIn('hafiz')
    expect((await student.run('updateStudentProfile', 'st1', {
      phone: '019', cgpa: '3.1', bio: 'Hi', skills: ['SQL', ' '], supervisor_id: 'stf1', resume: { status: 'approved' }, matrix_no: 'X',
    })).ok).toBe(true)
    expect((await student.state()).data.students).toEqual([expect.objectContaining({
      student_id: 'st8', phone: '019', cgpa: null, bio: 'Hi', skills: ['SQL'], supervisor_id: null, resume: null, matrix_no: 'I23200041',
    })])
    expect((await student.run('applyToCompany', 'st8', 'c5', MOTIVATION)).error).toMatch(/resume must be approved/)
  })

  it('cannot use anything meant for staff or administrators', async () => {
    const student = await server.signedIn('aisyah')
    for (const action of [
      'createStaffAccount', 'createStudentAccount', 'updateAccount', 'removeAccount', 'saveCompany', 'removeCompany', 'reviewResume',
      'assignSupervisor', 'assignToCompany', 'rejectApplication', 'markUnderReview', 'startInternship', 'completeInternship', 'cancelPlacement', 'saveEvaluation',
    ]) expect((await student.request(`/actions/${action}`, { body: { args: [] } })).status, action).toBe(403)
  })
})

describe('staff', () => {
  const openApplication = async (studentId, company) =>
    (await server.db.query('select application_id from applications where student_id = $1 and company_id = $2', [studentId, company]))[0].application_id

  it('place, start, evaluate and complete an internship, which the student then reviews', async () => {
    const [staff, student] = [await server.signedIn('rahman'), await server.signedIn('arjun')]
    const id = await openApplication('st3', 'c4')
    expect((await staff.run('assignToCompany', id, { ...place, startDate: '2026-02-30' })).ok).toBe(false)
    expect((await staff.run('assignToCompany', id, { ...place, startDate: '2026-06-02' })).error).toMatch(/before today/)
    expect(await staff.run('assignToCompany', id, place)).toEqual({ ok: true })
    const { internship_id } = (await student.state()).data.internships.find((i) => i.student_id === 'st3')
    expect((await student.run('saveReview', internship_id, 5, 'Too early for a review.')).ok).toBe(false)
    expect((await staff.run('startInternship', internship_id)).ok).toBe(true)
    const evaluation = { company_performance_rating: 4, professional_score: 5, suitability_note: 'A good match for the team.' }
    expect((await staff.run('saveEvaluation', internship_id, { ...evaluation, professional_score: 9 })).ok).toBe(false)
    expect((await staff.run('saveEvaluation', internship_id, evaluation)).ok).toBe(true)
    expect((await staff.run('completeInternship', internship_id)).ok).toBe(true)
    expect((await student.run('saveReview', internship_id, 5, 'I learned a great deal here.')).ok).toBe(true)
    const { data } = await student.state()
    expect(data.studentReviews.find((r) => r.internship_id === internship_id)).toMatchObject({ rating: 5, date_created: TODAY })
    expect(data.supervisorComments).toEqual([expect.objectContaining(evaluation)])
    expect(data.notifications.length).toBeGreaterThanOrEqual(4)
  })

  it('cannot decide about another supervisor\'s students', async () => {
    const staff = await server.signedIn('david')
    const id = await openApplication('st3', 'c4')
    for (const [name, ...args] of [
      ['markUnderReview', id, 'stf1'], ['rejectApplication', id, 'stf1', 'No reason'], ['assignToCompany', id, { ...place, staffId: 'stf1' }],
      ['completeInternship', 'int1'], ['cancelPlacement', 'int1', 'Because'],
      ['saveEvaluation', 'int1', { company_performance_rating: 1, professional_score: 1, suitability_note: 'Not my own student.' }],
      ['assignSupervisor', 'st3', 'stf3', 'stf1'], ['assignSupervisor', 'st3', null, 'stf1'], ['assignSupervisor', 'st6', 'stf1', null],
    ]) expect((await staff.run(name, ...args)).ok, name).toBe(false)
  })

  it('take a free student only once, even at the same moment', async () => {
    const [rahman, david] = [await server.signedIn('rahman'), await server.signedIn('david')]
    const results = await Promise.all([
      rahman.run('assignSupervisor', 'st6', 'stf1', null), david.run('assignSupervisor', 'st6', 'stf3', null),
    ])
    expect(results.map((r) => r.ok).sort()).toEqual([false, true])
  })

  it('cannot fill the last slot twice at the same moment', async () => {
    await server.db.query("update companies set openings = (select count(*) + 1 from internships where company_id = 'c4' and status in ('pending', 'ongoing')) where company_id = 'c4'")
    await server.db.query("update applications set company_id = 'c4', status = 'applied' where application_id = (select application_id from applications where student_id = 'st4' limit 1)")
    const staff = await server.signedIn('rahman')
    const ids = await Promise.all([openApplication('st3', 'c4'), openApplication('st4', 'c4')])
    const results = await Promise.all(ids.map((id) => staff.run('assignToCompany', id, place)))
    expect(results.map((r) => r.ok).sort()).toEqual([false, true])
    expect(results.find((r) => !r.ok).error).toMatch(/no intake slots/)
  })
})

describe('administrators', () => {
  const company = { company_name: 'New Company', field_of_work: 'Robotics', address: '', contact_person: '', email: 'hr@new.my', website: '', size: '', openings: '2', description: '', salary_min: '', salary_max: '900', criteria: ['Keen'], skills: [] }

  it('manage companies', async () => {
    const admin = await server.signedIn('admin')
    for (const [field, value] of [['openings', '0'], ['openings', '1.5'], ['email', 'x'], ['company_name', 'TECHNOVA solutions sdn bhd'], ['salary_max', '-1']]) {
      expect(await admin.run('saveCompany', { ...company, [field]: value }), field).toMatchObject({ ok: false, field })
    }
    expect((await admin.run('saveCompany', company)).ok).toBe(true)
    const saved = (await admin.state()).data.companies.at(-1)
    expect(saved).toMatchObject({ company_name: 'New Company', openings: 2, salary_min: null, salary_max: 900, criteria: ['Keen'], registered_by: 'adm1' })
    expect((await admin.run('saveCompany', { ...company, openings: 0 }, saved.company_id)).ok).toBe(true)
    expect((await admin.run('removeCompany', saved.company_id)).ok).toBe(true)
    expect((await admin.run('removeCompany', 'c2')).ok).toBe(false)
  })

  it('assign and change supervisors', async () => {
    const admin = await server.signedIn('admin')
    expect((await admin.run('assignSupervisor', 'st6', 'nobody', null)).ok).toBe(false)
    expect((await admin.run('assignSupervisor', 'st6', 'stf1', null)).ok).toBe(true)
    expect((await admin.run('assignSupervisor', 'st6', 'stf2', 'stf1')).ok).toBe(true)
  })
})
