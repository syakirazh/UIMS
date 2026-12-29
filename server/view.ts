// What each person receives. Anything left out here never leaves the server.
import { ROLES } from '../shared/constants.js'
import { isCancelled, isOpenApplication } from '../shared/workflow.js'
import { slotsLeftAt } from '../shared/rules.js'
import { demoRecords, demoStudentIds, isDemoStudent, withoutDemoCompanies } from './demo.js'

const withoutPassword = ({ password, ...user }) => user
const nameOnly = ({ user_id, role, name }) => ({ user_id, role, name })

const withCounts = (data) => {
  const demo = demoStudentIds(data)
  return (c) => ({
    ...c,
    // People, not applications: someone may apply again after withdrawing
    applicantsCount: new Set(data.applications.filter((a) => a.company_id === c.company_id && !demo.has(a.student_id)).map((a) => a.student_id)).size,
    internsCount: data.internships.filter((i) => i.company_id === c.company_id && !isCancelled(i) && !demo.has(i.student_id)).length,
    slotsLeft: slotsLeftAt(data, c.company_id),
  })
}

export function viewFor(all, user) {
  // A demo account sees only demo records; company counts leave out demo students' records
  const data = user.is_demo ? demoRecords(all) : all
  const mine = { notifications: data.notifications.filter((n) => n.user_id === user.user_id) }
  if (user.role === ROLES.ADMIN) {
    const companies = user.is_demo ? all.companies.map(withCounts(all)) : data.companies
    return { ...data, ...mine, companies, users: data.users.map(withoutPassword) }
  }
  const counted = user.is_demo ? all : withoutDemoCompanies(all)
  const view = user.role === ROLES.STAFF ? staffView(data, user) : studentView(data, user)
  return { ...view, companies: counted.companies.map(withCounts(all)), ...mine, administrators: [] }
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
    weeklyLogbooks: (data.weeklyLogbooks || []).filter((l) => own.has(l.internship_id)),
    industryEvaluations: (data.industryEvaluations || []).filter((e) => own.has(e.internship_id)),
    academicHistory: (data.academicHistory || []).filter((h) => h.student_id === me.student_id),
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
    weeklyLogbooks: (data.weeklyLogbooks || []).filter((l) => shown.has(l.internship_id)),
    industryEvaluations: (data.industryEvaluations || []).filter((e) => shown.has(e.internship_id)),
    academicHistory: (data.academicHistory || []).filter((h) => known.has(h.student_id)),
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
