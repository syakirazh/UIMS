// Reads the records into the shape the shared rules use, and writes back what the rules changed

// key in the rules -> table, its id and its other columns. Parents come before the records that need them.
const TABLES = {
  users: ['users', 'user_id', ['username', 'password', 'email', 'role', 'name', 'is_demo', 'made_in_demo']],
  staff: ['staff', 'staff_id', ['user_id', 'staff_no', 'department', 'title']],
  administrators: ['administrators', 'admin_id', ['user_id']],
  students: ['students', 'student_id', ['user_id', 'matrix_no', 'course', 'cgpa', 'phone', 'skills', 'bio', 'supervisor_id', 'resume']],
  companies: ['companies', 'company_id', ['registered_by', 'company_name', 'address', 'field_of_work', 'contact_person', 'email', 'website', 'size', 'openings', 'description', 'salary_min', 'salary_max', 'criteria', 'skills', 'rating_breakdown']],
  applications: ['applications', 'application_id', ['student_id', 'company_id', 'status', 'date_applied', 'motivation', 'reviewed_by', 'review_note']],
  internships: ['internships', 'internship_id', ['student_id', 'supervisor_id', 'company_id', 'status', 'start_date', 'end_date', 'end_reason']],
  studentReviews: ['student_reviews', 'review_id', ['internship_id', 'rating', 'comment', 'date_created', 'date_updated']],
  supervisorComments: ['supervisor_comments', 'comment_id', ['internship_id', 'company_performance_rating', 'professional_score', 'suitability_note', 'date_created', 'date_updated']],
  notifications: ['notifications', 'notification_id', ['user_id', 'text', 'link', 'read']],
}
const JSON_COLUMNS = new Set(['skills', 'criteria', 'rating_breakdown', 'resume'])
const DEFAULTS = { is_demo: false, made_in_demo: false } // records made in the browser's demo have no such fields

// The id field of each kind of record
export const ID_OF = Object.fromEntries(Object.entries(TABLES).map(([key, [, id]]) => [key, id]))

// One statement, so every list is from the same moment. PostgreSQL's JSON also gives dates as 'YYYY-MM-DD'.
const LOAD = `select json_build_object(${Object.entries(TABLES).map(([key, [table]]) =>
  `'${key}', (select coalesce(json_agg(t order by t.seq), '[]') from ${table} t)`).join(', ')}) as records,
  (select version from records_version) as version`

async function load(db) {
  const [{ records, version }] = await db.query(LOAD)
  for (const list of Object.values(records)) for (const record of list) delete record.seq
  return { records, version }
}

export const loadRecords = async (db) => (await load(db)).records

// Gives a function that answers { records, version }, and reads all records again only when one of
// them changed. That is safe because nothing changes a record in place: the rules replace it.
// Use it in a transaction only before anything is saved there.
export function newestRecords() {
  let kept = {}
  return async (db) => {
    const [{ version }] = await db.query('select version from records_version')
    if (version === kept.version) return kept
    const fresh = await load(db)
    kept = fresh
    return fresh
  }
}

// The rules replace a record to change it, so an untouched record is still the same object
export async function saveRecords(db, before, after) {
  for (const [key, [table, id, columns]] of Object.entries(TABLES)) {
    if (before[key] === after[key]) continue
    const known = new Map(before[key].map((r) => [r[id], r]))
    const kept = new Set(after[key].map((r) => r[id]))
    const removed = before[key].map((r) => r[id]).filter((x) => !kept.has(x))
    if (removed.length) await db.query(`delete from ${table} where ${id} = any($1::text[])`, [removed])
    for (const record of after[key]) {
      const old = known.get(record[id])
      if (old === record) continue
      const values = [record[id], ...columns.map((c) => {
        const value = record[c] ?? DEFAULTS[c] ?? null
        return value !== null && JSON_COLUMNS.has(c) ? JSON.stringify(value) : value
      })]
      await db.query(old
        ? `update ${table} set ${columns.map((c, i) => `${c} = $${i + 2}`).join(', ')} where ${id} = $1`
        : `insert into ${table} (${[id, ...columns].join(', ')}) values (${values.map((_, i) => `$${i + 1}`).join(', ')})`, values)
    }
  }
}

// Changes run one at a time, so two people can't take the last slot together
export const lockRecords = (db) => db.query('select pg_advisory_xact_lock(20260603)')
