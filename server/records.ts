// Reads the records into the shape the shared rules use, and writes back what the rules changed

// key in the rules -> table, its id and its other columns. Parents come before the records that need them.
const TABLES = {
  users: ['users', 'user_id', ['username', 'password', 'email', 'role', 'name', 'is_demo']],
  staff: ['staff', 'staff_id', ['user_id', 'staff_no', 'department', 'title']],
  administrators: ['administrators', 'admin_id', ['user_id']],
  students: ['students', 'student_id', ['user_id', 'matrix_no', 'course', 'cgpa', 'phone', 'skills', 'bio', 'supervisor_id', 'resume', 'pdpa_consent_at', 'results_checked_at']],
  companies: ['companies', 'company_id', ['registered_by', 'company_name', 'address', 'field_of_work', 'contact_person', 'email', 'website', 'size', 'openings', 'description', 'salary_min', 'salary_max', 'criteria', 'skills', 'rating_breakdown']],
  applications: ['applications', 'application_id', ['student_id', 'company_id', 'status', 'date_applied', 'motivation', 'reviewed_by', 'review_note']],
  internships: ['internships', 'internship_id', ['student_id', 'supervisor_id', 'company_id', 'status', 'start_date', 'end_date', 'end_reason']],
  studentReviews: ['student_reviews', 'review_id', ['internship_id', 'rating', 'comment', 'date_created', 'date_updated']],
  supervisorComments: ['supervisor_comments', 'comment_id', ['internship_id', 'company_performance_rating', 'professional_score', 'suitability_note', 'date_created', 'date_updated']],
  notifications: ['notifications', 'notification_id', ['user_id', 'text', 'link', 'read']],
  weeklyLogbooks: ['weekly_logbooks', 'logbook_id', ['internship_id', 'week_number', 'summary', 'hours_logged', 'status', 'supervisor_note', 'submitted_at', 'reviewed_at']],
  industryEvaluations: ['industry_evaluations', 'evaluation_id', ['internship_id', 'supervisor_name', 'supervisor_email', 'technical_score', 'work_ethic_score', 'communication_score', 'feedback_note', 'submitted_at']],
}
const JSON_COLUMNS = new Set(['skills', 'criteria', 'rating_breakdown', 'resume'])
const DEFAULTS = { is_demo: false } // records made in the browser's demo have no such field

// The id field of each kind of record
export const ID_OF = Object.fromEntries(Object.entries(TABLES).map(([key, [, id]]) => [key, id]))

// One statement, so every list is from the same moment. PostgreSQL's JSON also gives dates as 'YYYY-MM-DD'.
const LOAD = `select json_build_object(${Object.entries(TABLES).map(([key, [table]]) =>
  `'${key}', (select coalesce(json_agg(t order by t.seq), '[]') from ${table} t)`).join(', ')}) as records`

export async function loadRecords(db: any) {
  const [{ records }] = await db.query(LOAD)
  for (const list of Object.values(records) as any[]) for (const record of list) delete record.seq
  return records
}

// The rules replace a record to change it, so an untouched record is still the same object
export async function saveRecords(db: any, before: any, after: any) {
  for (const [key, [table, id, columns]] of Object.entries(TABLES) as Array<[string, [string, string, string[]]]>) {
    if (before[key] === after[key]) continue
    const known = new Map<any, any>(before[key].map((r: any) => [r[id], r]))
    const kept = new Set(after[key].map((r: any) => r[id]))
    const removed = before[key].map((r: any) => r[id]).filter((x: any) => !kept.has(x))
    if (removed.length) await db.query(`delete from ${table} where ${id} = any($1::text[])`, [removed])
    for (const record of after[key]) {
      const old = known.get(record[id])
      if (old === record) continue
      const values = [record[id], ...columns.map((c: string) => {
        const value = record[c] ?? (DEFAULTS as Record<string, any>)[c] ?? null
        return value !== null && JSON_COLUMNS.has(c) ? JSON.stringify(value) : value
      })]
      await db.query(old
        ? `update ${table} set ${columns.map((c: string, i: number) => `${c} = $${i + 2}`).join(', ')} where ${id} = $1`
        : `insert into ${table} (${[id, ...columns].join(', ')}) values (${values.map((_, i) => `$${i + 1}`).join(', ')})`, values)
    }
  }
}

// Changes run one at a time, so two people can't take the last slot together
export const lockRecords = (db) => db.query('select pg_advisory_xact_lock(20260603)')
