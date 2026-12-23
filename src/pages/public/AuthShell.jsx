import { CheckCircle2, Quote } from 'lucide-react'
import LogoLink from '../../components/LogoLink'
import ThemeButton from '../../components/ThemeButton'
import { usePageTitle } from '../../lib/usePageTitle'

export default function AuthShell({ tabTitle, title, subtitle, children, footer }) {
  usePageTitle(tabTitle)
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ background: 'radial-gradient(50% 50% at 100% 0%, #1b4a82 0%, transparent 60%), radial-gradient(40% 40% at 0% 100%, #0f766e 0%, transparent 55%)' }}
        />
        <div className="relative">
          <LogoLink variant="light" />
        </div>
        <div className="relative">
          <h2 className="font-display text-3xl font-bold leading-tight text-white">
            Your internship journey, organised end to end.
          </h2>
          <ul className="mt-8 space-y-4">
            {[
              'Browse and apply to vetted host companies',
              'Track applications from applied to approved',
              'An academic supervisor to review and place you',
              'Structured supervisor and company evaluations',
            ].map((t) => (
              <li key={t} className="flex items-start gap-3 text-brand-100">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-400" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-5">
            <Quote size={20} className="text-brand-300" />
            <p className="mt-2 text-sm leading-relaxed text-brand-50">
              “UIMS made finding my placement so much easier — I applied to three companies in one
              afternoon and could see exactly where each stood.”
            </p>
            <p className="mt-3 text-xs font-medium text-brand-200">Aisyah, BSc Computer Science (sample quote)</p>
          </div>
        </div>
        <p className="relative text-xs text-brand-300">© 2026 Universiti Sultan Azlan Shah</p>
      </div>

      {/* Form panel */}
      <div className="flex min-h-screen flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:hidden"><LogoLink variant="dark" /></div>
          <ThemeButton className="ml-auto" />
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md py-8">
            <h1 className="font-display text-3xl font-bold text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
