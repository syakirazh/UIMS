import { describe, expect, it } from 'vitest'
import {
  formatAcademicSemesterLabel,
  parseExamSlipListHtml,
  parseGpaCgpaFromSlipText,
  SAMPLE_EXAM_SLIP_LIST_FIXTURE,
} from '../server/parsers/examSlipParser'

describe('examSlipParser', () => {
  it('parses student profile and semester slip references from VC HTML fixture', () => {
    const parsed = parseExamSlipListHtml(SAMPLE_EXAM_SLIP_LIST_FIXTURE)
    expect(parsed.fullName).toBe('AISYAH BINTI KARIM')
    expect(parsed.matrixNo).toBe('I21200001')
    expect(parsed.programme).toContain('SAINS KOMPUTER')
    expect(parsed.slips).toHaveLength(3)
    expect(parsed.slips[2]).toEqual({
      academicSession: 'SEMESTER I SESI 2025/2026',
      semesterNumber: 3,
      printId: '100003',
    })
  })

  it('extracts GPA/CGPA from English and Malay slip text without capturing IC/address', () => {
    const scores = parseGpaCgpaFromSlipText(
      'No KP: 010203-08-1234 Alamat: Jalan Contoh PNG: 3.72 PNGK: 3.65',
    )
    expect(scores).toEqual({ gpa: 3.72, cgpa: 3.65 })
  })

  it('formats semester label compactly for academic_history', () => {
    expect(formatAcademicSemesterLabel('SEMESTER II SESI 2025/2026', 4)).toBe('Sem 4 (2025/2026)')
  })
})
