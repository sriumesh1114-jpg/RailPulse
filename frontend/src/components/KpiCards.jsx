import React from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Gauge,
  Minus,
  TrainFront,
} from 'lucide-react'

export default function KpiCards({ form, prediction, routeName }) {
  const trainLabel = form.train_number?.trim() ? form.train_number.trim() : 'Not specified'
  const currentDelay = Number(prediction?.current_delay ?? form.current_delay ?? 0)
  const isSpecial = Boolean(prediction?.is_special_case)
  const nextDelay = prediction?.next_station_delay
  const delta = prediction?.delta_vs_current ?? 0

  let deltaDisplay = '—'
  let deltaTone =
    'text-black border-black bg-white dark:text-slate-400 dark:border-slate-700 dark:bg-slate-800/50'
  let DeltaIcon = Minus

  if (!isSpecial && nextDelay !== null && nextDelay !== undefined) {
    if (delta > 0.4) {
      deltaDisplay = `+${Math.round(delta)} min vs current`
      deltaTone =
        'text-white border-black bg-black dark:text-amber-200 dark:border-amber-400/35 dark:bg-amber-500/15'
      DeltaIcon = ArrowUpRight
    } else if (delta < -0.4) {
      deltaDisplay = `${Math.round(Math.abs(delta))} min recovered`
      deltaTone =
        'text-black border-black bg-neutral-100 dark:text-blue-200 dark:border-blue-400/35 dark:bg-blue-500/15'
      DeltaIcon = ArrowDownRight
    } else {
      deltaDisplay = 'Holding steady'
      deltaTone =
        'text-black border-black bg-white dark:text-indigo-200 dark:border-indigo-400/30 dark:bg-indigo-500/15'
      DeltaIcon = Minus
    }
  }

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* KPI 1: TRAIN */}
      <div className="glass-panel rounded-2xl p-5 dark:hover:border-slate-600">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-slate-400">
            Train
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-black bg-white text-black dark:border-slate-700 dark:bg-slate-800/80 dark:text-blue-300">
            <TrainFront className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-3 truncate font-mono text-2xl font-bold tracking-tight text-black tabular-nums dark:text-white">
          {trainLabel}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-neutral-700 dark:text-slate-400">
          <span className="rounded-md border border-black bg-white px-2 py-0.5 font-medium text-black dark:border-blue-400/25 dark:bg-blue-500/15 dark:text-blue-300">
            {form.train_type}
          </span>
          <span className="truncate">{routeName}</span>
        </div>
      </div>

      {/* KPI 2: CURRENT DELAY */}
      <div className="glass-panel rounded-2xl p-5 dark:hover:border-slate-600">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-slate-400">
            Current Delay
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-black bg-white text-black dark:border-slate-700 dark:bg-slate-800/80 dark:text-blue-300">
            <Clock className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="font-mono text-3xl font-bold tracking-tight text-black tabular-nums dark:text-white">
            {Math.round(currentDelay)}
          </span>
          <span className="text-sm font-medium text-neutral-700 dark:text-slate-400">min</span>
        </div>
        <p className="mt-2.5 truncate text-xs text-neutral-700 dark:text-slate-400">
          Last reported at{' '}
          <span className="font-semibold text-black dark:text-slate-200">
            {form.last_station}
          </span>
        </p>
      </div>

      {/* KPI 3: NEXT-STATION FORECAST */}
      <div className="glass-panel relative overflow-hidden rounded-2xl p-5 dark:hover:border-blue-400/35">
        <div className="pointer-events-none absolute -right-10 -top-10 hidden h-28 w-28 rounded-full bg-blue-400/15 blur-2xl dark:block" />
        <div className="relative flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-slate-400">
            Next-Station Forecast
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-black bg-black text-white dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300">
            <Gauge className="h-4 w-4" />
          </span>
        </div>

        {isSpecial ? (
          <>
            <p className="mt-3 text-xl font-bold tracking-tight text-black dark:text-amber-200">
              Special Case
            </p>
            <p className="mt-2.5 text-xs text-neutral-700 dark:text-amber-300/85">
              Outside ML regression envelope
            </p>
          </>
        ) : (
          <>
            <div className="relative mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-bold tracking-tight text-black tabular-nums dark:text-blue-300">
                {nextDelay !== null && nextDelay !== undefined ? Math.round(nextDelay) : '—'}
              </span>
              <span className="text-sm font-medium text-neutral-700 dark:text-slate-400">min</span>
            </div>
            <div className="relative mt-2.5 flex flex-wrap items-center gap-2">
              <span
                className={[
                  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                  deltaTone,
                ].join(' ')}
              >
                <DeltaIcon className="h-3 w-3" />
                {deltaDisplay}
              </span>
              <span className="truncate text-xs text-neutral-700 dark:text-slate-400">
                at {prediction?.next_station || 'next stop'}
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
