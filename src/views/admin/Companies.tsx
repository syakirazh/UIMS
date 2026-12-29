import { useState } from 'react'
import Link from 'next/link'
import { Building2, Plus, MapPin, User, Briefcase, Users2, ChevronRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, CompanyMark, EmptyState } from '@/components/ui/Primitives'
import CompanyFormModal from '@/components/companies/CompanyFormModal'
import SearchBox from '@/components/ui/SearchBox'
import { matchesSearch } from '../../lib/helpers'

export default function Companies() {
  const { queries } = useApp()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const companies = queries.allCompanies().filter((c) => matchesSearch(search, c.company_name, c.field_of_work, c.address, c.contact_person))

  return (
    <div className="space-y-3.5">
      <PageHeader title="Companies" subtitle="Host companies that offer internship placements." icon={Building2}>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={search} onChange={setSearch} label="Search companies" placeholder="Name, field, location..." className="w-full sm:w-56" />
          <button onClick={() => setOpen(true)} className="btn-primary btn-sm h-8 shrink-0 px-3 text-xs"><Plus size={13} /> Register company</button>
        </div>
      </PageHeader>

      {companies.length === 0 && (
        <EmptyState icon={Building2} title="No matches" message={`No company matches “${search.trim()}”.`}
          action={<button onClick={() => setSearch('')} className="btn-secondary btn-sm">Clear search</button>} />
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {companies.map((c) => (
          <Link key={c.company_id} href={`/app/companies/${c.company_id}`} className="card-interactive group flex flex-col p-4">
            <div className="flex items-start gap-2.5">
              <CompanyMark name={c.company_name} size={40} />
              <div className="min-w-0 flex-1 leading-tight">
                <h3 className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-brand-700">{c.company_name}</h3>
                <p className="mt-0.5 truncate text-xs text-muted">{c.field_of_work}</p>
              </div>
              <ChevronRight size={16} className="shrink-0 text-slate-300" />
            </div>
            <div className="mt-2.5 space-y-1 text-xs text-muted">
              <p className="flex items-center gap-1.5 truncate"><MapPin size={12} className="shrink-0 text-slate-400" /> {c.address || 'No location given'}</p>
              <p className="flex items-center gap-1.5 truncate"><User size={12} className="shrink-0 text-slate-400" /> {c.contact_person || 'No contact given'}</p>
            </div>
            <div className="mt-3 flex items-center gap-4 border-t border-line pt-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600"><Users2 size={13} className="text-brand-600" /> {c.applicantsCount} applicant{c.applicantsCount === 1 ? '' : 's'}</span>
              <span className="inline-flex items-center gap-1.5 text-slate-600"><Briefcase size={13} className="text-teal-600" /> {c.internsCount} intern{c.internsCount === 1 ? '' : 's'}</span>
            </div>
          </Link>
        ))}
      </div>

      <CompanyFormModal open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
