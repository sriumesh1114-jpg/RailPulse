import React from 'react'
import { CheckCircle2, Compass, ShieldAlert, Sparkles, TimerReset } from 'lucide-react'

const SEVERITY_STYLES = {
  normal: {
    border: 'border-black dark:border-blue-400/25',
    badge:
      'border-black bg-white text-black dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-200',
    iconBg:
      'bg-black text-white border-black dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/30',
    label: 'Optimal Flow',
    Icon: CheckCircle2,
  },
  moderate: {
    border: 'border-black dark:border-indigo-400/30',
    badge:
      'border-black bg-neutral-100 text-black dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200',
    iconBg:
      'bg-black text-white border-black dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/30',
    label: 'Recovery Window',
    Icon: TimerReset,
  },
  elevated: {
    border: 'border-black dark:border-amber-400/35',
    badge:
      'border-black bg-black text-white dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200',
    iconBg:
      'bg-black text-white border-black dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30',
    label: 'Priority Action',
    Icon: Compass,
  },
  warning: {
    border: 'border-2 border-black dark:border dark:border-amber-400/45',
    badge:
      'border-black bg-black text-white dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
    iconBg:
      'bg-black text-white border-black dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/40',
    label: 'Disruption',
    Icon: ShieldAlert,
  },
  advisory: {
    border: 'border-2 border-black dark:border dark:border-amber-400/45',
    badge:
      'border-black bg-black text-white dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
    iconBg:
      'bg-black text-white border-black dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/40',
    label: 'Manual Control',
    Icon: ShieldAlert,
  },
}

export default function ScheduleSuggestion({ suggestion }) {
  if (!suggestion) return null
  const style = SEVERITY_STYLES[suggestion.severity] || SEVERITY_STYLES.normal
  const Icon = style.Icon

  return (
    <section
      className={['glass-panel rounded-2xl border p-5 transition', style.border].join(' ')}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div
          className={[
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            style.iconBg,
          ].join(' ')}
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-slate-400">
                <Sparkles className="h-3 w-3 text-black dark:text-blue-400" />
                Intelligent Schedule Suggestion
              </span>
              <span
                className={[
                  'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                  style.badge,
                ].join(' ')}
              >
                {style.label}
              </span>
            </div>
            {suggestion.recoverable_minutes > 0 && (
              <span className="rounded-lg border border-black bg-white px-2.5 py-1 font-mono text-xs font-semibold text-black tabular-nums dark:border-blue-400/25 dark:bg-blue-500/15 dark:text-blue-300">
                Est. ~{suggestion.recoverable_minutes} min recoverable
              </span>
            )}
          </div>

          <h3 className="text-base font-bold text-black dark:text-white">
            {suggestion.title}
          </h3>
          <p className="text-sm leading-relaxed text-neutral-800 dark:text-slate-300">
            {suggestion.summary}
          </p>

          {Array.isArray(suggestion.actions) && suggestion.actions.length > 0 && (
            <ul className="mt-2 grid grid-cols-1 gap-2 pt-1 md:grid-cols-2">
              {suggestion.actions.map((action) => (
                <li
                  key={action}
                  className="flex items-start gap-2 rounded-xl border border-black/25 bg-neutral-50 px-3 py-2 text-xs text-black dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-black dark:bg-blue-400" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
