import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X, Building2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, EmptyState } from '../../components/ui'
import CompanyCard from '../../components/CompanyCard'
import { readyToApply } from '../../lib/helpers'

export default function Browse() {
  const { profile, queries } = useApp()
  const studentId = profile.student_id
  const canApply = readyToApply(profile) && !queries.activeInternshipOf(studentId)
  const [search, setSearch] = useState('')
  const [field, setField] = useState('')

  const all = queries.allCompanies()
  const fields = [...new Set(all.map((c) => c.field_of_work))].sort()

  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter((c) => {
      if (field && c.field_of_work !== field) return false
      if (q) {
        const hay = `${c.company_name} ${c.field_of_work} ${c.address} ${c.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [all, search, field])

  const hasFilters = search || field
  const clear = () => { setSearch(''); setField('') }

  return (
    <div className="space-y-6">
      <PageHeader title="Find internships" subtitle="Browse our partner host companies and apply directly." icon={Building2} />

      <div className="card p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search companies by name, field, or location…"
              className="input pl-10"
              aria-label="Search companies"
            />
          </div>
          <select value={field} onChange={(e) => setField(e.target.value)} className="input cursor-pointer md:w-60" aria-label="Filter by field">
            <option value="">All fields</option>
            {fields.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="mt-3 flex items-center justify-end gap-3 text-sm">
          <span className="text-muted"><span className="font-semibold text-ink">{results.length}</span> compan{results.length === 1 ? 'y' : 'ies'}</span>
          {hasFilters && (
            <button type="button" onClick={clear} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:text-brand-700 cursor-pointer">
              <X size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No matching companies"
          message="Try removing a filter or searching for something broader."
          action={<button onClick={clear} className="btn-secondary">Clear filters</button>}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((c) => (
            <CompanyCard key={c.company_id} company={c} canApply={canApply} applied={queries.hasAppliedToCompany(studentId, c.company_id)} />
          ))}
        </div>
      )}
    </div>
  )
}
