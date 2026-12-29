// Fixed lists used by both the website and the server

export const ROLES = {
  STUDENT: 'student',
  STAFF: 'staff',
  ADMIN: 'administrator',
} as const

export const ROLE_LABEL: Record<string, string> = {
  student: 'Student',
  staff: 'Staff',
  administrator: 'Coordinator',
}

// Application lifecycle (student applies to a company, staff decides)
export const APPLICATION_STATUS = {
  APPLIED: 'applied',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved', // = assigned/placed into the company
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
} as const

// Internship lifecycle (created when a staff assigns a student to a company)
export const INTERNSHIP_STATUS = {
  PENDING: 'pending',
  ONGOING: 'ongoing',
  COMPLETED: 'completed',
  TERMINATED: 'terminated',
} as const

// Resume lifecycle (student uploads, admin approves or asks for a new one)
export const RESUME_STATUS = {
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const

// The programmes whose students use UIMS
export const COURSES: string[] = [
  'BSc Computer Science',
  'BSc Multimedia',
  'Diploma in Information Technology',
  'Diploma in Multimedia',
]

export const DEPARTMENTS: string[] = [
  'Faculty of Computing & Informatics',
  'Faculty of Business & Management',
  'Faculty of Engineering & Technology',
  'Faculty of Communication & Media',
]
