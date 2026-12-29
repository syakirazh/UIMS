import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Plus, MapPin, User, Briefcase, Users2, ChevronRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, CompanyMark, EmptyState } from '../../components/ui'
import CompanyFormModal from '../../components/CompanyFormModal'
import DemoBadge from '../../components/DemoBadge'
import SearchBox from '../../components/SearchBox'
import { matchesSearch } from '../../lib/helpers'

export default function Companies() {
  const { queries } = useApp()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const companies = queries.allCompanies().filter((c) => matchesSearch(search, c.company_name, c.field_of_work, c.address, c.contact_person))

  return (
    <div className="space-y-6">
      <PageHeader title="Companies" subtitle="Host companies that offer internship placements." icon={Building2}>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={18} /> Register company</button>
      </PageHeader>

      <SearchBox value={search} onChange={setSearch} label="Search companies" placeholder="Name, field, location…" className="sm:w-72" />

      {companies.length === 0 && (
        <EmptyState icon={Building2} title="No matches" message={`No company matches “${search.trim()}”.`}
          action={<button onClick={() => setSearch('')} className="btn-secondary">Clear search</button>} />
      )}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {companies.map((c) => (
          <Link key={c.company_id} to={`/app/companies/${c.company_id}`} className="card-interactive group flex flex-col p-5">
            <div className="flex items-start gap-3">
              <CompanyMark name={c.company_name} size={48} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold text-ink transition-colors group-hover:text-brand-700">{c.company_name}</h3>
                <p className="truncate text-sm text-muted">{c.field_of_work}</p>
              </div>
              <DemoBadge of={c} />
              <ChevronRight size={18} className="text-slate-300" />
            </div>
            <div className="mt-3 space-y-1.5 text-sm text-muted">
              <p className="flex items-center gap-2"><MapPin size={14} className="text-slate-400" /> {c.address || 'No location given'}</p>
              <p className="flex items-center gap-2"><User size={14} className="text-slate-400" /> {c.contact_person || 'No contact given'}</p>
            </div>
            <div className="mt-4 flex items-center gap-4 border-t border-line pt-3 text-sm">
              <span className="inline-flex items-center gap-1.5 text-slate-600"><Users2 size={14} className="text-brand-600" /> {c.applicantsCount} applicant{c.applicantsCount === 1 ? '' : 's'}</span>
              <span className="inline-flex items-center gap-1.5 text-slate-600"><Briefcase size={14} className="text-teal-600" /> {c.internsCount} intern{c.internsCount === 1 ? '' : 's'}</span>
            </div>
          </Link>
        ))}
      </div>

      <CompanyFormModal open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
