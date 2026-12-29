import {
  pgTable,
  text,
  integer,
  boolean,
  numeric,
  date,
  timestamp,
  jsonb,
  bigserial,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core'

// Core accounts & role profiles
export const users = pgTable(
  'users',
  {
    seq: bigserial('seq', { mode: 'number' }),
    userId: text('user_id').primaryKey(),
    username: text('username').notNull(),
    passwordHash: text('password').notNull(),
    email: text('email').notNull(),
    role: text('role').notNull(),
    name: text('name').notNull(),
    isDemo: boolean('is_demo').notNull().default(false),
  },
  (table) => [
    uniqueIndex('users_username_unique').on(table.username),
    uniqueIndex('users_email_unique').on(table.email),
  ],
)

export const staff = pgTable(
  'staff',
  {
    seq: bigserial('seq', { mode: 'number' }),
    staffId: text('staff_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => users.userId, { onDelete: 'cascade' }),
    staffNumber: text('staff_no').unique(),
    department: text('department').notNull(),
    title: text('title').notNull(),
  },
)

export const administrators = pgTable('administrators', {
  seq: bigserial('seq', { mode: 'number' }),
  adminId: text('admin_id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => users.userId, { onDelete: 'cascade' }),
})

export const students = pgTable('students', {
  seq: bigserial('seq', { mode: 'number' }),
  studentId: text('student_id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => users.userId, { onDelete: 'cascade' }),
  matrixNumber: text('matrix_no').notNull().unique(),
  course: text('course').notNull(),
  cgpa: numeric('cgpa', { precision: 3, scale: 2 }),
  phone: text('phone').notNull().default(''),
  skills: jsonb('skills').$type<string[]>().notNull().default([]),
  bio: text('bio').notNull().default(''),
  supervisorId: text('supervisor_id').references(() => staff.staffId),
  resume: jsonb('resume').$type<Record<string, unknown> | null>(),
  pdpaConsentAt: timestamp('pdpa_consent_at', { withTimezone: true }),
  resultsCheckedAt: timestamp('results_checked_at', { withTimezone: true }),
})

// Host companies & placement lifecycle
export const companies = pgTable('companies', {
  seq: bigserial('seq', { mode: 'number' }),
  companyId: text('company_id').primaryKey(),
  registeredBy: text('registered_by').references(() => administrators.adminId),
  companyName: text('company_name').notNull().unique(),
  address: text('address').notNull().default(''),
  fieldOfWork: text('field_of_work').notNull(),
  contactPerson: text('contact_person').notNull().default(''),
  email: text('email').notNull(),
  website: text('website').notNull().default(''),
  size: text('size').notNull().default(''),
  openings: integer('openings').notNull(),
  description: text('description').notNull().default(''),
  salaryMin: integer('salary_min'),
  salaryMax: integer('salary_max'),
  criteria: jsonb('criteria').$type<string[]>().notNull().default([]),
  skills: jsonb('skills').$type<string[]>().notNull().default([]),
  ratingBreakdown: jsonb('rating_breakdown').$type<number[]>().notNull().default([0, 0, 0, 0, 0]),
})

export const applications = pgTable('applications', {
  seq: bigserial('seq', { mode: 'number' }),
  applicationId: text('application_id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => students.studentId, { onDelete: 'cascade' }),
  companyId: text('company_id')
    .notNull()
    .references(() => companies.companyId),
  status: text('status').notNull(),
  dateApplied: date('date_applied').notNull(),
  motivation: text('motivation').notNull(),
  reviewedBy: text('reviewed_by').references(() => staff.staffId),
  reviewNote: text('review_note').notNull().default(''),
})

export const internships = pgTable('internships', {
  seq: bigserial('seq', { mode: 'number' }),
  internshipId: text('internship_id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => students.studentId),
  supervisorId: text('supervisor_id')
    .notNull()
    .references(() => staff.staffId),
  companyId: text('company_id')
    .notNull()
    .references(() => companies.companyId),
  status: text('status').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  endReason: text('end_reason'),
})

export const studentReviews = pgTable('student_reviews', {
  seq: bigserial('seq', { mode: 'number' }),
  reviewId: text('review_id').primaryKey(),
  internshipId: text('internship_id')
    .notNull()
    .unique()
    .references(() => internships.internshipId),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  dateCreated: date('date_created').notNull(),
  dateUpdated: date('date_updated'),
})

export const supervisorComments = pgTable('supervisor_comments', {
  seq: bigserial('seq', { mode: 'number' }),
  commentId: text('comment_id').primaryKey(),
  internshipId: text('internship_id')
    .notNull()
    .unique()
    .references(() => internships.internshipId),
  companyPerformanceRating: integer('company_performance_rating').notNull(),
  professionalScore: integer('professional_score').notNull(),
  suitabilityNote: text('suitability_note').notNull(),
  dateCreated: date('date_created').notNull(),
  dateUpdated: date('date_updated'),
})

// Notifications, sessions & security audit trail
export const notifications = pgTable(
  'notifications',
  {
    seq: bigserial('seq', { mode: 'number' }),
    notificationId: text('notification_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    link: text('link').notNull(),
    read: boolean('read').notNull().default(false),
  },
  (table) => [index('notifications_user_idx').on(table.userId)],
)

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.userId, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  lastActiveAt: timestamp('last_active_at', { withTimezone: true }).notNull().defaultNow(),
})

export const auditLogs = pgTable(
  'audit_logs',
  {
    seq: bigserial('seq', { mode: 'number' }).primaryKey(),
    actorUserId: text('actor_user_id').references(() => users.userId, { onDelete: 'set null' }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id'),
    summary: text('summary').notNull().default(''),
    clientIp: text('client_ip'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('audit_logs_created_at_idx').on(table.createdAt),
    index('audit_logs_actor_idx').on(table.actorUserId),
  ],
)

// Academic results, weekly logbooks and industry evaluations
export const academicHistory = pgTable('academic_history', {
  recordId: text('record_id').primaryKey(),
  studentId: text('student_id')
    .notNull()
    .references(() => students.studentId, { onDelete: 'cascade' }),
  semesterLabel: text('semester_label').notNull(),
  gpa: numeric('gpa', { precision: 3, scale: 2 }).notNull(),
  cgpa: numeric('cgpa', { precision: 3, scale: 2 }).notNull(),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
})

export const weeklyLogbooks = pgTable('weekly_logbooks', {
  seq: bigserial('seq', { mode: 'number' }),
  logbookId: text('logbook_id').primaryKey(),
  internshipId: text('internship_id')
    .notNull()
    .references(() => internships.internshipId, { onDelete: 'cascade' }),
  weekNumber: integer('week_number').notNull(),
  summary: text('summary').notNull(),
  hoursLogged: numeric('hours_logged', { precision: 4, scale: 1 }).notNull().default('0'),
  status: text('status').notNull().default('submitted'),
  supervisorNote: text('supervisor_note').notNull().default(''),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
})

export const industryEvaluations = pgTable('industry_evaluations', {
  seq: bigserial('seq', { mode: 'number' }),
  evaluationId: text('evaluation_id').primaryKey(),
  internshipId: text('internship_id')
    .notNull()
    .unique()
    .references(() => internships.internshipId, { onDelete: 'cascade' }),
  supervisorName: text('supervisor_name').notNull(),
  supervisorEmail: text('supervisor_email').notNull(),
  technicalScore: integer('technical_score').notNull(),
  workEthicScore: integer('work_ethic_score').notNull(),
  communicationScore: integer('communication_score').notNull(),
  feedbackNote: text('feedback_note').notNull(),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
})
