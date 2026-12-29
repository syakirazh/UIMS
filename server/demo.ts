// Accounts marked is_demo see and change only demo records, plus every company so demo
// students can apply; the only change they may make to a real company is a review's rating.
import { ID_OF } from './records.js'

const idsWhere = (list, key, keep) => new Set(list.filter(keep).map((r) => r[key]))

// The ids of the demo records in `data`
function demoIds(data) {
  const users = idsWhere(data.users, 'user_id', (u) => u.is_demo)
  const ofUsers = (list, key) => idsWhere(list, key, (r) => users.has(r.user_id))
  const students = ofUsers(data.students, 'student_id')
  const admins = ofUsers(data.administrators, 'admin_id')
  return {
    users, students, admins,
    staff: ofUsers(data.staff, 'staff_id'),
    internships: idsWhere(data.internships, 'internship_id', (i) => students.has(i.student_id)),
    companies: idsWhere(data.companies, 'company_id', (c) => admins.has(c.registered_by)),
  }
}

const noneOr = (ids, id) => id == null || ids.has(id)

// Whether a record, and the people it points to, belong to the demo
const IS_DEMO = {
  users: (ids, u) => ids.users.has(u.user_id),
  staff: (ids, s) => ids.users.has(s.user_id),
  administrators: (ids, a) => ids.users.has(a.user_id),
  students: (ids, s) => ids.users.has(s.user_id) && noneOr(ids.staff, s.supervisor_id),
  companies: (ids, c) => ids.companies.has(c.company_id),
  applications: (ids, a) => ids.students.has(a.student_id) && noneOr(ids.staff, a.reviewed_by),
  internships: (ids, i) => ids.students.has(i.student_id) && noneOr(ids.staff, i.supervisor_id),
  studentReviews: (ids, r) => ids.internships.has(r.internship_id),
  supervisorComments: (ids, c) => ids.internships.has(c.internship_id),
  notifications: (ids, n) => ids.users.has(n.user_id),
  weeklyLogbooks: (ids, l) => ids.internships.has(l.internship_id),
  industryEvaluations: (ids, e) => ids.internships.has(e.internship_id),
}

// Which records a demo account receives: everything of the demo people, even what a real
// account did to them. A real administrator may, say, give a demo student a real supervisor.
const SHOWN = {
  ...IS_DEMO,
  students: (ids, s) => ids.users.has(s.user_id),
  applications: (ids, a) => ids.students.has(a.student_id),
  internships: (ids, i) => ids.students.has(i.student_id),
}

// A demo student's review adds to the company's rating, and changes nothing else about it
const onlyRatingChanged = (key, before, after) => key === 'companies' && before && after &&
  JSON.stringify({ ...before, rating_breakdown: null }) === JSON.stringify({ ...after, rating_breakdown: null })

// Whether the rules changed anything that isn't demo data: what was there before, and what replaces it
export function touchesRealRecords(before: any, after: any) {
  const was = demoIds(before)
  const now = demoIds(after)
  return Object.entries(IS_DEMO).some(([key, isDemo]) => {
    if (before[key] === after[key]) return false
    const id = ID_OF[key] as string
    const old = new Map<any, any>(before[key].map((r: any) => [r[id], r]))
    const kept = new Map<any, any>(after[key].map((r: any) => [r[id], r]))
    const changed = [...after[key].filter((r: any) => old.get(r[id]) !== r), ...before[key].filter((r: any) => kept.get(r[id]) !== r)]
    return changed.some((r: any) => {
      const [previous, next] = [old.get(r[id]), kept.get(r[id])]
      if (onlyRatingChanged(key, previous, next)) return false
      return !(previous ? isDemo(was, previous) : true) || !(next ? isDemo(now, next) : true)
    })
  })
}

// What a demo account receives: the demo records and every company
export function demoRecords(data) {
  const ids = demoIds(data)
  const keep = Object.fromEntries(Object.entries(SHOWN).map(([key, shown]) => [key, data[key].filter((r) => shown(ids, r))]))
  return { ...data, ...keep, companies: data.companies }
}

// Real students and staff don't see companies that only exist for the demo
export function withoutDemoCompanies(data) {
  const { companies } = demoIds(data)
  return companies.size ? { ...data, companies: data.companies.filter((c) => !companies.has(c.company_id)) } : data
}

export const isDemoStudent = (data, studentId) => demoIds(data).students.has(studentId)
export const demoStudentIds = (data) => demoIds(data).students
