// What each person receives. Anything left out here never leaves the server.
import { ROLES } from '../shared/constants.js'
import { isCancelled, isOpenApplication } from '../shared/workflow.js'
import { slotsLeftAt } from '../shared/rules.js'
import { withoutDemo } from '../shared/demo.js'
import { demoRecords, isDemoStudent } from './demo.js'

const withoutPassword = ({ password, ...user }) => user
const nameOnly = ({ user_id, role, name }) => ({ user_id, role, name })

const withCounts = (data) => (c) => ({
  ...c,
  // People, not applications: someone may apply again after withdrawing
  applicantsCount: new Set(data.applications.filter((a) => a.company_id === c.company_id).map((a) => a.student_id)).size,
  internsCount: data.internships.filter((i) => i.company_id === c.company_id && !isCancelled(i)).length,
  slotsLeft: slotsLeftAt(data, c.company_id),
})

// Stars from demo students, which are not part of the company's own record
const withDemoStars = (demo) => (c) => {
  const here = new Set(demo.internships.filter((i) => i.company_id === c.company_id).map((i) => i.internship_id))
  const ratings = demo.studentReviews.filter((r) => here.has(r.internship_id)).map((r) => r.rating)
  return ratings.length ? { ...c, rating_breakdown: c.rating_breakdown.map((n, i) => n + ratings.filter((r) => r === i + 1).length) } : c
}

export function viewFor(all, user) {
  const mine = { notifications: all.notifications.filter((n) => n.user_id === user.user_id) }
  // Real administrators also receive the demo records, to look after them. Their pages keep those apart.
  if (user.role === ROLES.ADMIN && !user.is_demo) return { ...all, ...mine, users: all.users.map(withoutPassword) }

  // A demo account sees only demo records, but companies are counted with everyone's applications and interns
  const data = user.is_demo ? demoRecords(all) : withoutDemo(all)
  const companies = user.is_demo ? data.companies.map(withCounts(all)).map(withDemoStars(data)) : data.companies.map(withCounts(data))
  if (user.role === ROLES.ADMIN) return { ...data, ...mine, companies, users: data.users.map(withoutPassword) }
  const view = user.role === ROLES.STAFF ? staffView(data, user) : studentView(data, user)
  return { ...view, ...mine, companies, administrators: [] }
}

// A student: their own records, and unsigned reviews by past interns
function studentView(data, user) {
  const me = data.students.find((s) => s.user_id === user.user_id)
  const internships = data.internships.filter((i) => i.student_id === me.student_id)
  const own = new Set(internships.map((i) => i.internship_id))
  const reviewed = new Set(data.studentReviews.map((r) => r.internship_id))
  const staffIds = new Set([me.supervisor_id, ...internships.map((i) => i.supervisor_id)])
  const staff = data.staff.filter((s) => staffIds.has(s.staff_id))
  const staffUsers = new Set(staff.map((s) => s.user_id))

  return {
    users: [withoutPassword(user), ...data.users.filter((u) => staffUsers.has(u.user_id)).map(nameOnly)],
    students: [me],
    staff,
    applications: data.applications.filter((a) => a.student_id === me.student_id),
    internships: [
      ...internships,
      // Only enough to show a review under its company: no names, dates or supervisors
      ...data.internships.filter((i) => reviewed.has(i.internship_id) && !own.has(i.internship_id))
        .map(({ internship_id, company_id, status }) => ({ internship_id, company_id, status })),
    ],
    studentReviews: data.studentReviews,
    supervisorComments: data.supervisorComments.filter((c) => own.has(c.internship_id)),
  }
}

// Staff: students they supervise or have placed, and basic details of students without a supervisor
function staffView(data, user) {
  const me = data.staff.find((s) => s.user_id === user.user_id)
  const placed = new Set(data.internships.filter((i) => i.supervisor_id === me.staff_id).map((i) => i.student_id))
  const known = new Set(data.students.filter((s) => s.supervisor_id === me.staff_id || placed.has(s.student_id)).map((s) => s.student_id))
  const free = new Set(data.students.filter((s) => !s.supervisor_id && !known.has(s.student_id)).map((s) => s.student_id))

  const students = data.students.filter((s) => known.has(s.student_id) || free.has(s.student_id))
    .map((s) => (known.has(s.student_id) ? s : { ...s, phone: '', bio: '', skills: [], cgpa: null, resume: null }))
  const internships = data.internships.filter((i) => known.has(i.student_id))
  const shown = new Set(internships.map((i) => i.internship_id))
  const studentUsers = new Set(students.map((s) => s.user_id))

  return {
    users: data.users.filter((u) => u === user || u.role === ROLES.STAFF || studentUsers.has(u.user_id))
      .map((u) => (u === user || u.role === ROLES.STUDENT ? withoutPassword(u) : nameOnly(u))),
    students,
    staff: data.staff,
    applications: data.applications.filter((a) => known.has(a.student_id) || (free.has(a.student_id) && isOpenApplication(a)))
      .map((a) => (known.has(a.student_id) ? a : { ...a, motivation: '', review_note: '' })),
    internships,
    studentReviews: data.studentReviews.filter((r) => shown.has(r.internship_id)),
    supervisorComments: data.supervisorComments.filter((c) => shown.has(c.internship_id)),
  }
}

// The student, their current supervisor and administrators may open a resume
export function mayOpenResume(data, user, studentId) {
  if (user.is_demo && !isDemoStudent(data, studentId)) return false
  if (user.role === ROLES.ADMIN) return true
  const student = data.students.find((s) => s.student_id === studentId)
  if (user.role === ROLES.STUDENT) return student?.user_id === user.user_id
  return !!student?.supervisor_id && data.staff.find((s) => s.staff_id === student.supervisor_id)?.user_id === user.user_id
}
