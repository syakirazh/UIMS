// @vitest-environment node
// Resume files over real requests: who may open them, and what is accepted
import { expect, it } from 'vitest'
import { PDF, startServer, TODAY } from './start.js'

const server = startServer()
const resumeOf = async (browser, id = 'st8') => (await browser.state()).data.students.find((s) => s.student_id === id).resume

it('are checked by an administrator before a student can apply', async () => {
  const [student, admin] = [await server.signedIn('hafiz'), await server.signedIn('admin')]
  expect((await student.upload(PDF, 'Résumé (akhir)/é.pdf')).result).toEqual({ ok: true })
  const resume = await resumeOf(admin)
  expect(resume).toMatchObject({ status: 'submitted', size: PDF.length, date_submitted: TODAY, file_name: 'Résumé (akhir)é.pdf' })
  expect((await admin.run('reviewResume', 'st8', { file_id: 'older' }, { approved: true, note: '' })).ok).toBe(false)
  expect((await admin.run('reviewResume', 'st8', resume, { approved: true, note: '' })).ok).toBe(true)
  expect((await student.run('applyToCompany', 'st8', 'c5', 'I would like to learn how your teams work.')).error).toMatch(/supervisor/)
  expect((await admin.run('assignSupervisor', 'st8', 'stf1', null)).ok).toBe(true)
  expect((await student.run('applyToCompany', 'st8', 'c5', 'I would like to learn how your teams work.')).ok).toBe(true)
})

it('open only for the student, their supervisor and administrators', async () => {
  const [student, admin] = [await server.signedIn('hafiz'), await server.signedIn('admin')]
  await student.upload()
  const path = `/files/${(await resumeOf(student)).file_id}`
  const [rahman, david, other] = [await server.signedIn('rahman'), await server.signedIn('david'), await server.signedIn('aisyah')]
  const opened = await student.request(path)
  expect(opened).toMatchObject({ status: 200, text: PDF })
  expect(opened.headers.get('content-type')).toBe('application/pdf')
  expect((await admin.request(path)).status).toBe(200)
  expect((await rahman.request(path)).status).toBe(404) // not their supervisor yet
  await rahman.run('assignSupervisor', 'st8', 'stf1', null)
  expect((await rahman.request(path)).status).toBe(200)
  for (const browser of [david, other, server.browser()]) expect((await browser.request(path)).status).toBe(404)
})

it('must be PDF files under 1 MB, from students', async () => {
  const student = await server.signedIn('hafiz')
  expect((await student.upload('just text')).result.error).toMatch(/not a PDF/)
  expect((await student.upload(PDF + 'x'.repeat(1024 * 1024))).status).toBe(413)
  expect(await resumeOf(student)).toBeNull()
  expect((await (await server.signedIn('admin')).upload()).status).toBe(403)
  expect((await server.browser().upload()).status).toBe(401)
  expect(await server.db.query('select 1 from resume_files')).toEqual([])
})

it('leave no old files behind', async () => {
  const [student, admin] = [await server.signedIn('hafiz'), await server.signedIn('admin')]
  const files = async () => (await server.db.query('select file_id from resume_files')).length
  await student.upload()
  await student.upload() // replaces one that was never approved
  expect(await files()).toBe(1)
  await admin.run('reviewResume', 'st8', await resumeOf(admin), { approved: true, note: '' })
  await student.upload() // the approved one still counts
  expect(await files()).toBe(2)
  expect((await student.run('cancelResumeUpdate')).ok).toBe(true)
  expect(await files()).toBe(1)
  expect((await resumeOf(student)).status).toBe('approved')
})
