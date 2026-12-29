export type Role = 'student' | 'staff' | 'administrator'

export type ApplicationStatus = 'applied' | 'under_review' | 'approved' | 'rejected' | 'withdrawn'
export type InternshipStatus = 'pending' | 'ongoing' | 'completed' | 'terminated'
export type ResumeStatus = 'submitted' | 'approved' | 'rejected'

export interface ResumeInfo {
  file_id: string
  file_name: string
  size: number
  status: ResumeStatus
  note?: string | null
  date_submitted?: string
  date_reviewed?: string | null
  reviewed_by?: string | null
}

export interface User {
  user_id: string
  username: string
  name: string
  email: string
  password?: string
  role: Role
  phone?: string
  is_demo?: boolean
  date_created?: string
}

export interface Student {
  student_id: string
  user_id: string
  matrix_no: string
  course: string
  cgpa: number | null
  supervisor_id: string | null
  resume: ResumeInfo | null
  resume_history?: ResumeInfo[]
  pdpa_consent_at?: string | null
  results_checked_at?: string | null
}

export interface WeeklyLogbook {
  logbook_id: string
  internship_id: string
  week_number: number
  summary: string
  hours_logged: number
  status: 'draft' | 'submitted' | 'approved' | 'needs_revision'
  supervisor_note: string
  submitted_at: string
  reviewed_at?: string | null
}

export interface IndustryEvaluation {
  evaluation_id: string
  internship_id: string
  supervisor_name: string
  supervisor_email: string
  technical_score: number
  work_ethic_score: number
  communication_score: number
  feedback_note: string
  submitted_at: string
}

export interface AcademicRecord {
  record_id: string
  student_id: string
  semester_label: string
  gpa: number
  cgpa: number
  recorded_at: string
}

export interface Staff {
  staff_id: string
  user_id: string
  staff_no: string
  department: string
}

export interface Administrator {
  admin_id: string
  user_id: string
  department: string
}

export interface Company {
  company_id: string
  company_name: string
  field_of_work: string
  address: string
  email: string
  website?: string
  contact_person?: string
  description?: string
  size?: string
  openings: number
  salary_min?: number | null
  salary_max?: number | null
  criteria?: string[]
  skills?: string[]
  rating_breakdown?: number[]
  registered_by: string
  date_registered?: string
}

export interface Application {
  application_id: string
  student_id: string
  company_id: string
  motivation: string
  status: ApplicationStatus
  date_applied: string
  review_note?: string | null
  reviewed_by?: string | null
  date_reviewed?: string | null
}

export interface Internship {
  internship_id: string
  student_id: string
  company_id: string
  supervisor_id: string
  application_id?: string | null
  start_date: string
  end_date: string
  status: InternshipStatus
  end_reason?: string | null
}

export interface StudentReview {
  review_id: string
  internship_id: string
  student_id: string
  company_id: string
  rating: number
  comment: string
  date_created: string
  date_updated?: string | null
}

export interface SupervisorComment {
  comment_id: string
  internship_id: string
  supervisor_id: string
  company_performance_rating: number
  professional_score: number
  suitability_note: string
  date_created: string
  date_updated?: string | null
}

export interface Notification {
  notification_id: string
  user_id: string
  text: string
  link: string
  read: boolean
  date_created: string
}

export interface AppData {
  users: User[]
  students: Student[]
  staff: Staff[]
  administrators: Administrator[]
  companies: Company[]
  applications: Application[]
  internships: Internship[]
  studentReviews: StudentReview[]
  supervisorComments: SupervisorComment[]
  notifications: Notification[]
  weeklyLogbooks?: WeeklyLogbook[]
  industryEvaluations?: IndustryEvaluation[]
  academicHistory?: AcademicRecord[]
}

export interface ActionResult<T = unknown> {
  ok: boolean
  error?: string
  field?: string
  user?: User
  data?: T
  [key: string]: unknown
}

export interface PublicStats {
  companies: number
  openSlots: number
  placed: number
}
