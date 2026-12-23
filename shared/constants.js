// Fixed lists used by both the website and the server

export const ROLES = {
  STUDENT: 'student',
  STAFF: 'staff',
  ADMIN: 'administrator',
}

export const ROLE_LABEL = {
  student: 'Student',
  staff: 'Staff',
  administrator: 'Administrator',
}

// Application lifecycle (student applies to a company → staff decides)
export const APPLICATION_STATUS = {
  APPLIED: 'applied',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved', // = assigned/placed into the company
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
}

// Internship lifecycle (created when a staff assigns a student to a company)
export const INTERNSHIP_STATUS = {
  PENDING: 'pending',
  ONGOING: 'ongoing',
  COMPLETED: 'completed',
  TERMINATED: 'terminated',
}

// Resume lifecycle (student uploads → admin approves, or asks for a new one)
export const RESUME_STATUS = {
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

// The programmes whose students use UIMS
export const COURSES = [
  'BSc Computer Science',
  'BSc Multimedia',
  'Diploma in Information Technology',
  'Diploma in Multimedia',
]

export const DEPARTMENTS = [
  'Faculty of Computing & Informatics',
  'Faculty of Business & Management',
  'Faculty of Engineering & Technology',
  'Faculty of Communication & Media',
]
