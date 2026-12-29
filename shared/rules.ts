// The workflow rules. The server runs them on the database records; the demo runs them in the browser.
// They never change the records they are given: runAction returns new ones.
import { ROLES, APPLICATION_STATUS, INTERNSHIP_STATUS, RESUME_STATUS } from './constants'
import { uid, isOpenApplication, isActiveInternship, isCancelled, canEvaluate, passwordProblem, approvedResume, applyProblem, formatDate } from './workflow'

const APPLICATION_CHANGED = 'This application has changed since you opened it, so nothing was done.'
const STUDENT_CHANGED = 'This student\'s supervisor has changed since you opened this, so nothing was done.'
const INTERNSHIP_CHANGED = 'This internship has changed since you opened it, so nothing was done.'

const normalise = (value) => String(value ?? '').trim().toLowerCase()
const TEMPORARY_PASSWORD_NOTE = { text: 'Your password is temporary. Change it in My Profile.', link: '/app/profile' }
// Demo accounts on the published website (marked is_demo) are shared by visitors, so their passwords stay as they are
const DEMO_PASSWORD = 'Demo accounts share one password, so it can\'t be changed.'
const DEMO_SIGN_IN = 'Visitors sign in to demo accounts with this, so it can\'t be changed.'
const fail = (error: string, field?: string): any => ({ ok: false, error, field })

// Shared by registration and the admin's account forms.
// `userId` is the account being edited, if any
function accountConflict(data: any, form: any, userId?: string) {
  const others = data.users.filter((u: any) => u.user_id !== userId)
  if (others.some((u: any) => normalise(u.username) === normalise(form.username))) return fail('That username is already taken.', 'username')
  if (others.some((u: any) => normalise(u.email) === normalise(form.email))) return fail('That email is already registered.', 'email')
  return null
}

function staffNoConflict(data: any, form: any, userId?: string) {
  const taken = data.staff.some((s: any) => s.user_id !== userId && s.staff_no === form.staff_no.trim())
  return taken ? fail('That staff number is already used.', 'staff_no') : null
}

function matrixConflict(data: any, form: any, userId?: string) {
  const taken = data.students.some((s: any) => s.user_id !== userId && normalise(s.matrix_no) === normalise(form.matrix_no))
  return taken ? fail('That matrix number is already registered.', 'matrix_no') : null
}

const toCgpa = (text: any) => (String(text ?? '').trim() ? Number(text) : null)

// Students have no username of their own: they sign in with their matrix number, so it is their username too
const withMatrixUsername = (form: any) => ({ ...form, username: form.matrix_no.trim().toUpperCase() })
// Lecturers too: theirs is their staff number
const withStaffUsername = (form: any) => ({ ...form, username: form.staff_no.trim() })
const staffConflict = (data: any, form: any, userId?: string) => {
  const conflict = staffNoConflict(data, form, userId) || accountConflict(data, form, userId)
  return conflict?.field === 'username' ? fail('That staff number is already used.', 'staff_no') : conflict
}
// The matrix number is checked first, so a clash shows on the matrix number field
const studentConflict = (data: any, form: any, userId?: string) => {
  const conflict = matrixConflict(data, form, userId) || accountConflict(data, form, userId)
  return conflict?.field === 'username' ? fail('That matrix number is already registered.', 'matrix_no') : conflict
}

// Student records for self-registration and admin-created accounts
// `storePassword` runs only when the account can be made: keeping a password is slow on the server.
// Accounts a demo administrator makes are demo accounts too.
const buildStudentAccount = (data: any, studentForm: any, storePassword: () => string, is_demo = false): any => {
  const form = withMatrixUsername(studentForm)
  const conflict = studentConflict(data, form)
  if (conflict) return conflict
  const password = storePassword()
  const user_id = uid('u')
  return {
    ok: true,
    user: {
      user_id, username: form.username.trim(), password,
      email: form.email.trim(), role: ROLES.STUDENT, name: form.name.trim(), is_demo,
    },
    student: {
      student_id: uid('st'), user_id, matrix_no: form.matrix_no.trim().toUpperCase(), course: form.course,
      cgpa: toCgpa(form.cgpa), phone: form.phone || '', skills: form.skills || [],
      bio: '', supervisor_id: form.supervisor_id || null, // only the admin form sets this
      resume: null,
    },
  }
}

const addStudentAccount = ({ user, student }) => (prev) => ({
  ...prev, users: [...prev.users, user], students: [...prev.students, student],
})

// Demo students are shared by visitors; their records must not take up a real company's places
const demoStudentIds = (data) => {
  const demoUsers = new Set(data.users.filter((u) => u.is_demo).map((u) => u.user_id))
  return new Set(data.students.filter((s) => demoUsers.has(s.user_id)).map((s) => s.student_id))
}

export const slotsLeftAt = (data, companyId) => {
  const openings = data.companies.find((c) => c.company_id === companyId)?.openings || 0
  const demo = demoStudentIds(data)
  const taken = data.internships.filter((i) => i.company_id === companyId && isActiveInternship(i) && !demo.has(i.student_id)).length
  return Math.max(0, openings - taken)
}

// Why a student's supervisor can't change yet: they still have work to do on an internship
export const supervisorLockReason = (data, studentId) => {
  const internships = data.internships.filter((i) => i.student_id === studentId)
  if (internships.some(isActiveInternship)) {
    return 'This student has an active internship. It must be completed or cancelled before their supervisor can change.'
  }
  if (internships.some((i) => canEvaluate(i) && !data.supervisorComments.some((c) => c.internship_id === i.internship_id))) {
    return 'This student\'s internship must be evaluated before their supervisor can change.'
  }
  return null
}

// Why an account can't be removed, or null. Internship records must keep their people.
export const accountLockReason = (data, userId) => {
  const student = data.students.find((s) => s.user_id === userId)
  const member = data.staff.find((s) => s.user_id === userId)
  if (student && data.internships.some((i) => i.student_id === student.student_id)) {
    return 'This student has internship records, so the account can\'t be removed.'
  }
  if (member && data.students.some((s) => s.supervisor_id === member.staff_id)) {
    return 'This staff member still supervises students. Move those students to someone else first.'
  }
  if (member && data.internships.some((i) => i.supervisor_id === member.staff_id)) {
    return 'This staff member has supervised internships, so the account can\'t be removed.'
  }
  return null
}

// Why a company can't be removed, or null
export const companyLockReason = (data, companyId) => {
  const used = [...data.applications, ...data.internships].some((x) => x.company_id === companyId)
  return used ? 'This company has applications or internships, so it can\'t be removed. To stop new placements, lower its intake slots instead.' : null
}

// Students sign in with their matrix number, lecturers with their staff number,
// and administrators (who have neither) with their username
export const signInIdOf = (data, user) => {
  if (user.role === ROLES.STUDENT) return data.students.find((s) => s.user_id === user.user_id)?.matrix_no ?? null
  if (user.role === ROLES.STAFF) return data.staff.find((s) => s.user_id === user.user_id)?.staff_no ?? null
  return user.username
}

export const findSignInUser = (data, typed) => {
  const id = String(typed ?? '').trim().toLowerCase()
  return id ? data.users.find((u) => signInIdOf(data, u)?.toLowerCase() === id) ?? null : null
}

// The figures on the public home page
export const publicStats = (data) => {
  const demo = demoStudentIds(data)
  return {
    companies: data.companies.length,
    openSlots: data.companies.reduce((sum, c) => sum + slotsLeftAt(data, c.company_id), 0),
    placed: new Set(data.internships.filter((i) => !isCancelled(i) && !demo.has(i.student_id)).map((i) => i.student_id)).size,
  }
}

const by = (list, key) => Object.fromEntries(list.map((x) => [x[key], x]))

export const mapsOf = (data) => ({
  users: by(data.users, 'user_id'),
  students: by(data.students, 'student_id'),
  staff: by(data.staff, 'staff_id'),
  companies: by(data.companies, 'company_id'),
  studentByUser: by(data.students, 'user_id'),
  staffByUser: by(data.staff, 'user_id'),
  adminByUser: by(data.administrators, 'user_id'),
})

// Runs one action for the signed-in user. Actions that can be refused return { ok, error, field? }.
// context: {
//   userId        who is acting, or null
//   today         'YYYY-MM-DD'
//   passwords     { store(text), matches(text, stored) }: how passwords are kept
//   discardFile   called with the file_id of a resume that is no longer needed
// }
export function runAction(data, { userId, today, passwords, discardFile }, name, args) {
  let next = data
  const setData = (update) => { next = update(next) }
  const result = actionsFor(data, setData, { currentUserId: userId, today, passwords, removeFile: discardFile })[name](...args)
  return { data: next, result: result ?? { ok: true } }
}

const actionsFor = (data, setData, { currentUserId, today, passwords, removeFile }) => {
  const maps = mapsOf(data)
  // Shortcuts for notification recipients and wording
  const adminIds = data.administrators.map((a) => a.user_id)
  const actingAsDemo = !!maps.users[currentUserId]?.is_demo
  const studentUser = (studentId) => maps.users[maps.students[studentId]?.user_id]
  const staffUser = (staffId) => maps.users[maps.staff[staffId]?.user_id]
  const companyName = (companyId) => maps.companies[companyId]?.company_name
  const applicationOf = (id) => data.applications.find((a) => a.application_id === id)
  const internshipOf = (id) => data.internships.find((i) => i.internship_id === id)
  const setResume = (studentId, resume) => setData((prev) => ({
    ...prev,
    students: prev.students.map((s) => (s.student_id === studentId ? { ...s, resume } : s)),
  }))
  const discardFile = (resume) => { if (resume?.file_id) removeFile(resume.file_id) }
  // Only the student's current supervisor may decide on their applications
  const supervises = (staffId, studentId) => maps.students[studentId]?.supervisor_id === staffId

  // Demo and real accounts don't hear about each other. An account made by this action isn't known yet.
  const sameSide = (user_id) => !maps.users[user_id] || !!maps.users[user_id].is_demo === actingAsDemo

  // notes: { to: user_id(s), text, link }. Nobody is notified about their own action.
  const notify = (...notes) => {
    const created = notes.flatMap(({ to, text, link }) => [to].flat()
      .filter((user_id) => user_id && user_id !== currentUserId && sameSide(user_id))
      .map((user_id) => ({ notification_id: uid('ntf'), user_id, text, link, read: false })))
    if (created.length) setData((prev) => ({ ...prev, notifications: [...prev.notifications, ...created] }))
  }

  return {
    markNotificationsRead: (ids) =>
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (ids.includes(n.notification_id) ? { ...n, read: true } : n)),
      })),

    applyToCompany: (studentId, companyId, motivation) => {
      const problem = applyProblem(data.students.find((s) => s.student_id === studentId))
      if (problem) return fail(problem)
      if (data.internships.some((i) => i.student_id === studentId && isActiveInternship(i))) {
        return fail('You already have an active internship.')
      }
      if (data.applications.some((a) => a.student_id === studentId && a.company_id === companyId &&
        (isOpenApplication(a) || a.status === APPLICATION_STATUS.APPROVED))) {
        return fail('You have already applied to this company.')
      }
      const application = {
        application_id: uid('app'), student_id: studentId, company_id: companyId,
        status: APPLICATION_STATUS.APPLIED, date_applied: today, motivation, reviewed_by: null, review_note: '',
      }
      setData((prev) => ({ ...prev, applications: [...prev.applications, application] }))
      const name = studentUser(studentId)?.name
      notify({ to: staffUser(maps.students[studentId].supervisor_id)?.user_id, text: `${name} applied to ${companyName(companyId)}.`, link: '/app/applications' })
      return { ok: true, application }
    },

    withdrawApplication: (applicationId) => {
      const app = applicationOf(applicationId)
      if (!app || !isOpenApplication(app)) return fail(APPLICATION_CHANGED)
      setData((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.application_id === applicationId ? { ...a, status: APPLICATION_STATUS.WITHDRAWN } : a),
      }))
      notify({
        to: staffUser(maps.students[app.student_id]?.supervisor_id)?.user_id,
        text: `${studentUser(app.student_id)?.name} withdrew their application to ${companyName(app.company_id)}.`,
        link: '/app/applications',
      })
      return { ok: true }
    },

    markUnderReview: (applicationId, staffId) => {
      const app = applicationOf(applicationId)
      if (app?.status !== APPLICATION_STATUS.APPLIED) return fail(APPLICATION_CHANGED)
      if (!supervises(staffId, app.student_id)) return fail(STUDENT_CHANGED)
      setData((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.application_id === applicationId
            ? { ...a, status: APPLICATION_STATUS.UNDER_REVIEW, reviewed_by: staffId } : a),
      }))
      notify({ to: studentUser(app.student_id)?.user_id, text: `Your application to ${companyName(app.company_id)} is under review.`, link: '/app/applications' })
      return { ok: true }
    },

    // Staff take unsupervised students; admins can assign, change or clear (null) a supervisor.
    // `from` is the supervisor the person saw; someone else may have changed it since.
    assignSupervisor: (studentId, staffId, from) => {
      const student = data.students.find((s) => s.student_id === studentId)
      if (!student || (student.supervisor_id || null) !== (from || null)) return fail(STUDENT_CHANGED)
      if ((student.supervisor_id || null) === (staffId || null)) return { ok: true }
      if (student?.supervisor_id && student.supervisor_id !== staffId) {
        const reason = supervisorLockReason(data, studentId)
        if (reason) return fail(reason)
      }
      setData((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.student_id === studentId ? { ...s, supervisor_id: staffId } : s)),
      }))
      const user = studentUser(studentId)
      const supervisor = staffUser(staffId)
      notify(
        { to: user?.user_id, text: supervisor ? `${supervisor.name} is now your academic supervisor.` : 'You no longer have a supervisor. A new one will be assigned.', link: '/app' },
        { to: supervisor?.user_id, text: `${user?.name} was assigned to you.`, link: '/app/students' },
        { to: staffUser(student?.supervisor_id)?.user_id, text: `You no longer supervise ${user?.name}.`, link: '/app/students' },
        { to: supervisor ? null : adminIds, text: `${user?.name} no longer has a supervisor. Please assign a new one.`, link: '/app/users' },
      )
      return { ok: true }
    },

    // Staff assigns a student to the company, which creates an internship
    assignToCompany: (applicationId, { staffId, startDate, endDate, note }) => {
      const app = data.applications.find((a) => a.application_id === applicationId)
      if (!app || !isOpenApplication(app)) return fail(APPLICATION_CHANGED)
      if (!supervises(staffId, app.student_id)) return fail(STUDENT_CHANGED)
      if (!startDate || !endDate) return fail('Please choose both a start and an end date.')
      if (startDate < today) return fail(`The start date can't be before today (${formatDate(today)}).`)
      if (endDate <= startDate) return fail('The end date must be after the start date.')
      if (data.internships.some((i) => i.student_id === app.student_id && isActiveInternship(i))) {
        return fail('This student already has an active internship.')
      }
      if (slotsLeftAt(data, app.company_id) === 0) return fail('This company has no intake slots left.')
      const internship = {
        internship_id: uid('int'),
        student_id: app.student_id,
        supervisor_id: staffId, // the assigning staff is the academic supervisor
        company_id: app.company_id,
        status: startDate > today ? INTERNSHIP_STATUS.PENDING : INTERNSHIP_STATUS.ONGOING,
        start_date: startDate,
        end_date: endDate,
      }
      setData((prev) => ({
        ...prev,
        applications: prev.applications.map((a) => {
          if (a.application_id === applicationId) {
            return { ...a, status: APPLICATION_STATUS.APPROVED, reviewed_by: staffId, review_note: note || 'Assigned to company.' }
          }
          // The student is placed, so their other open applications are closed
          if (a.student_id === app.student_id && isOpenApplication(a)) {
            return { ...a, status: APPLICATION_STATUS.WITHDRAWN, review_note: 'Closed automatically: placed at another company.' }
          }
          return a
        }),
        internships: [...prev.internships, internship],
      }))
      const closedOthers = data.applications.some((a) => a.student_id === app.student_id && a.application_id !== applicationId && isOpenApplication(a))
      notify({
        to: studentUser(app.student_id)?.user_id,
        text: `You have a place at ${companyName(app.company_id)}!${closedOthers ? ' Your other open applications were closed.' : ''}`,
        link: '/app/internship',
      })
      return { ok: true, internship }
    },

    rejectApplication: (applicationId, staffId, note) => {
      const app = applicationOf(applicationId)
      if (!app || !isOpenApplication(app)) return fail(APPLICATION_CHANGED)
      if (!supervises(staffId, app.student_id)) return fail(STUDENT_CHANGED)
      if (!note.trim()) return fail('Tell the student why, so they know what to do next.')
      setData((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.application_id === applicationId
            ? { ...a, status: APPLICATION_STATUS.REJECTED, reviewed_by: staffId, review_note: note.trim() } : a),
      }))
      notify({ to: studentUser(app.student_id)?.user_id, text: `Your application to ${companyName(app.company_id)} was not successful. Read the feedback.`, link: '/app/applications' })
      return { ok: true }
    },

    startInternship: (internshipId) => {
      const intn = internshipOf(internshipId)
      if (intn?.status !== INTERNSHIP_STATUS.PENDING) return fail(INTERNSHIP_CHANGED)
      setData((prev) => ({
        ...prev,
        internships: prev.internships.map((i) =>
          // Started early: the record keeps the day it really started
          i.internship_id === internshipId ? { ...i, status: INTERNSHIP_STATUS.ONGOING, start_date: i.start_date > today ? today : i.start_date } : i),
      }))
      notify({ to: studentUser(intn.student_id)?.user_id, text: `Your internship at ${companyName(intn.company_id)} has started.`, link: '/app/internship' })
      return { ok: true }
    },

    completeInternship: (internshipId) => {
      const intn = internshipOf(internshipId)
      if (intn?.status !== INTERNSHIP_STATUS.ONGOING) return fail(INTERNSHIP_CHANGED)
      setData((prev) => ({
        ...prev,
        internships: prev.internships.map((i) =>
          // Finished early: the record keeps the day it really ended (an end date must come after the start)
          i.internship_id === internshipId
            ? { ...i, status: INTERNSHIP_STATUS.COMPLETED, end_date: i.end_date > today && today > i.start_date ? today : i.end_date } : i),
      }))
      notify({ to: studentUser(intn.student_id)?.user_id, text: `Your internship at ${companyName(intn.company_id)} is complete. You can now review the company.`, link: '/app/internship' })
      return { ok: true }
    },

    // For a placement made by mistake, or a student who leaves. Frees the slot, the student
    // and the application, so they can apply again, even to the same company.
    cancelPlacement: (internshipId, reason) => {
      const intn = internshipOf(internshipId)
      if (!intn || !isActiveInternship(intn)) return fail(INTERNSHIP_CHANGED)
      if (!reason.trim()) return fail('Tell the student why the placement is cancelled.')
      setData((prev) => ({
        ...prev,
        internships: prev.internships.map((i) =>
          i.internship_id === internshipId ? { ...i, status: INTERNSHIP_STATUS.TERMINATED, end_reason: reason.trim() } : i),
        applications: prev.applications.map((a) =>
          a.student_id === intn.student_id && a.company_id === intn.company_id && a.status === APPLICATION_STATUS.APPROVED
            ? { ...a, status: APPLICATION_STATUS.WITHDRAWN, review_note: `Placement cancelled: ${reason.trim()}` } : a),
      }))
      notify({ to: studentUser(intn.student_id)?.user_id, text: `Your placement at ${companyName(intn.company_id)} was cancelled. Read the reason.`, link: '/app/internship' })
      return { ok: true }
    },

    // The student reviews the company, or corrects their review later
    saveReview: (internshipId, rating, comment) => {
      const internship = internshipOf(internshipId)
      if (internship?.status !== INTERNSHIP_STATUS.COMPLETED) return fail('You can review the company once your internship is completed.')
      if (internship.student_id !== maps.studentByUser[currentUserId]?.student_id) return fail('Only the student on this internship can review it.')
      const previous = data.studentReviews.find((r) => r.internship_id === internshipId)
      const review = previous
        ? { ...previous, rating, comment, date_updated: today }
        : { review_id: uid('rev'), internship_id: internshipId, rating, comment, date_created: today }
      // Each star's count changes only when the rating does. Seeded reviews are already in the seeded counts.
      const recount = (n, stars) => n + (stars === rating ? 1 : 0) - (stars === previous?.rating ? 1 : 0)
      setData((prev) => ({
        ...prev,
        studentReviews: previous
          ? prev.studentReviews.map((r) => (r.review_id === review.review_id ? review : r))
          : [...prev.studentReviews, review],
        companies: prev.companies.map((c) => (c.company_id === internship.company_id
          ? { ...c, rating_breakdown: c.rating_breakdown.map((n, idx) => recount(n, idx + 1)) }
          : c)),
      }))
      notify({ to: staffUser(maps.students[internship.student_id]?.supervisor_id)?.user_id, text: `${studentUser(internship.student_id)?.name} ${previous ? 'changed their review of' : 'reviewed'} ${companyName(internship.company_id)}.`, link: '/app/students' })
      return { ok: true }
    },

    // The supervisor evaluates an internship, or corrects their evaluation later
    saveEvaluation: (internshipId, { company_performance_rating, professional_score, suitability_note }) => {
      const internship = internshipOf(internshipId)
      if (!internship || !canEvaluate(internship)) return fail('You can evaluate this internship once it has started.')
      if (internship.supervisor_id !== maps.staffByUser[currentUserId]?.staff_id) return fail('Only the supervisor of this internship can evaluate it.')
      const previous = data.supervisorComments.find((c) => c.internship_id === internshipId)
      const values = { company_performance_rating, professional_score, suitability_note }
      const comment = previous
        ? { ...previous, ...values, date_updated: today }
        : { comment_id: uid('cmt'), internship_id: internshipId, ...values, date_created: today }
      setData((prev) => ({
        ...prev,
        supervisorComments: previous
          ? prev.supervisorComments.map((c) => (c.comment_id === comment.comment_id ? comment : c))
          : [...prev.supervisorComments, comment],
      }))
      notify({ to: studentUser(internship.student_id)?.user_id, text: `Your supervisor ${previous ? 'updated the evaluation of' : 'evaluated'} your internship at ${companyName(internship.company_id)}.`, link: '/app/internship' })
      return { ok: true }
    },

    // Admin registers a company, or with `companyId` corrects one
    saveCompany: (form, companyId) => {
      if (data.companies.some((c) => c.company_id !== companyId && normalise(c.company_name) === normalise(form.company_name))) {
        return fail('This company is already registered.', 'company_name')
      }
      const openings = Number(form.openings)
      const demo = demoStudentIds(data)
      const taken = data.internships.filter((i) => i.company_id === companyId && isActiveInternship(i) && !demo.has(i.student_id)).length
      if (openings < taken) return fail(`${taken} student${taken === 1 ? ' is' : 's are'} placed here now`, 'openings')
      const details = {
        company_name: form.company_name.trim(), address: form.address.trim(), field_of_work: form.field_of_work.trim(),
        contact_person: form.contact_person.trim(), email: form.email.trim(), website: form.website.trim(), size: form.size.trim(),
        openings, description: form.description.trim(),
        salary_min: form.salary_min ? Number(form.salary_min) : null,
        salary_max: form.salary_max ? Number(form.salary_max) : null,
        criteria: form.criteria, skills: form.skills,
      }
      setData((prev) => ({
        ...prev,
        companies: companyId
          ? prev.companies.map((c) => (c.company_id === companyId ? { ...c, ...details } : c))
          : [...prev.companies, { company_id: uid('c'), registered_by: maps.adminByUser[currentUserId]?.admin_id, ...details, rating_breakdown: [0, 0, 0, 0, 0] }],
      }))
      return { ok: true }
    },

    removeCompany: (companyId) => {
      const reason = companyLockReason(data, companyId)
      if (reason) return fail(reason)
      setData((prev) => ({ ...prev, companies: prev.companies.filter((c) => c.company_id !== companyId) }))
      return { ok: true }
    },

    // Admin creates a student account (the admin stays signed in)
    createStudentAccount: (form) => {
      const account = buildStudentAccount(data, form, () => passwords.store(form.password), actingAsDemo)
      if (account.ok) {
        setData(addStudentAccount(account))
        if (actingAsDemo) notify({ to: account.user.user_id, ...TEMPORARY_PASSWORD_NOTE })
      }
      return account
    },

    // Admin creates a staff account
    createStaffAccount: (staffForm) => {
      const form = withStaffUsername(staffForm)
      const conflict = staffConflict(data, form)
      if (conflict) return conflict
      const user_id = uid('u')
      const newUser = {
        user_id, username: form.username.trim(), password: passwords.store(form.password),
        email: form.email.trim(), role: ROLES.STAFF, name: form.name.trim(), is_demo: actingAsDemo,
      }
      const staffRec = { staff_id: uid('stf'), user_id, staff_no: form.staff_no.trim(), department: form.department, title: form.title || 'Lecturer' }
      setData((prev) => ({ ...prev, users: [...prev.users, newUser], staff: [...prev.staff, staffRec] }))
      notify({ to: user_id, ...TEMPORARY_PASSWORD_NOTE })
      return { ok: true, user: newUser, staff: staffRec }
    },

    // Admin corrects an account. A password is only given when it is being reset.
    updateAccount: (userId, changes) => {
      const user = maps.users[userId]
      if (!user) return fail('This account no longer exists.')
      const isStudent = user.role === ROLES.STUDENT
      const form = isStudent ? withMatrixUsername(changes) : withStaffUsername(changes)
      const conflict = isStudent ? studentConflict(data, form, userId) : staffConflict(data, form, userId)
      if (conflict) return conflict
      if (form.password && actingAsDemo) return fail(DEMO_PASSWORD, 'password')
      if (actingAsDemo) {
        const signInId = isStudent ? 'matrix_no' : 'staff_no'
        if (normalise(form[signInId]) !== normalise(signInIdOf(data, user))) return fail(DEMO_SIGN_IN, signInId)
      }
      const account = {
        ...user, name: form.name.trim(), username: form.username.trim(), email: form.email.trim(),
        password: form.password ? passwords.store(form.password) : user.password,
      }
      const studentPatch = { matrix_no: form.matrix_no.trim().toUpperCase(), course: form.course, cgpa: toCgpa(form.cgpa) }
      const staffPatch = { staff_no: form.staff_no.trim(), department: form.department, title: form.title.trim() || 'Lecturer' }
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.user_id === userId ? account : u)),
        students: prev.students.map((s) => (s.user_id === userId ? { ...s, ...studentPatch } : s)),
        staff: prev.staff.map((s) => (s.user_id === userId ? { ...s, ...staffPatch } : s)),
      }))
      if (form.password && (actingAsDemo || user.role !== ROLES.STUDENT)) notify({ to: userId, ...TEMPORARY_PASSWORD_NOTE })
      return { ok: true, user: account }
    },

    // Administrators keep their own details up to date
    updateOwnDetails: (form) => {
      const conflict = accountConflict(data, form, currentUserId)
      if (conflict) return conflict
      if (actingAsDemo && normalise(form.username) !== normalise(maps.users[currentUserId].username)) return fail(DEMO_SIGN_IN, 'username')
      const details = { name: form.name.trim(), username: form.username.trim(), email: form.email.trim() }
      setData((prev) => ({ ...prev, users: prev.users.map((u) => (u.user_id === currentUserId ? { ...u, ...details } : u)) }))
      return { ok: true }
    },

    // Admin removes an account that has no internship records
    removeAccount: (userId) => {
      const reason = accountLockReason(data, userId)
      if (reason) return fail(reason)
      const student = maps.studentByUser[userId]
      const staffId = maps.staffByUser[userId]?.staff_id
      discardFile(student?.resume)
      discardFile(student?.resume?.approved_version)
      setData((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.user_id !== userId),
        students: prev.students.filter((s) => s.user_id !== userId),
        staff: prev.staff.filter((s) => s.user_id !== userId),
        applications: prev.applications
          .filter((a) => a.student_id !== student?.student_id)
          .map((a) => (staffId && a.reviewed_by === staffId ? { ...a, reviewed_by: null } : a)),
        notifications: prev.notifications.filter((n) => n.user_id !== userId),
      }))
      return { ok: true }
    },

    changePassword: (current, next) => {
      if (actingAsDemo) return fail(DEMO_PASSWORD, 'next')
      if (!passwords.matches(current, maps.users[currentUserId].password)) return fail('That is not your current password', 'current')
      const idNumber = maps.studentByUser[currentUserId]?.matrix_no ?? maps.staffByUser[currentUserId]?.staff_no
      const problem = passwordProblem(next, maps.users[currentUserId].username, idNumber)
      if (problem) return fail(problem, 'next')
      if (next === current) return fail('Choose a password you are not already using', 'next')
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.user_id === currentUserId ? { ...u, password: passwords.store(next) } : u)),
      }))
      return { ok: true }
    },

    // `file` is { file_id, file_name, size }: the file itself is stored before this runs.
    // While a replacement is checked, the approved resume stays in `approved_version` and still counts.
    submitResume: (studentId, file) => {
      const previous = data.students.find((s) => s.student_id === studentId)?.resume
      const approved_version = approvedResume(previous)
      if (previous !== approved_version) discardFile(previous)
      const resume = {
        file_name: file.file_name, size: file.size, file_id: file.file_id,
        status: RESUME_STATUS.SUBMITTED, date_submitted: today, note: '',
        previous_note: previous === approved_version ? '' : previous?.note || previous?.previous_note || '',
        approved_version,
      }
      setResume(studentId, resume)
      notify({ to: adminIds, text: `${studentUser(studentId)?.name} submitted ${approved_version ? 'an updated' : 'a'} resume.`, link: '/app/resumes' })
      return { ok: true }
    },

    // Student drops a replacement that isn't approved and goes back to the approved resume
    cancelResumeUpdate: (studentId) => {
      const resume = data.students.find((s) => s.student_id === studentId)?.resume
      if (!resume?.approved_version) return
      discardFile(resume)
      setResume(studentId, resume.approved_version)
    },

    // Admin approves a resume, or asks for a new one with feedback.
    // `reviewed` is the resume the admin looked at; the student may have replaced it since.
    reviewResume: (studentId, reviewed, { approved, note }) => {
      const resume = data.students.find((s) => s.student_id === studentId)?.resume
      if (resume?.status !== RESUME_STATUS.SUBMITTED || resume.file_id !== reviewed.file_id) {
        return fail('The student has changed their resume since you opened it. Close this and open it again.')
      }
      if (!approved && !note.trim()) return fail('Tell the student what to change.')
      if (approved) discardFile(resume.approved_version)
      setResume(studentId, {
        ...resume,
        status: approved ? RESUME_STATUS.APPROVED : RESUME_STATUS.REJECTED,
        note: note.trim(),
        approved_version: approved ? null : resume.approved_version,
      })
      const isUpdate = !!resume.approved_version
      const supervised = !!maps.students[studentId]?.supervisor_id // applying also needs a supervisor
      notify({
        to: studentUser(studentId)?.user_id,
        text: !approved ? 'Your resume needs changes. Read the feedback and upload a new one.'
          : isUpdate ? 'Your updated resume was approved.'
            : supervised ? 'Your resume was approved. You can now apply to companies.'
              : 'Your resume was approved. You can apply to companies once you have an academic supervisor.',
        link: approved && !isUpdate && supervised ? '/app/browse' : '/app/profile',
      })
      return { ok: true }
    },

    updateStudentProfile: (studentId, patch) =>
      setData((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.student_id === studentId ? { ...s, ...patch } : s)),
      })),

    acceptPdpaNotice: () => {
      const student = maps.studentByUser[currentUserId]
      if (!student) return fail('Only students have a privacy notice to acknowledge.')
      setData((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.student_id === student.student_id ? { ...s, pdpa_consent_at: today } : s)),
      }))
      return { ok: true }
    },

    submitLogbook: (internshipId, { weekNumber, hoursLogged, summary }) => {
      const intn = internshipOf(internshipId)
      const student = maps.studentByUser[currentUserId]
      if (!intn || intn.student_id !== student?.student_id) return fail('This is not your internship.')
      if (!isActiveInternship(intn)) return fail('You can add logbook entries while the internship is active.')
      const entries = data.weeklyLogbooks || []
      const existing = entries.find((l) => l.internship_id === internshipId && l.week_number === weekNumber)
      if (existing && existing.status !== 'needs_revision') {
        return fail(`Week ${weekNumber} already has an entry.`)
      }
      const entry = existing
        ? { ...existing, summary, hours_logged: hoursLogged, status: 'submitted', submitted_at: today, reviewed_at: null }
        : {
          logbook_id: uid('lb'), internship_id: internshipId, week_number: weekNumber,
          summary, hours_logged: hoursLogged, status: 'submitted', supervisor_note: '',
          submitted_at: today, reviewed_at: null,
        }
      setData((prev) => ({
        ...prev,
        weeklyLogbooks: existing
          ? (prev.weeklyLogbooks || []).map((l) => (l.logbook_id === existing.logbook_id ? entry : l))
          : [...(prev.weeklyLogbooks || []), entry],
      }))
      notify({
        to: staffUser(intn.supervisor_id)?.user_id,
        text: `${studentUser(intn.student_id)?.name} ${existing ? 'resubmitted' : 'submitted'} week ${weekNumber} logbook.`,
        link: '/app/students',
      })
      return { ok: true, logbook: entry }
    },

    reviewLogbook: (logbookId, { decision, note }) => {
      const entry = (data.weeklyLogbooks || []).find((l) => l.logbook_id === logbookId)
      if (!entry) return fail('This logbook entry no longer exists.')
      const intn = internshipOf(entry.internship_id)
      const staff = maps.staffByUser[currentUserId]
      if (!intn || intn.supervisor_id !== staff?.staff_id) return fail('Only the supervisor of this internship can review it.')
      if (entry.status !== 'submitted') return fail('This logbook entry has already been reviewed.')
      if (decision === 'needs_revision' && !note.trim()) return fail('Tell the student what to revise.')
      setData((prev) => ({
        ...prev,
        weeklyLogbooks: (prev.weeklyLogbooks || []).map((l) => (
          l.logbook_id === logbookId
            ? { ...l, status: decision, supervisor_note: note.trim(), reviewed_at: today }
            : l
        )),
      }))
      notify({
        to: studentUser(intn.student_id)?.user_id,
        text: decision === 'approved'
          ? `Your week ${entry.week_number} logbook was approved.`
          : `Your week ${entry.week_number} logbook needs revision.`,
        link: '/app/internship',
      })
      return { ok: true }
    },

    saveIndustryEvaluation: (internshipId, form) => {
      const intn = internshipOf(internshipId)
      const staff = maps.staffByUser[currentUserId]
      if (!intn || intn.supervisor_id !== staff?.staff_id) return fail('Only the supervisor of this internship can record this evaluation.')
      const previous = (data.industryEvaluations || []).find((e) => e.internship_id === internshipId)
      const evaluation = {
        evaluation_id: previous?.evaluation_id || uid('iev'), internship_id: internshipId,
        supervisor_name: form.supervisor_name, supervisor_email: form.supervisor_email,
        technical_score: form.technical_score, work_ethic_score: form.work_ethic_score,
        communication_score: form.communication_score, feedback_note: form.feedback_note,
        submitted_at: today,
      }
      setData((prev) => ({
        ...prev,
        industryEvaluations: previous
          ? (prev.industryEvaluations || []).map((e) => (e.internship_id === internshipId ? evaluation : e))
          : [...(prev.industryEvaluations || []), evaluation],
      }))
      notify({
        to: studentUser(intn.student_id)?.user_id,
        text: 'Your industry supervisor evaluation was recorded.',
        link: '/app/internship',
      })
      return { ok: true }
    },
  }
}
