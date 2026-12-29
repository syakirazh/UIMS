-- UIMS database. Safe to run again: it only creates what is missing.
-- `seq` keeps records in the order they were added.

create table if not exists users (
  seq bigserial,
  user_id text primary key,
  username text not null,
  password text not null, -- scrypt hash, never the password itself
  email text not null,
  role text not null check (role in ('student', 'staff', 'administrator')),
  name text not null
);
create unique index if not exists users_username on users (lower(username));
create unique index if not exists users_email on users (lower(email));

create table if not exists staff (
  seq bigserial,
  staff_id text primary key,
  user_id text not null unique references users on delete cascade deferrable initially deferred,
  department text not null,
  title text not null
);
-- Lecturers' 4-digit staff number, added after the first release
alter table staff add column if not exists staff_no text;
create unique index if not exists staff_staff_no on staff (staff_no);

create table if not exists administrators (
  seq bigserial,
  admin_id text primary key,
  user_id text not null unique references users on delete cascade deferrable initially deferred
);

create table if not exists students (
  seq bigserial,
  student_id text primary key,
  user_id text not null unique references users on delete cascade deferrable initially deferred,
  matrix_no text not null,
  course text not null,
  cgpa numeric(3, 2) check (cgpa between 0 and 4),
  phone text not null default '',
  skills jsonb not null default '[]',
  bio text not null default '',
  supervisor_id text references staff deferrable initially deferred,
  resume jsonb
);
create unique index if not exists students_matrix_no on students (lower(matrix_no));

create table if not exists companies (
  seq bigserial,
  company_id text primary key,
  registered_by text references administrators deferrable initially deferred,
  company_name text not null,
  address text not null default '',
  field_of_work text not null,
  contact_person text not null default '',
  email text not null,
  website text not null default '',
  size text not null default '',
  openings integer not null check (openings >= 0),
  description text not null default '',
  salary_min integer,
  salary_max integer,
  criteria jsonb not null default '[]',
  skills jsonb not null default '[]',
  rating_breakdown jsonb not null default '[0, 0, 0, 0, 0]'
);
create unique index if not exists companies_name on companies (lower(company_name));

create table if not exists applications (
  seq bigserial,
  application_id text primary key,
  student_id text not null references students on delete cascade deferrable initially deferred,
  company_id text not null references companies deferrable initially deferred,
  status text not null check (status in ('applied', 'under_review', 'approved', 'rejected', 'withdrawn')),
  date_applied date not null,
  motivation text not null,
  reviewed_by text references staff deferrable initially deferred,
  review_note text not null default ''
);

create table if not exists internships (
  seq bigserial,
  internship_id text primary key,
  student_id text not null references students deferrable initially deferred,
  supervisor_id text not null references staff deferrable initially deferred,
  company_id text not null references companies deferrable initially deferred,
  status text not null check (status in ('pending', 'ongoing', 'completed', 'terminated')),
  start_date date not null,
  end_date date not null check (end_date > start_date),
  end_reason text
);
-- One active placement at a time
create unique index if not exists internships_active on internships (student_id) where status in ('pending', 'ongoing');

create table if not exists student_reviews (
  seq bigserial,
  review_id text primary key,
  internship_id text not null unique references internships deferrable initially deferred,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  date_created date not null,
  date_updated date
);

create table if not exists supervisor_comments (
  seq bigserial,
  comment_id text primary key,
  internship_id text not null unique references internships deferrable initially deferred,
  company_performance_rating integer not null check (company_performance_rating between 1 and 5),
  professional_score integer not null check (professional_score between 1 and 5),
  suitability_note text not null,
  date_created date not null,
  date_updated date
);

create table if not exists notifications (
  seq bigserial,
  notification_id text primary key,
  user_id text not null references users on delete cascade deferrable initially deferred,
  text text not null,
  link text not null,
  read boolean not null default false
);
create index if not exists notifications_user on notifications (user_id);

-- Uploaded resumes. The student's record points to its files by file_id.
create table if not exists resume_files (
  file_id text primary key,
  student_id text not null references students on delete cascade deferrable initially deferred,
  content bytea not null
);

-- Signed-in browsers. Only a hash of the cookie is kept.
create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user on sessions (user_id);
create index if not exists sessions_expires_at on sessions (expires_at);

-- Demo accounts on the published website. Only they can switch to one another without a password.
alter table users add column if not exists is_demo boolean not null default false;

-- Idle timeout tracking and device metadata for active sessions
alter table sessions add column if not exists last_active_at timestamptz not null default now();
alter table sessions add column if not exists created_at timestamptz not null default now();
alter table sessions add column if not exists user_agent text not null default '';
alter table sessions add column if not exists client_ip text not null default '';

-- PDPA consent timestamp (recorded when a student accepts the privacy notice)
alter table students add column if not exists pdpa_consent_at timestamptz;

-- Last time Virtual Campus exam results were checked for this student
alter table students add column if not exists results_checked_at timestamptz;

-- Database-backed audit trail (never stores passwords, tokens, or raw request bodies)
create table if not exists audit_logs (
  seq bigserial primary key,
  actor_user_id text references users on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  summary text not null default '',
  client_ip text,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_at on audit_logs (created_at desc);
create index if not exists audit_logs_actor on audit_logs (actor_user_id);

-- Semester-by-semester academic slip history (GPA/CGPA trend, without storing IC or home address)
create table if not exists academic_history (
  record_id text primary key,
  student_id text not null references students on delete cascade,
  semester_label text not null,
  gpa numeric(3, 2) not null check (gpa between 0 and 4),
  cgpa numeric(3, 2) not null check (cgpa between 0 and 4),
  recorded_at timestamptz not null default now(),
  unique (student_id, semester_label)
);

-- Student weekly logbooks with academic supervisor approval
create table if not exists weekly_logbooks (
  logbook_id text primary key,
  internship_id text not null references internships on delete cascade,
  week_number integer not null check (week_number >= 1),
  summary text not null,
  hours_logged numeric(4, 1) not null default 0 check (hours_logged >= 0),
  status text not null default 'submitted' check (status in ('draft', 'submitted', 'approved', 'needs_revision')),
  supervisor_note text not null default '',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (internship_id, week_number)
);
alter table weekly_logbooks add column if not exists seq bigserial;

-- Industry supervisor evaluation (separate from academic supervisor & student review)
create table if not exists industry_evaluations (
  evaluation_id text primary key,
  internship_id text not null unique references internships on delete cascade,
  supervisor_name text not null,
  supervisor_email text not null,
  technical_score integer not null check (technical_score between 1 and 5),
  work_ethic_score integer not null check (work_ethic_score between 1 and 5),
  communication_score integer not null check (communication_score between 1 and 5),
  feedback_note text not null,
  submitted_at timestamptz not null default now()
);
alter table industry_evaluations add column if not exists seq bigserial;

-- Direct chat between each student and coordinator (admin) or academic supervisor (staff)
create table if not exists messages (
  seq bigserial primary key,
  message_id text unique not null,
  student_user_id text not null references users on delete cascade,
  sender_user_id text not null references users on delete cascade,
  peer_user_id text references users on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
alter table messages add column if not exists peer_user_id text references users on delete cascade;
create index if not exists messages_student_created on messages (student_user_id, created_at asc);
create index if not exists messages_student_peer_created on messages (student_user_id, peer_user_id, created_at asc);

-- Official industrial training intake sessions (cohorts) so old and new LI records stay clearly separated
create table if not exists intake_sessions (
  session_id text primary key,
  label text not null unique,
  start_date date not null,
  end_date date not null check (end_date > start_date),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table applications add column if not exists session_id text references intake_sessions on delete set null;
alter table internships add column if not exists session_id text references intake_sessions on delete set null;
create unique index if not exists intake_sessions_single_active on intake_sessions (is_active) where is_active = true;
