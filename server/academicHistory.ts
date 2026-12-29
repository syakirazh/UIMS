// Academic slip history: semester GPA/CGPA rows loaded for state and saved via Drizzle.
import { uid } from '../shared/workflow.js'
import type { Database, DbClient } from './db.js'
import { schema } from './database/drizzleClient.js'

export interface AcademicRecord {
  record_id: string
  student_id: string
  semester_label: string
  gpa: number
  cgpa: number
  recorded_at: string
}

export async function loadAcademicHistory(db: DbClient): Promise<AcademicRecord[]> {
  const rows = await db.query('select record_id, student_id, semester_label, gpa, cgpa, recorded_at from academic_history order by recorded_at, record_id')
  return rows.map((r) => ({
    record_id: r.record_id,
    student_id: r.student_id,
    semester_label: r.semester_label,
    gpa: Number(r.gpa),
    cgpa: Number(r.cgpa),
    recorded_at: new Date(r.recorded_at).toISOString(),
  }))
}

export async function saveAcademicResults(
  db: Database,
  studentId: string,
  results: Array<{ semesterLabel: string; gpa: number; cgpa: number }>,
  latestCgpa?: number | null,
): Promise<void> {
  for (const result of results) {
    await db.drizzle
      .insert(schema.academicHistory)
      .values({
        recordId: uid('acad'),
        studentId,
        semesterLabel: result.semesterLabel,
        gpa: String(result.gpa),
        cgpa: String(result.cgpa),
      })
      .onConflictDoUpdate({
        target: [schema.academicHistory.studentId, schema.academicHistory.semesterLabel],
        set: { gpa: String(result.gpa), cgpa: String(result.cgpa), recordedAt: new Date() },
      })
  }
  if (latestCgpa !== undefined && latestCgpa !== null) {
    await db.query('update students set cgpa = $1 where student_id = $2', [latestCgpa, studentId])
  }
}

export async function markResultsChecked(db: DbClient, studentId: string): Promise<void> {
  await db.query('update students set results_checked_at = now() where student_id = $1', [studentId])
}
