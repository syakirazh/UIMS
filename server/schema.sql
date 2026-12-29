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
  end_date date not null,
  end_reason text,
  constraint internships_dates check (end_date >= start_date)
);
-- An internship may end on the day it started. The first release did not allow that.
do $$ begin
  if exists (select from pg_constraint where conrelid = 'internships'::regclass and conname = 'internships_check') then
    alter table internships drop constraint internships_check, add constraint internships_dates check (end_date >= start_date);
  end if;
end $$;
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

-- Demo accounts on the published website. Only they can switch to one another without a password.
alter table users add column if not exists is_demo boolean not null default false;
-- Made by a visitor who was trying the demo, so a visitor may remove it again
alter table users add column if not exists made_in_demo boolean not null default false;

-- A new value after every change to any record, also one made by hand, so the server knows
-- when to read the records again. See newestRecords in records.js.
create table if not exists records_version (
  only_row boolean primary key default true check (only_row),
  version uuid not null default gen_random_uuid()
);
insert into records_version default values on conflict do nothing;
create or replace function records_changed() returns trigger language plpgsql as $$ begin
  update records_version set version = gen_random_uuid();
  return null;
end $$;
do $$ declare name text; begin
  foreach name in array array['users', 'staff', 'administrators', 'students', 'companies', 'applications',
    'internships', 'student_reviews', 'supervisor_comments', 'notifications'] loop
    if not exists (select from pg_trigger where tgrelid = name::regclass and tgname = 'records_changed') then
      execute format('create trigger records_changed after insert or update or delete or truncate on %I
        for each statement execute function records_changed()', name);
    end if;
  end loop;
end $$;
