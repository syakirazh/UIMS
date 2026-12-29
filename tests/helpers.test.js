// Small rules and calculations in src/lib/helpers.ts
import { describe, expect, it } from 'vitest'
import {
  companyRating, formatDate, isMatrixNo, isStaffNo, isStudentEmail, isValidCgpa, matchesSearch, passwordProblem,
  needsResume, primaryInternship, resumeFileError, salaryRange, savedOn, websiteUrl,
} from '../src/lib/helpers'

describe('registration rules', () => {
  it('accepts only USAS student emails', () => {
    expect(isStudentEmail('ali@student.usas.edu.my')).toBe(true)
    expect(isStudentEmail(' Ali@Student.USAS.edu.my ')).toBe(true)
    for (const email of ['ali@gmail.com', 'ali@usas.edu.my', '@student.usas.edu.my', 'ali@student.usas.edu.my.evil.com']) {
      expect(isStudentEmail(email), email).toBe(false)
    }
  })

  it('refuses a password that contains the matrix or staff number', () => {
    expect(passwordProblem('I23200001x', 'ali', 'I23200001')).toMatch(/matrix or staff number/)
    expect(passwordProblem('my-i23200001', 'ali', 'I23200001')).toMatch(/matrix or staff number/)
    expect(passwordProblem('lecturer0001', 'lina', '0001')).toMatch(/matrix or staff number/)
    expect(passwordProblem('long-enough-9', 'ali', 'I23200001')).toBe('')
    expect(isStaffNo('0001') && isStaffNo(' 1234 ')).toBe(true)
    for (const text of ['1', '00012', 'A001', '']) expect(isStaffNo(text), text).toBe(false)
  })

  it('accepts matrix numbers of I or D and 8 digits', () => {
    for (const text of ['I23200001', 'D23200001', 'i23200001', ' d23200001 ']) expect(isMatrixNo(text), text).toBe(true)
    for (const text of ['abc', 'I2320000', 'I232000011', 'X23200001', '23200001', 'USAS2026001', 'ID3200001', '']) {
      expect(isMatrixNo(text), text).toBe(false)
    }
  })

  it('accepts an empty CGPA or a number from 0 to 4', () => {
    for (const ok of ['', null, '0', '3.75', 4]) expect(isValidCgpa(ok), String(ok)).toBe(true)
    for (const bad of ['4.1', '-1', 'good']) expect(isValidCgpa(bad), bad).toBe(false)
  })
})

describe('resume files', () => {
  const pdf = (name, size = 100) => new File(['%PDF-'.padEnd(size, 'x')], name)

  it('accepts a PDF under 1 MB', async () => {
    expect(await resumeFileError(pdf('cv.pdf'))).toBeNull()
  })

  it('refuses large files, other types and renamed files', async () => {
    expect(await resumeFileError(pdf('cv.pdf', 1024 * 1024))).toMatch(/under 1 MB/)
    expect(await resumeFileError(pdf('cv.docx'))).toMatch(/PDF/)
    expect(await resumeFileError(new File(['not a pdf'], 'cv.pdf'))).toMatch(/PDF/)
  })

  it('knows when a student must upload one', () => {
    const approved = { status: 'approved' }
    expect(needsResume({ resume: null })).toBe(true)
    expect(needsResume({ resume: { status: 'rejected' } })).toBe(true)
    expect(needsResume({ resume: { status: 'submitted' } })).toBe(false)
    expect(needsResume({ resume: approved })).toBe(false)
    // A refused replacement doesn't cancel the approved resume
    expect(needsResume({ resume: { status: 'rejected', approved_version: approved } })).toBe(false)
  })
})

describe('what is shown', () => {
  it('averages company ratings', () => {
    expect(companyRating([0, 1, 2, 5, 12])).toMatchObject({ avg: 4.4, count: 20 })
    expect(companyRating([0, 0, 0, 0, 0])).toMatchObject({ avg: 0, count: 0 })
  })

  it('formats dates and allowances', () => {
    expect(formatDate('2026-06-03')).toBe('03 Jun 2026')
    expect(formatDate(null)).toBe('-')
    expect(savedOn({ date_created: '2026-01-28' })).toBe('Recorded 28 Jan 2026')
    expect(savedOn({ date_created: '2026-01-28', date_updated: '2026-06-03' })).toBe('Recorded 28 Jan 2026 · Edited 03 Jun 2026')
    expect(salaryRange(1000, 1500)).toBe('RM 1,000 – 1,500')
    expect(salaryRange(null, null)).toBe('Not specified')
  })

  it('makes company websites clickable without allowing other kinds of link', () => {
    expect(websiteUrl('mimos.my')).toBe('https://mimos.my')
    expect(websiteUrl('http://mimos.my')).toBe('http://mimos.my')
    expect(websiteUrl('javascript:alert(1)')).toBe('https://javascript:alert(1)')
  })

  it('finds a record when every word matches', () => {
    expect(matchesSearch('aisyah maybank', 'Aisyah Binti Karim', 'Maybank Digital')).toBe(true)
    expect(matchesSearch('aisyah grab', 'Aisyah Binti Karim', 'Maybank Digital')).toBe(false)
    expect(matchesSearch('', 'Anything')).toBe(true)
  })

  it('shows the active internship, then the latest, and never a cancelled one', () => {
    const old = { status: 'completed', start_date: '2024-01-01' }
    const recent = { status: 'completed', start_date: '2025-01-01' }
    const active = { status: 'ongoing', start_date: '2023-01-01' }
    const cancelled = { status: 'terminated', start_date: '2026-01-01' }
    expect(primaryInternship([old, recent, active, cancelled])).toBe(active)
    expect(primaryInternship([old, recent, cancelled])).toBe(recent)
    expect(primaryInternship([cancelled])).toBeNull()
  })
})
