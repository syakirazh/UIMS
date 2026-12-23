import { APPLICATION_STATUS, INTERNSHIP_STATUS, RESUME_STATUS } from '../../shared/constants'
import { formatDate, MAX_RESUME_BYTES } from '../../shared/workflow'

export * from '../../shared/workflow'

// Tiny classnames helper
export function cn(...args) {
  return args.filter(Boolean).join(' ')
}

// ---- Formatting ----------------------------------------------------------
// When a review or evaluation was written, and corrected if it was
export const savedOn = ({ date_created, date_updated }) =>
  `Recorded ${formatDate(date_created)}${date_updated ? ` · Edited ${formatDate(date_updated)}` : ''}`

export function formatDateRange(start, end) {
  return `${formatDate(start)} – ${formatDate(end)}`
}

export function salaryRange(min, max) {
  if (!min && !max) return 'Not specified'
  if (min && max) return `RM ${min.toLocaleString('en-MY')} – ${max.toLocaleString('en-MY')}`
  return `RM ${(min || max).toLocaleString('en-MY')}`
}

// breakdown = [oneStar, twoStar, threeStar, fourStar, fiveStar] counts
export function companyRating(breakdown = []) {
  const count = breakdown.reduce((a, b) => a + b, 0)
  if (!count) return { avg: 0, count: 0, breakdown }
  const total = breakdown.reduce((sum, c, i) => sum + c * (i + 1), 0)
  return { avg: Math.round((total / count) * 10) / 10, count, breakdown }
}

// Companies are saved with or without https://
export const websiteUrl = (website) => (/^https?:\/\//i.test(website) ? website : `https://${website}`)

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Deterministic avatar background from a curated palette
const AVATAR_COLORS = [
  '#1f5aa0', '#0f766e', '#7c3aed', '#b45309',
  '#be123c', '#0369a1', '#15803d', '#9333ea',
]
export function avatarColor(seed = '') {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

// Returns what is wrong with a chosen resume file, or null
export async function resumeFileError(file) {
  if (file.size >= MAX_RESUME_BYTES) return `This file is ${formatFileSize(file.size)}. It must be under 1 MB.`
  // PDF files start with "%PDF-"; a renamed file would pass a check on the name alone
  const isPdf = /\.pdf$/i.test(file.name) && (await file.slice(0, 5).text()) === '%PDF-'
  return isPdf ? null : 'Please choose a PDF file.'
}

export function formatFileSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

// ---- Status metadata (labels + badge styling) ----------------------------
export const APPLICATION_STATUS_META = {
  [APPLICATION_STATUS.APPLIED]: { label: 'Applied', badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  [APPLICATION_STATUS.UNDER_REVIEW]: { label: 'Under Review', badge: 'bg-brand-100 text-brand-800', dot: 'bg-brand-500' },
  [APPLICATION_STATUS.APPROVED]: { label: 'Approved', badge: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500' },
  [APPLICATION_STATUS.REJECTED]: { label: 'Rejected', badge: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
  [APPLICATION_STATUS.WITHDRAWN]: { label: 'Withdrawn', badge: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
}

export const INTERNSHIP_STATUS_META = {
  [INTERNSHIP_STATUS.PENDING]: { label: 'Pending', badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  [INTERNSHIP_STATUS.ONGOING]: { label: 'Ongoing', badge: 'bg-brand-100 text-brand-800', dot: 'bg-brand-500' },
  [INTERNSHIP_STATUS.COMPLETED]: { label: 'Completed', badge: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500' },
  [INTERNSHIP_STATUS.TERMINATED]: { label: 'Cancelled', badge: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
}

export const RESUME_STATUS_META = {
  [RESUME_STATUS.SUBMITTED]: { label: 'Waiting for review', badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  [RESUME_STATUS.APPROVED]: { label: 'Approved', badge: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500' },
  [RESUME_STATUS.REJECTED]: { label: 'Needs changes', badge: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
}

// True when every word typed appears somewhere in the given values
export function matchesSearch(query, ...values) {
  const text = values.filter(Boolean).join(' ').toLowerCase()
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}

// First password for an account an administrator creates. No look-alike characters (0 and O, 1 and l).
export function temporaryPassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789'
  return Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => letters[n % letters.length]).join('')
}
