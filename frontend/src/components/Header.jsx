import React from 'react'
import { Menu, Server, WifiOff } from 'lucide-react'

export default function Header({ apiOnline, onOpenMobileMenu }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/70 text-slate-200 transition hover:border-blue-400/50 hover:text-blue-300 lg:hidden"
            aria-label="Open journey details sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-300">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa]" />
            OPERATIONS DASHBOARD · LIVE PLANNING
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Stay ahead of the delay.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
          Forecast cascading station delays across regional corridors, evaluate real-time recovery margins, and apply intelligent schedule adjustments before congestion compounds.
        </p>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-end">
        <span
          className={[
            'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md',
            apiOnline
              ? 'border-blue-400/30 bg-blue-500/15 text-blue-200'
              : 'border-amber-400/30 bg-amber-500/10 text-amber-200',
          ].join(' ')}
        >
          {apiOnline ? (
            <>
              <Server className="h-3.5 w-3.5 text-blue-300" />
              ML API Connected
            </>
          ) : (
            <>
              <WifiOff className="h-3.5 w-3.5 text-amber-300" />
              Client Fallback Mode
            </>
          )}
        </span>
      </div>
    </header>
  )
}
