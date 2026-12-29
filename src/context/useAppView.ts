import { useMemo } from 'react'
import { ROLES, APPLICATION_STATUS } from '../../shared/constants'
import { accountLockReason, companyLockReason, mapsOf, slotsLeftAt, supervisorLockReason } from '../../shared/rules'
import { isOpenApplication, isActiveInternship, isCancelled, canEvaluate, primaryInternship } from '../lib/helpers'

// What the pages read, worked out from the records: the signed-in person, lookups and queries
export function useAppView(data, currentUserId) {
  const maps = useMemo(() => mapsOf(data), [data])

  const currentUser = maps.users[currentUserId] || null
  const role = currentUser?.role ?? null
  const profile = {
    [ROLES.STUDENT]: maps.studentByUser,
    [ROLES.STAFF]: maps.staffByUser,
    [ROLES.ADMIN]: maps.adminByUser,
  }[role]?.[currentUserId] || null

  const lookups = useMemo(() => ({
    userById: (id) => maps.users[id],
    companyById: (id) => maps.companies[id],
    userOfStudent: (studentId) => maps.users[maps.students[studentId]?.user_id],
    userOfStaff: (staffId) => maps.users[maps.staff[staffId]?.user_id],
  }), [maps])

  const queries = useMemo(() => {
    const logbooks = data.weeklyLogbooks || []
    const evaluations = data.industryEvaluations || []
    const history = data.academicHistory || []

    // Counted once per render so a long company list stays linear
    const applicantsByCompany = new Map()
    for (const a of data.applications) {
      if (!applicantsByCompany.has(a.company_id)) applicantsByCompany.set(a.company_id, new Set())
      applicantsByCompany.get(a.company_id).add(a.student_id)
    }
    const internsByCompany = new Map()
    for (const i of data.internships) {
      if (!isCancelled(i)) internsByCompany.set(i.company_id, (internsByCompany.get(i.company_id) || 0) + 1)
    }

    // The server counts for students and staff, who only receive part of the records
    const enrichCompany = (c) => ({
      // People, not applications: someone may apply again after withdrawing
      applicantsCount: applicantsByCompany.get(c.company_id)?.size ?? 0,
      internsCount: internsByCompany.get(c.company_id) ?? 0,
      slotsLeft: slotsLeftAt(data, c.company_id),
      ...c,
    })

    const enrichInternshipLogbooks = (internshipId) =>
      logbooks.filter((l) => l.internship_id === internshipId).sort((a, b) => a.week_number - b.week_number)

    const enrichApplication = (app) => {
      const company = maps.companies[app.company_id]
      const student = maps.students[app.student_id]
      const studentUser = student ? maps.users[student.user_id] : null
      const supervisor = student?.supervisor_id ? maps.staff[student.supervisor_id] : null
      return { ...app, company, student, studentUser, supervisor }
    }

    const enrichInternship = (intn) => {
      const student = maps.students[intn.student_id]
      const studentUser = student ? maps.users[student.user_id] : null
      const supervisor = maps.staff[intn.supervisor_id]
      const supervisorUser = supervisor ? maps.users[supervisor.user_id] : null
      const company = maps.companies[intn.company_id]
      const review = data.studentReviews.find((r) => r.internship_id === intn.internship_id)
      const comment = data.supervisorComments.find((c) => c.internship_id === intn.internship_id)
      return { ...intn, student, studentUser, supervisor, supervisorUser, company, review, comment }
    }

    const enrichStudent = (s) => {
      const user = maps.users[s.user_id]
      const internships = data.internships.filter((i) => i.student_id === s.student_id).map(enrichInternship)
      const pendingApps = data.applications.filter((a) => a.student_id === s.student_id && isOpenApplication(a)).length
      const supervisor = s.supervisor_id ? maps.staff[s.supervisor_id] : null
      return {
        ...s, user, pendingApps, supervisor,
        internship: primaryInternship(internships),
        hasActiveInternship: internships.some(isActiveInternship),
        evaluationDue: internships.find((i) => canEvaluate(i) && !i.comment) || null,
      }
    }

    return {
      // Newest first
      myNotifications: () => data.notifications.filter((n) => n.user_id === currentUserId).reverse(),
      enrichCompany,
      allCompanies: () => data.companies.map(enrichCompany),
      // Newest first; reversing first puts later submissions ahead on the same date
      applicationsByStudent: (studentId) =>
        data.applications.filter((a) => a.student_id === studentId).map(enrichApplication)
          .reverse().sort((a, b) => new Date(b.date_applied).getTime() - new Date(a.date_applied).getTime()),
      applicationsForCompany: (companyId) =>
        data.applications.filter((a) => a.company_id === companyId).map(enrichApplication),
      hasAppliedToCompany: (studentId, companyId) =>
        data.applications.some((a) => a.student_id === studentId && a.company_id === companyId &&
          a.status !== APPLICATION_STATUS.WITHDRAWN && a.status !== APPLICATION_STATUS.REJECTED),
      internshipsByStudent: (studentId) =>
        data.internships.filter((i) => i.student_id === studentId).map(enrichInternship),
      internshipsBySupervisor: (staffId) =>
        data.internships.filter((i) => i.supervisor_id === staffId).map(enrichInternship),
      myStudents: (staffId) =>
        data.students.filter((s) => s.supervisor_id === staffId).map(enrichStudent),
      supervisorLockReason: (studentId) => supervisorLockReason(data, studentId),
      accountLockReason: (userId) => accountLockReason(data, userId),
      companyLockReason: (companyId) => companyLockReason(data, companyId),
      unsupervisedStudents: () =>
        data.students.filter((s) => !s.supervisor_id).map(enrichStudent),
      // Pending applications belonging to a staff member's own students
      pendingApplicationsForSupervisor: (staffId) =>
        data.applications
          .filter((a) => {
            const s = maps.students[a.student_id]
            return s?.supervisor_id === staffId && isOpenApplication(a)
          })
          .map(enrichApplication),
      allApplications: () => data.applications.map(enrichApplication),
      slotsLeft: (companyId) => maps.companies[companyId]?.slotsLeft ?? slotsLeftAt(data, companyId),
      activeInternshipOf: (studentId) => {
        const active = data.internships.find((i) => i.student_id === studentId && isActiveInternship(i))
        return active ? enrichInternship(active) : null
      },
      allInternships: () => data.internships.map(enrichInternship),
      academicHistoryForStudent: (studentId) =>
        history
          .filter((h) => h.student_id === studentId)
          .sort((a, b) => {
            const numOf = (label: string) => {
              const m = String(label || '').match(/\bSem\s*(\d+)/i)
              return m ? Number(m[1]) : 0
            }
            return numOf(a.semester_label) - numOf(b.semester_label)
          })
          .map((h) => ({ semesterLabel: h.semester_label, gpa: Number(h.gpa), cgpa: Number(h.cgpa) })),
      logbooksForInternship: enrichInternshipLogbooks,
      pendingLogbooksForSupervisor: (staffId) =>
        data.internships
          .filter((i) => i.supervisor_id === staffId)
          .flatMap((i) => enrichInternshipLogbooks(i.internship_id).filter((l) => l.status === 'submitted')),
      industryEvaluationFor: (internshipId) =>
        evaluations.find((e) => e.internship_id === internshipId) || null,
    }
  }, [data, maps, currentUserId])

  return { data, currentUser, role, profile, lookups, queries }
}
