import React from 'react'
import { AlertTriangle, ShieldAlert } from 'lucide-react'

export default function DisruptionBanner({ isSpecialCase, isMajorDisruption, currentDelay }) {
  if (!isSpecialCase && !isMajorDisruption) return null

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 backdrop-blur-md dark:border dark:border-amber-400/40 dark:bg-amber-500/10 sm:flex-row sm:items-start">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black bg-black text-white dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-300">
        {isSpecialCase ? (
          <ShieldAlert className="h-5 w-5" />
        ) : (
          <AlertTriangle className="h-5 w-5" />
        )}
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-black dark:text-amber-200">
            {isSpecialCase
              ? 'Special Case outside the ML model'
              : 'Major Disruption Threshold Exceeded (>300 min)'}
          </h3>
          <span className="rounded-full border border-black bg-black px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
            Advisory
          </span>
        </div>
        <p className="text-xs leading-relaxed text-neutral-800 dark:text-amber-100/85">
          {isSpecialCase
            ? 'Active accident, track work, or signal failure detected. Standard statistical delay regression has been paused so operators do not rely on nominal corridor forecasts. Switch to manual section control and caution orders until track clearance.'
            : `Reported delay of ${Math.round(currentDelay)} min exceeds the validated 0–300 min training envelope. Cascading projections below are boundary-extrapolated indicators only and require manual dispatch verification.`}
        </p>
      </div>
    </div>
  )
}
