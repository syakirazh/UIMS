// The workflow rules in shared/rules.js, using the demo data in src/data/mockData.js:
//   Arjun (st3) and Nurul (st4) are supervised by Dr. Rahman (stf1) and have applied to MIMOS (c4) and Grab (c3)
//   Danial (st6) has no supervisor and two open applications (app3, app10)
//   Aisyah (st1) is on an internship (int1) with Ms. Farah (stf2), not evaluated yet
//   Mei Ling (st5) finished hers (int3) at AirAsia (c5) and has reviewed it
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppProvider, useApp } from '../src/context/AppContext'
import { initialData, TODAY } from '../src/data/mockData'
import { signInIdOf } from '../shared/rules'

// Tests name the demo people by username; they sign in with their matrix or staff number
const idOf = (name) => {
  const user = initialData.users.find((u) => u.username === name)
  return user ? signInIdOf(initialData, user) : name
}

let app // app.current is what every page gets from useApp()
const openApp = () => { app = renderHook(() => useApp(), { wrapper: AppProvider }).result }
beforeEach(openApp)

// Runs something that changes the app and returns its result
const change = (fn) => {
  let result
  act(() => { result = fn() })
  return result
}
const signIn = (username) => change(() => app.current.demo.loginAs(username))
const login = (name, password) => change(() => app.current.login(idOf(name), password))
const run = (action, ...args) => change(() => app.current.actions[action](...args))

const data = () => app.current.data
const application = (id) => data().applications.find((a) => a.application_id === id)
const internship = (id) => data().internships.find((i) => i.internship_id === id)
const student = (id) => data().students.find((s) => s.student_id === id)
const company = (id) => app.current.queries.allCompanies().find((c) => c.company_id === id)
const notificationsOf = (userId) => data().notifications.filter((n) => n.user_id === userId).map((n) => n.text)
const refused = (reason) => expect.objectContaining({ ok: false, error: expect.stringMatching(reason) })

const place = (applicationId, values) =>
  run('assignToCompany', applicationId, { staffId: 'stf1', startDate: '2026-07-01', endDate: '2026-12-31', ...values })

const studentForm = {
  name: 'Ali Bin Abu', username: 'ali', password: 'intern-2030', email: 'ali@student.usas.edu.my',
  matrix_no: 'i26200009', course: 'BSc Computer Science', cgpa: '',
}
const companyForm = {
  company_name: 'New Company', address: '', field_of_work: 'Robotics', contact_person: '', email: 'hr@new.my',
  website: '', size: '', openings: '1', description: '', salary_min: '', salary_max: '', criteria: [], skills: [],
}

describe('signing in', () => {
  it('checks the username and password', () => {
    expect(login('nobody', 'uims2026').ok).toBe(false)
    expect(login('aisyah', 'wrong').ok).toBe(false)
    expect(app.current.currentUser).toBeNull()
    expect(change(() => app.current.login('aisyah', 'uims2026')).ok).toBe(false) // students use their matrix number
    expect(change(() => app.current.login(' i21200001 ', 'uims2026')).ok).toBe(true)
    expect(app.current.currentUser.name).toBe('Aisyah Binti Karim')
  })

  it('changes a password only when the current one is right', () => {
    signIn('aisyah')
    expect(run('changePassword', 'wrong', 'newpass1')).toEqual(refused(/current password/))
    expect(run('changePassword', 'uims2026', 'abc').ok).toBe(false)
    expect(run('changePassword', 'uims2026', 'uims2026').ok).toBe(false)
    expect(run('changePassword', 'uims2026', 'newpass1').ok).toBe(true)
    expect(login('aisyah', 'uims2026').ok).toBe(false)
    expect(login('aisyah', 'newpass1').ok).toBe(true)
  })
})

describe('accounts', () => {
  const register = (form) => change(() => app.current.register({ ...studentForm, ...form }))

  it('registers a student and signs them in', () => {
    expect(register().ok).toBe(true)
    expect(app.current.currentUser.username).toBe('I26200009') // from the matrix number
    expect(app.current.profile).toMatchObject({ matrix_no: 'I26200009', cgpa: null, supervisor_id: null, resume: null })
  })

  it('tells administrators about a new student, who needs a supervisor', () => {
    register()
    expect(notificationsOf('u12')).toEqual([expect.stringMatching(/^Ali Bin Abu signed up.*supervisor/)])
  })

  it('refuses an email or matrix number that is taken', () => {
    expect(register({ email: 'Aisyah@student.usas.edu.my' }).field).toBe('email')
    expect(register({ matrix_no: 'i21200001' }).field).toBe('matrix_no')
    expect(data().users).toHaveLength(initialData.users.length)
  })

  it('lets the admin create accounts without being signed out', () => {
    signIn('admin')
    expect(run('createStudentAccount', studentForm).ok).toBe(true)
    expect(run('createStaffAccount', {
      name: 'Puan Lina', username: 'lina', password: 'intern-2030', email: 'lina@usas.edu.my', staff_no: '0101', department: 'Faculty', title: '',
    }).ok).toBe(true)
    expect(app.current.role).toBe('administrator')
    expect(login('0101', 'intern-2030').ok).toBe(true)
    expect(app.current.role).toBe('staff')
  })

  it('keeps accounts that internship records depend on', () => {
    signIn('admin')
    expect(run('removeAccount', 'u1')).toEqual(refused(/internship records/))
    expect(run('removeAccount', 'u8')).toEqual(refused(/still supervises/))
    expect(run('removeAccount', 'u6').ok).toBe(true)
    expect(student('st6')).toBeUndefined()
    expect(data().applications.some((a) => a.student_id === 'st6')).toBe(false)
  })
})

describe('applying', () => {
  it('needs an approved resume', () => {
    signIn('hafiz')
    expect(run('applyToCompany', 'st8', 'c1', 'Please')).toEqual(refused(/resume must be approved/))
  })

  it('is refused during an internship or for the same company twice', () => {
    signIn('aisyah')
    expect(run('applyToCompany', 'st1', 'c3', 'Please')).toEqual(refused(/active internship/))
    signIn('nurul')
    expect(run('applyToCompany', 'st4', 'c3', 'Please')).toEqual(refused(/already applied/))
  })

  it('needs a supervisor', () => {
    signIn('danial') // approved resume, no supervisor
    expect(run('applyToCompany', 'st6', 'c2', 'Please')).toEqual(refused(/supervisor before you can apply/))
    signIn('rahman')
    run('assignSupervisor', 'st6', 'stf1', null)
    signIn('danial')
    expect(run('applyToCompany', 'st6', 'c2', 'Please').ok).toBe(true)
  })

  it('tells the supervisor', () => {
    signIn('nurul')
    expect(run('applyToCompany', 'st4', 'c1', 'Please').ok).toBe(true)
    expect(notificationsOf('u8')).toEqual(['Nurul Huda Binti Ismail applied to TechNova Solutions Sdn Bhd.'])
  })

  it('is possible again after withdrawing, and still counts as one applicant', () => {
    signIn('nurul')
    const before = company('c3').applicantsCount
    expect(run('withdrawApplication', 'app2').ok).toBe(true)
    expect(run('withdrawApplication', 'app2').ok).toBe(false)
    expect(run('applyToCompany', 'st4', 'c3', 'Again').ok).toBe(true)
    expect(company('c3').applicantsCount).toBe(before)
  })
})

describe('deciding on applications', () => {
  beforeEach(() => { signIn('rahman') })

  it('places a student, pending until the start date', () => {
    expect(place('app1').internship).toMatchObject({ student_id: 'st3', supervisor_id: 'stf1', status: 'pending' })
    expect(application('app1').status).toBe('approved')
    expect(place('app2', { startDate: '2026-06-03' }).internship.status).toBe('ongoing')
  })

  it('needs sensible dates', () => {
    expect(place('app1', { startDate: '' })).toEqual(refused(/both a start and an end/))
    expect(place('app1', { startDate: '2026-06-02' })).toEqual(refused(/before today/))
    expect(place('app1', { endDate: '2026-07-01' })).toEqual(refused(/after the start/))
    expect(application('app1').status).toBe('under_review')
  })

  it('closes the student\'s other open applications', () => {
    run('assignSupervisor', 'st6', 'stf1', null)
    expect(place('app3').ok).toBe(true)
    expect(application('app10').status).toBe('withdrawn')
    expect(place('app10').ok).toBe(false)
  })

  it('stops when the company is full', () => {
    signIn('admin')
    expect(run('saveCompany', { ...companyForm, company_name: 'MIMOS Berhad', openings: '0' }, 'c4').ok).toBe(true)
    signIn('rahman')
    expect(place('app1')).toEqual(refused(/no intake slots/))
  })

  it('is refused for someone else\'s student', () => {
    expect(place('app1', { staffId: 'stf2' })).toEqual(refused(/supervisor has changed/))
    expect(run('rejectApplication', 'app1', 'stf2', 'No')).toEqual(refused(/supervisor has changed/))
    expect(run('markUnderReview', 'app2', 'stf2')).toEqual(refused(/supervisor has changed/))
  })

  it('needs a reason to reject, and the student is told', () => {
    expect(run('rejectApplication', 'app1', 'stf1', '  ').ok).toBe(false)
    expect(run('rejectApplication', 'app1', 'stf1', 'Not this time').ok).toBe(true)
    expect(application('app1')).toMatchObject({ status: 'rejected', review_note: 'Not this time' })
    expect(notificationsOf('u3')).toHaveLength(1)
    expect(run('rejectApplication', 'app1', 'stf1', 'Again').ok).toBe(false)
  })
})

describe('supervisors', () => {
  it('stay as they are, and nobody is told, when the same one is chosen again', () => {
    signIn('admin')
    const before = data().notifications.length
    expect(run('assignSupervisor', 'st3', 'stf1', 'stf1').ok).toBe(true)
    expect(student('st3').supervisor_id).toBe('stf1')
    expect(data().notifications.length).toBe(before)
  })

  it('are refused when someone else changed the student first', () => {
    signIn('admin')
    expect(run('assignSupervisor', 'st3', 'stf4', 'stf2')).toEqual(refused(/supervisor has changed/))
    expect(run('assignSupervisor', 'st3', 'stf4', null)).toEqual(refused(/supervisor has changed/))
    expect(student('st3').supervisor_id).toBe('stf1')
    expect(run('assignSupervisor', 'st3', 'stf4', 'stf1').ok).toBe(true)
  })

  it('can\'t change until the internship is completed and evaluated', () => {
    signIn('farah')
    const remove = () => run('assignSupervisor', 'st1', null, 'stf2')
    expect(remove()).toEqual(refused(/active internship/))
    run('completeInternship', 'int1')
    expect(remove()).toEqual(refused(/must be evaluated/))
    run('saveEvaluation', 'int1', { company_performance_rating: 4, professional_score: 5, suitability_note: 'Good work' })
    expect(remove().ok).toBe(true)
  })
})

describe('internships', () => {
  beforeEach(() => { signIn('rahman') })

  it('go from pending to ongoing to completed, one step at a time', () => {
    const { internship_id: id } = place('app1').internship
    expect(run('completeInternship', id).ok).toBe(false)
    expect(run('startInternship', id).ok).toBe(true)
    expect(run('startInternship', id).ok).toBe(false)
    expect(run('completeInternship', id).ok).toBe(true)
    expect(internship(id).status).toBe('completed')
  })

  it('record the real dates when started or finished early', () => {
    const { internship_id: id } = place('app1').internship
    expect(internship(id).start_date > TODAY).toBe(true)
    run('startInternship', id)
    expect(internship(id).start_date).toBe(TODAY)
    run('completeInternship', 'int1')
    expect(internship('int1').end_date).toBe(TODAY)
  })

  it('end the same day when finished on the day they started', () => {
    const { internship_id: id } = place('app1').internship
    run('startInternship', id)
    run('completeInternship', id)
    expect(internship(id)).toMatchObject({ status: 'completed', start_date: TODAY, end_date: TODAY })
  })


  it('can be cancelled with a reason, which frees the slot and the student', () => {
    const slots = company('c4').slotsLeft
    const { internship_id: id } = place('app1').internship
    expect(company('c4')).toMatchObject({ slotsLeft: slots - 1, internsCount: 1 })
    expect(run('cancelPlacement', id, ' ').ok).toBe(false)
    expect(run('cancelPlacement', id, 'Mistake').ok).toBe(true)
    expect(company('c4')).toMatchObject({ slotsLeft: slots, internsCount: 0 })
    signIn('arjun')
    expect(run('applyToCompany', 'st3', 'c4', 'Again').ok).toBe(true)
  })
})

describe('reviews', () => {
  const stars = (id) => company(id).rating_breakdown
  const reviewsOf = (id) => data().studentReviews.filter((r) => r.internship_id === id)

  it('wait until the internship is completed, then add to the rating', () => {
    signIn('aisyah')
    expect(run('saveReview', 'int1', 5, 'Great')).toEqual(refused(/once your internship is completed/))
    signIn('farah')
    run('completeInternship', 'int1')
    signIn('aisyah')
    expect(run('saveReview', 'int1', 5, 'Great').ok).toBe(true)
    expect(stars('c2')).toEqual([0, 1, 3, 8, 9])
  })

  it('can be corrected without counting twice', () => {
    signIn('meiling') // her 4 stars are part of [1, 2, 3, 6, 6]
    expect(run('saveReview', 'int3', 2, 'Changed my mind').ok).toBe(true)
    expect(stars('c5')).toEqual([1, 3, 3, 5, 6])
    expect(run('saveReview', 'int3', 2, 'New wording').ok).toBe(true)
    expect(stars('c5')).toEqual([1, 3, 3, 5, 6])
    expect(reviewsOf('int3')).toEqual([
      expect.objectContaining({ comment: 'New wording', date_created: '2026-01-28', date_updated: '2026-06-03' }),
    ])
  })

  it('can only be written by the student on the internship', () => {
    signIn('nurul')
    expect(run('saveReview', 'int3', 1, 'Not mine')).toEqual(refused(/Only the student/))
  })
})

describe('evaluations', () => {
  const values = { company_performance_rating: 3, professional_score: 3, suitability_note: 'Corrected' }

  it('can be corrected by the supervisor who wrote them, and nobody else', () => {
    for (const other of ['rahman', 'admin', 'meiling']) {
      signIn(other)
      expect(run('saveEvaluation', 'int3', values), other).toEqual(refused(/Only the supervisor/))
    }
    signIn('farah')
    expect(run('saveEvaluation', 'int3', values).ok).toBe(true)
    expect(data().supervisorComments).toHaveLength(initialData.supervisorComments.length)
    expect(data().supervisorComments.find((c) => c.internship_id === 'int3')).toMatchObject({ ...values, date_updated: '2026-06-03' })
  })

  it('wait until the internship has started', () => {
    signIn('rahman')
    const { internship_id: id } = place('app1').internship
    expect(run('saveEvaluation', id, values)).toEqual(refused(/once it has started/))
  })
})

describe('resumes', () => {
  const upload = async (name) => {
    signIn('hafiz')
    await act(() => app.current.actions.submitResume('st8', new File(['%PDF-1.4'], name)))
    signIn('admin')
    return student('st8').resume
  }
  const review = (resume, approved, note = '') => run('reviewResume', 'st8', resume, { approved, note })
  // Hafiz also needs a supervisor before he can apply
  const supervise = () => run('assignSupervisor', 'st8', 'stf1', null)

  it('must be approved before the student can apply', async () => {
    const first = await upload('cv.pdf')
    expect(notificationsOf('u12')).toEqual(['Hafiz Bin Omar submitted a resume.'])
    expect(review(first, false)).toEqual(refused(/what to change/))
    expect(review(first, false, 'Add your projects').ok).toBe(true)
    expect(student('st8').resume).toMatchObject({ status: 'rejected', note: 'Add your projects' })
    expect(review(await upload('cv2.pdf'), true).ok).toBe(true)
    supervise()
    signIn('hafiz')
    expect(run('applyToCompany', 'st8', 'c1', 'Please').ok).toBe(true)
  })

  it('tell the student what is still missing once approved', async () => {
    review(await upload('cv.pdf'), true)
    expect(notificationsOf('u13')).toEqual([expect.stringMatching(/once you have an academic supervisor/)])
  })

  it('can be replaced while the approved one keeps counting', async () => {
    review(await upload('cv.pdf'), true)
    await upload('cv2.pdf')
    supervise()
    signIn('hafiz')
    expect(run('applyToCompany', 'st8', 'c1', 'Please').ok).toBe(true)
    run('cancelResumeUpdate', 'st8')
    expect(student('st8').resume).toMatchObject({ status: 'approved', file_name: 'cv.pdf' })
  })

  it('can\'t be approved after the student swapped the file', async () => {
    const seen = await upload('cv.pdf')
    await upload('cv2.pdf')
    expect(review(seen, true)).toEqual(refused(/changed their resume/))
  })
})

describe('companies', () => {
  beforeEach(() => { signIn('admin') })

  it('need a unique name and enough slots for current interns', () => {
    expect(run('saveCompany', { ...companyForm, company_name: ' maybank digital ' }).field).toBe('company_name')
    expect(run('saveCompany', companyForm).ok).toBe(true)
    expect(run('saveCompany', { ...companyForm, company_name: 'Maybank Digital', openings: '0' }, 'c2').field).toBe('openings')
  })

  it('can be removed only when nobody has used them', () => {
    expect(run('removeCompany', 'c1').ok).toBe(false)
    expect(run('removeCompany', 'c6').ok).toBe(true)
  })
})

describe('saved data', () => {
  it('is still there after the page is reopened', () => {
    signIn('nurul')
    run('withdrawApplication', 'app2')
    openApp()
    expect(app.current.currentUser.username).toBe('nurul')
    expect(application('app2').status).toBe('withdrawn')
  })

  it('falls back to the demo data when it is damaged', () => {
    for (const saved of ['{broken', '"text"', '{"users":"none"}']) {
      localStorage.setItem('uims.data.v1', saved)
      openApp()
      expect(data(), saved).toBe(initialData)
    }
  })

  it('follows changes made in another tab', () => {
    const newValue = JSON.stringify({ ...initialData, applications: [] })
    change(() => window.dispatchEvent(new StorageEvent('storage', { key: 'uims.data.v1', newValue })))
    expect(data().applications).toEqual([])
  })

  it('goes back to the demo data on reset', () => {
    signIn('nurul')
    run('withdrawApplication', 'app2')
    change(() => app.current.demo.reset())
    expect(data()).toBe(initialData)
  })
})
