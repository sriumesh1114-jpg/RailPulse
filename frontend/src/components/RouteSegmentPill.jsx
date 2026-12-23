import React from 'react'
import { ArrowRight, Calendar, CloudRain } from 'lucide-react'
import { formatHour } from '../data/constants'

export default function RouteSegmentPill({ origin, nextStation, weather, day, hour }) {
  return (
    <div className="glass-panel-soft inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-full px-4 py-2 text-xs text-black dark:text-slate-200">
      <span className="inline-flex items-center gap-1.5 font-semibold text-black dark:text-white">
        {origin}
        <ArrowRight className="h-3.5 w-3.5 text-black dark:text-blue-400" />
        <span className="underline decoration-black/40 underline-offset-2 dark:text-blue-300 dark:no-underline">
          {nextStation}
        </span>
      </span>
      <span className="hidden text-neutral-400 dark:text-slate-600 sm:inline">·</span>
      <span className="inline-flex items-center gap-1.5 text-neutral-800 dark:text-slate-300">
        <CloudRain className="h-3.5 w-3.5 text-black dark:text-indigo-300" />
        {weather}
      </span>
      <span className="hidden text-neutral-400 dark:text-slate-600 sm:inline">·</span>
      <span className="inline-flex items-center gap-1.5 text-neutral-800 tabular-nums dark:text-slate-300">
        <Calendar className="h-3.5 w-3.5 text-black dark:text-indigo-300" />
        {day}, {formatHour(hour)}
      </span>
    </div>
  )
}
