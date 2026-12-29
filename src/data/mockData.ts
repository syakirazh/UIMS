// Demo data for the browser-only mode, loaded by the demo provider.

import { ROLES, APPLICATION_STATUS, INTERNSHIP_STATUS, RESUME_STATUS } from '../../shared/constants'
import { sampleCompanies } from '../../shared/sampleCompanies'

// The demo's fixed "today", so the seeded dates stay meaningful.
export const TODAY = '2026-06-03'

// Shared demo password for every seeded account (prototype only).
export const DEMO_PASSWORD = 'uims2026'

// Users (1:1 with a role profile)
export const users = [
  { user_id: 'u1', username: 'aisyah', password: DEMO_PASSWORD, email: 'aisyah@student.usas.edu.my', role: ROLES.STUDENT, name: 'Aisyah Binti Karim' },
  { user_id: 'u2', username: 'weijie', password: DEMO_PASSWORD, email: 'weijie@student.usas.edu.my', role: ROLES.STUDENT, name: 'Lim Wei Jie' },
  { user_id: 'u3', username: 'arjun', password: DEMO_PASSWORD, email: 'arjun@student.usas.edu.my', role: ROLES.STUDENT, name: 'Arjun Subramaniam' },
  { user_id: 'u4', username: 'nurul', password: DEMO_PASSWORD, email: 'nurul@student.usas.edu.my', role: ROLES.STUDENT, name: 'Nurul Huda Binti Ismail' },
  { user_id: 'u5', username: 'meiling', password: DEMO_PASSWORD, email: 'meiling@student.usas.edu.my', role: ROLES.STUDENT, name: 'Tan Mei Ling' },
  { user_id: 'u6', username: 'danial', password: DEMO_PASSWORD, email: 'danial@student.usas.edu.my', role: ROLES.STUDENT, name: 'Muhammad Danial Bin Zainal' },
  { user_id: 'u7', username: 'priya', password: DEMO_PASSWORD, email: 'priya@student.usas.edu.my', role: ROLES.STUDENT, name: 'Priya Nair' },
  { user_id: 'u8', username: 'rahman', password: DEMO_PASSWORD, email: 'rahman@usas.edu.my', role: ROLES.STAFF, name: 'Dr. Rahman Hashim' },
  { user_id: 'u9', username: 'farah', password: DEMO_PASSWORD, email: 'farah@usas.edu.my', role: ROLES.STAFF, name: 'Ms. Farah Aziz' },
  { user_id: 'u10', username: 'david', password: DEMO_PASSWORD, email: 'david@usas.edu.my', role: ROLES.STAFF, name: 'Mr. David Lee' },
  { user_id: 'u11', username: 'siti', password: DEMO_PASSWORD, email: 'siti@usas.edu.my', role: ROLES.STAFF, name: 'Dr. Siti Aminah' },
  { user_id: 'u12', username: 'admin', password: DEMO_PASSWORD, email: 'admin@usas.edu.my', role: ROLES.ADMIN, name: 'System Administrator' },
  { user_id: 'u13', username: 'hafiz', password: DEMO_PASSWORD, email: 'hafiz@student.usas.edu.my', role: ROLES.STUDENT, name: 'Hafiz Bin Omar' },
]

// supervisor_id is the staff member who supervises the student
export const students = [
  { student_id: 'st1', user_id: 'u1', matrix_no: 'I21200001', course: 'BSc Computer Science', cgpa: 3.78, phone: '012-3456789', skills: ['Python', 'SQL', 'React', 'Power BI'], bio: 'Final-year CS student passionate about data and web development.', supervisor_id: 'stf2' },
  { student_id: 'st2', user_id: 'u2', matrix_no: 'I20200114', course: 'BSc Computer Science', cgpa: 3.65, phone: '013-2233445', skills: ['React', 'JavaScript', 'Node.js', 'Git'], bio: 'Frontend-focused engineer who loves clean UI.', supervisor_id: 'stf3' },
  { student_id: 'st3', user_id: 'u3', matrix_no: 'I21200022', course: 'BSc Multimedia', cgpa: 3.50, phone: '014-9988776', skills: ['Python', 'Pandas', 'TensorFlow', 'SQL'], bio: 'Aspiring ML engineer interested in applied research.', supervisor_id: 'stf1' },
  { student_id: 'st4', user_id: 'u4', matrix_no: 'I22200003', course: 'Diploma in Multimedia', cgpa: 3.42, phone: '011-5566778', skills: ['Excel', 'Communication', 'Market Research'], bio: 'Business student exploring tech-driven analytics.', supervisor_id: 'stf1' },
  { student_id: 'st5', user_id: 'u5', matrix_no: 'D20200145', course: 'Diploma in Information Technology', cgpa: 3.88, phone: '012-1122334', skills: ['Figma', 'UI/UX', 'HTML', 'Prototyping'], bio: 'Design-minded IT student focused on user experience.', supervisor_id: 'stf2' },
  { student_id: 'st6', user_id: 'u6', matrix_no: 'I22200019', course: 'Diploma in Information Technology', cgpa: 3.30, phone: '017-4455667', skills: ['Java', 'Testing', 'SQL'], bio: 'Detail-oriented student interested in software quality.', supervisor_id: null },
  { student_id: 'st7', user_id: 'u7', matrix_no: 'I21200033', course: 'BSc Multimedia', cgpa: 3.71, phone: '016-7788990', skills: ['Kotlin', 'Flutter', 'Python'], bio: 'Mobile + data enthusiast currently interning at Grab.', supervisor_id: 'stf3' },
  // Just signed up: no resume, supervisor or applications yet
  { student_id: 'st8', user_id: 'u13', matrix_no: 'I23200041', course: 'BSc Computer Science', cgpa: null, phone: '', skills: [], bio: '', supervisor_id: null, resume: null },
]

// Every staff member is an academic supervisor
export const staff = [
  { staff_id: 'stf1', staff_no: '0001', user_id: 'u8', department: 'Faculty of Computing & Informatics', title: 'Senior Lecturer' },
  { staff_id: 'stf2', staff_no: '0002', user_id: 'u9', department: 'Faculty of Computing & Informatics', title: 'Senior Lecturer' },
  { staff_id: 'stf3', staff_no: '0003', user_id: 'u10', department: 'Faculty of Computing & Informatics', title: 'Lecturer' },
  { staff_id: 'stf4', staff_no: '0004', user_id: 'u11', department: 'Faculty of Business & Management', title: 'Senior Lecturer' },
]

export const administrators = [
  { admin_id: 'adm1', user_id: 'u12' },
]

// rating_breakdown counts 1 to 5 star reviews from past interns
export const companies = sampleCompanies

// Applications (student to company)
export const applications = [
  { application_id: 'app1', student_id: 'st3', company_id: 'c4', status: APPLICATION_STATUS.UNDER_REVIEW, date_applied: '2026-05-18', motivation: 'I have built ML models in coursework and would love hands-on research experience at MIMOS.', reviewed_by: 'stf1', review_note: '' },
  { application_id: 'app2', student_id: 'st4', company_id: 'c3', status: APPLICATION_STATUS.APPLIED, date_applied: '2026-05-22', motivation: 'Eager to apply my analytical and communication skills in a real product team at Grab.', reviewed_by: null, review_note: '' },
  { application_id: 'app3', student_id: 'st6', company_id: 'c1', status: APPLICATION_STATUS.APPLIED, date_applied: '2026-05-24', motivation: 'Keen to deepen my backend and database skills with TechNova\'s engineering team.', reviewed_by: null, review_note: '' },
  { application_id: 'app5', student_id: 'st1', company_id: 'c1', status: APPLICATION_STATUS.REJECTED, date_applied: '2026-04-20', motivation: 'I enjoy building polished UIs and would love to join TechNova.', reviewed_by: 'stf2', review_note: 'Strong profile, but the intake was full this round. Encouraged to apply to Maybank Digital.' },
  { application_id: 'app6', student_id: 'st1', company_id: 'c2', status: APPLICATION_STATUS.APPROVED, date_applied: '2026-02-10', motivation: 'I want to turn data into business insight at a leading bank.', reviewed_by: 'stf2', review_note: 'Excellent fit for the data team.' },
  { application_id: 'app7', student_id: 'st2', company_id: 'c1', status: APPLICATION_STATUS.APPROVED, date_applied: '2025-08-05', motivation: 'Frontend is my passion; TechNova is a perfect match.', reviewed_by: 'stf3', review_note: 'Approved.' },
  { application_id: 'app8', student_id: 'st5', company_id: 'c5', status: APPLICATION_STATUS.APPROVED, date_applied: '2025-07-28', motivation: 'I want to grow as a product designer in a real team.', reviewed_by: 'stf2', review_note: 'Great portfolio.' },
  { application_id: 'app9', student_id: 'st7', company_id: 'c3', status: APPLICATION_STATUS.APPROVED, date_applied: '2026-02-05', motivation: 'Mobile development is exactly the direction I want to pursue.', reviewed_by: 'stf3', review_note: 'Approved for the mobile squad.' },
  { application_id: 'app10', student_id: 'st6', company_id: 'c7', status: APPLICATION_STATUS.APPLIED, date_applied: '2026-05-26', motivation: 'I am detail-oriented and interested in software quality and payment systems.', reviewed_by: null, review_note: '' },
]

// Created when a staff member assigns a student to a company.
// supervisor_id mirrors the student's academic supervisor.
export const internships = [
  { internship_id: 'int1', student_id: 'st1', supervisor_id: 'stf2', company_id: 'c2', status: INTERNSHIP_STATUS.ONGOING, start_date: '2026-03-01', end_date: '2026-08-31' },
  { internship_id: 'int2', student_id: 'st2', supervisor_id: 'stf3', company_id: 'c1', status: INTERNSHIP_STATUS.COMPLETED, start_date: '2025-09-01', end_date: '2026-02-28' },
  { internship_id: 'int3', student_id: 'st5', supervisor_id: 'stf2', company_id: 'c5', status: INTERNSHIP_STATUS.COMPLETED, start_date: '2025-09-01', end_date: '2026-01-31' },
  { internship_id: 'int4', student_id: 'st7', supervisor_id: 'stf3', company_id: 'c3', status: INTERNSHIP_STATUS.ONGOING, start_date: '2026-03-01', end_date: '2026-08-31' },
]

// Student reviews (1:1 with internship)
export const studentReviews = [
  { review_id: 'rev1', internship_id: 'int2', rating: 5, comment: 'TechNova gave me real ownership of frontend features. Mentorship was excellent and I shipped code to production.', date_created: '2026-02-25' },
  { review_id: 'rev2', internship_id: 'int3', rating: 4, comment: 'Great design culture at AirAsia and a fast pace. I wished for more structured onboarding in week one.', date_created: '2026-01-28' },
]

// Supervisor evaluation of the intern and company (1:1 with internship)
export const supervisorComments = [
  { comment_id: 'cmt1', internship_id: 'int2', company_performance_rating: 5, professional_score: 5, suitability_note: 'Highly suitable placement. Lim demonstrated strong technical growth and professionalism throughout.', date_created: '2026-02-26' },
  { comment_id: 'cmt2', internship_id: 'int3', company_performance_rating: 4, professional_score: 4, suitability_note: 'Good creative output and teamwork. Recommend improving time management on deadlines.', date_created: '2026-01-29' },
  { comment_id: 'cmt3', internship_id: 'int4', company_performance_rating: 5, professional_score: 4, suitability_note: 'Strong start at Grab. Priya integrates well with the mobile team and is eager to learn.', date_created: '2026-04-15' },
]

// Seeded students who have applied before have approved resumes.
// They share one placeholder file.
const seededResume = {
  file_name: 'sample-resume.pdf', size: 665, url: '/sample-resume.pdf',
  status: RESUME_STATUS.APPROVED, date_submitted: '2025-07-01', note: '', previous_note: '',
}

// Single bundle the AppContext clones into mutable state.
export const initialData = {
  users,
  students: /* @__PURE__ */ students.map((s) => ({ resume: seededResume, ...s })),
  staff,
  administrators,
  companies,
  applications,
  internships,
  studentReviews,
  supervisorComments,
  notifications: [], // { notification_id, user_id, text, link, read }
  weeklyLogbooks: [
    { logbook_id: 'lb1', internship_id: 'int1', week_number: 1, summary: 'Set up the analytics dashboard and reviewed the data pipeline.', hours_logged: 40, status: 'submitted', supervisor_note: '', submitted_at: '2026-03-07', reviewed_at: null },
  ],
  industryEvaluations: [],
  academicHistory: [
    { record_id: 'acad1', student_id: 'st1', semester_label: 'Sem 3 (2024/2025)', gpa: 3.72, cgpa: 3.70, recorded_at: '2025-08-01T00:00:00.000Z' },
    { record_id: 'acad2', student_id: 'st1', semester_label: 'Sem 4 (2024/2025)', gpa: 3.84, cgpa: 3.78, recorded_at: '2026-02-01T00:00:00.000Z' },
  ],
}

// Demo accounts surfaced as quick-login buttons on the sign-in page.
export const demoAccounts = [
  { user_id: 'u1', note: 'Student on an internship' },
  { user_id: 'u13', note: 'New student, no resume yet' },
  { user_id: 'u8', note: 'Staff, students to place' },
  { user_id: 'u9', note: 'Staff, interns to evaluate' },
  { user_id: 'u12', note: 'Creates accounts, checks resumes' },
]
