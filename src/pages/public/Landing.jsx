import { Link } from 'react-router-dom'
import {
  Search, FileCheck2, MessageSquareQuote, Building2, ArrowRight, CheckCircle2,
  GraduationCap, ShieldCheck, ClipboardCheck, MapPin, Star, Users,
} from 'lucide-react'
import LogoLink from '../../components/LogoLink'
import ThemeButton from '../../components/ThemeButton'
import { useApp } from '../../context/AppContext'
import { DEPARTMENTS } from '../../../shared/constants'
import { usePageTitle } from '../../lib/usePageTitle'

function Stat({ value, label }) {
  return (
    <div>
      <p className="font-display text-3xl font-bold text-brand-700">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  )
}

function Feature({ icon: Icon, title, children, accent }) {
  return (
    <div className="card p-6">
      <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
        <Icon size={22} />
      </span>
      <h3 className="mt-4 text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">{children}</p>
    </div>
  )
}

export default function Landing() {
  usePageTitle()
  const { stats } = useApp()

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Small phones only have room for the logo without its second line */}
          <LogoLink variant="dark" className="max-[400px]:[&_[data-tagline]]:hidden" />
          <div className="flex items-center sm:gap-3">
            <ThemeButton />
            <Link to="/login" className="btn-ghost max-sm:px-2">Sign in</Link>
            <Link to="/register" className="btn-primary max-sm:px-3">Get started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: 'radial-gradient(60% 60% at 80% 0%, var(--hero-blue) 0%, transparent 60%), radial-gradient(50% 50% at 0% 20%, var(--hero-teal) 0%, transparent 55%)' }}
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <GraduationCap size={14} /> Universiti Sultan Azlan Shah
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] text-ink sm:text-5xl">
              Find the internship that{' '}
              <span className="text-brand-600">launches your career</span>.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
              UIMS connects USAS students with vetted host companies — browse companies, apply in
              minutes, and let your academic supervisor place you the whole way through.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Find internships <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                I already have an account
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={16} className="text-emerald-600" /> Vetted host companies</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={16} className="text-emerald-600" /> Track every application</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={16} className="text-emerald-600" /> Supervisor guidance</span>
            </div>
          </div>

          {/* Product preview */}
          <div className="relative">
            <div className="card p-5 shadow-[var(--shadow-pop)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Building2 size={20} />
                </span>
                <span className="badge bg-emerald-100 text-emerald-800">5 openings</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ink">TechNova Solutions</h3>
              <p className="text-sm text-muted">Software Development</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1"><MapPin size={14} /> Cyberjaya, Selangor</span>
                <span className="inline-flex items-center gap-1"><Users size={14} /> 120 employees</span>
              </div>
              <p className="mt-3 text-sm text-slate-600">Frontend, backend, and full-stack internships with real production work and mentorship.</p>
              <button className="btn-cta mt-5 w-full cursor-default">Apply now</button>
            </div>

            <div className="card absolute -bottom-7 -left-5 hidden w-60 p-4 shadow-[var(--shadow-pop)] sm:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Application status</p>
              <div className="mt-3 space-y-2.5">
                <div className="flex items-center gap-2 text-sm"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Applied · Maybank</div>
                <div className="flex items-center gap-2 text-sm"><span className="h-2 w-2 rounded-full bg-brand-500" /> Under review · Grab</div>
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 size={15} /> Placed · TechNova</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4">
          <Stat value={stats.companies} label="Partner companies" />
          <Stat value={stats.openSlots} label="Open intake slots" />
          <Stat value={stats.placed} label="Students placed" />
          <Stat value={DEPARTMENTS.length} label="Faculties supported" />
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">One platform, three roles</h2>
          <p className="mt-3 text-muted">From discovery to final evaluation, everyone stays on the same page.</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Feature icon={Search} title="Students discover & apply" accent="bg-brand-50 text-brand-700">
            Browse a directory of vetted host companies, apply with a short motivation, and track every
            application in one place.
          </Feature>
          <Feature icon={ClipboardCheck} title="Staff review & place" accent="bg-teal-50 text-teal-700">
            Academic supervisors take students under their wing, review their applications, and assign each
            student into the company they succeeded with.
          </Feature>
          <Feature icon={MessageSquareQuote} title="Staff evaluate" accent="bg-violet-50 text-violet-700">
            Supervisors rate the company and record how the student did, and students review the company
            once they finish.
          </Feature>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">How it works</h2>
            <p className="mt-3 text-muted">Three simple steps from sign-up to placement.</p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              { n: '01', icon: Search, t: 'Discover', d: 'Filter host companies by field and find the ones that fit your course and skills.' },
              { n: '02', icon: FileCheck2, t: 'Apply & track', d: 'Apply to companies and watch each application move from Applied to Under review to Approved.' },
              { n: '03', icon: ShieldCheck, t: 'Get placed', d: 'Your academic supervisor assigns you into the company — then the learning begins.' },
            ].map((s) => (
              <div key={s.n} className="relative">
                <div className="flex items-center gap-3">
                  <span className="font-display text-4xl font-bold text-brand-200">{s.n}</span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                    <s.icon size={20} />
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-ink">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="overflow-hidden rounded-2xl bg-brand-900 px-8 py-12 text-center sm:px-16 sm:py-16">
          <Star className="mx-auto mb-4 fill-amber-400 text-amber-400" size={28} />
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">Ready to find your placement?</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            Create your student profile and start applying to companies today. It only takes a minute.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn bg-white px-6 py-3 text-base text-brand-900 hover:bg-white/90">
              Get started <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="btn px-6 py-3 text-base text-white ring-1 ring-inset ring-white/30 hover:bg-white/10">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <LogoLink variant="dark" />
          <p className="text-sm text-muted">© 2026 USAS Internship Management System · Prototype</p>
        </div>
      </footer>
    </div>
  )
}
