import type { Company, Student } from '../../shared/types'

export interface CompanyMatchResult {
  company: Company & { slotsLeft?: number }
  score: number
  matchedSkills: string[]
  reasons: string[]
}

export function rankCompaniesForStudent(
  student: Pick<Student, 'course' | 'cgpa'> & { skills?: string[] },
  companies: Array<Company & { slotsLeft?: number }>,
): CompanyMatchResult[] {
  const normalizedStudentSkills = new Set(
    (student.skills || []).map((skill) => skill.trim().toLowerCase()).filter(Boolean),
  )
  const courseWords = student.course
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 3 && !['diploma', 'bsc', 'with', 'honours'].includes(word))

  return companies
    .map((company) => {
      let score = 0
      const reasons: string[] = []
      const companySkills = company.skills || []
      const matchedSkills = companySkills.filter((skill) =>
        normalizedStudentSkills.has(skill.trim().toLowerCase()),
      )

      if (matchedSkills.length > 0) {
        score += Math.min(matchedSkills.length * 18, 54)
        reasons.push(`${matchedSkills.length} matching skill${matchedSkills.length === 1 ? '' : 's'}`)
      }

      const fieldLower = (company.field_of_work || '').toLowerCase()
      const descLower = (company.description || '').toLowerCase()
      const courseMatches = courseWords.some(
        (word) => fieldLower.includes(word) || descLower.includes(word),
      )
      if (courseMatches) {
        score += 24
        reasons.push('Aligned with your programme')
      }

      if ((company.slotsLeft ?? company.openings) > 0) {
        score += 12
        reasons.push('Open intake slots')
      }

      if (typeof student.cgpa === 'number' && student.cgpa >= 3.0) {
        score += 10
        reasons.push('Strong academic standing')
      }

      return {
        company,
        score: Math.min(score, 100),
        matchedSkills,
        reasons,
      }
    })
    .sort((a, b) => b.score - a.score)
}
