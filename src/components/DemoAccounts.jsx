import { DEMO_PASSWORD } from '../data/mockData'
import ResetDemoButton from './ResetDemoButton'
import { Avatar } from './ui'

// Quick sign-in below the login form. Only in the demo, which runs without a server.
export default function DemoAccounts({ demo }) {
  return (
    <>
      <div className="my-7 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" />
        Or try a demo account
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {demo.users.map((acc) => (
          <button
            key={acc.username}
            type="button"
            onClick={() => demo.loginAs(acc.username)}
            className="card-interactive flex items-center gap-3 p-3 text-left"
          >
            <Avatar name={acc.name} size={36} />
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-snug text-ink">{acc.name}</span>
              <span className="mt-0.5 block text-xs text-muted">{acc.note}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        All demo passwords are <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-ink">{DEMO_PASSWORD}</code>
      </p>
      <ResetDemoButton className="mx-auto mt-2 flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink cursor-pointer" />
    </>
  )
}
