import React from 'react'
import {
  Activity,
  AlertTriangle,
  BookmarkPlus,
  CloudRain,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Radio,
  TrainFront,
  X,
} from 'lucide-react'
import {
  DAYS_OF_WEEK,
  ROUTES,
  TRAIN_TYPES,
  WEATHER_OPTIONS,
  formatHour,
} from '../data/constants'

export default function Sidebar({
  form,
  onChange,
  onLiveDemo,
  liveLoading,
  liveLabel,
  onSaveHistory,
  onOpenIrctc,
  isOpenMobile,
  onCloseMobile,
}) {
  const activeRoute = ROUTES.find((r) => r.id === form.route_id) || ROUTES[0]
  const stationOptions = activeRoute.stations.slice(0, -1)
  const delayNum = Number(form.current_delay)
  const isDelayOutOfRange = Number.isFinite(delayNum) && delayNum > 300
  const isNegative = Number.isFinite(delayNum) && delayNum < 0

  const handleRouteChange = (routeId) => {
    const nextRoute = ROUTES.find((r) => r.id === routeId) || ROUTES[0]
    onChange({
      route_id: routeId,
      last_station: nextRoute.stations[0],
    })
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm dark:bg-slate-950/75 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-40 flex w-[320px] flex-col border-r border-black bg-white transition-all duration-300 ease-out dark:border-slate-800/80 dark:bg-slate-900/90',
          'lg:translate-x-0 dark:lg:bg-slate-900/75',
          isOpenMobile ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-black px-5 py-4 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-black bg-black text-white dark:border-blue-400/30 dark:bg-gradient-to-br dark:from-blue-500/25 dark:to-indigo-500/20 dark:text-blue-300 dark:shadow-lg dark:shadow-blue-500/20">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-black dark:text-white">
                RailPulse
              </h2>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-600 dark:text-blue-300/85">
                Journey Details
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-black transition hover:bg-neutral-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Controls Scroll Area */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Train Number + Live Auto-Fill */}
          <div>
            <label htmlFor="train-number" className="ops-label">
              <span className="flex items-center gap-1.5">
                <TrainFront className="h-3.5 w-3.5 text-black dark:text-blue-400" />
                Train Number
              </span>
              {liveLabel && (
                <span className="max-w-[140px] truncate text-[10px] font-normal normal-case tracking-normal text-neutral-700 dark:text-blue-300">
                  {liveLabel}
                </span>
              )}
            </label>
            <div className="flex gap-2">
              <input
                id="train-number"
                type="text"
                inputMode="numeric"
                placeholder="e.g., 12801"
                value={form.train_number}
                onChange={(e) => onChange({ train_number: e.target.value })}
                className="ops-input font-mono"
              />
              <button
                type="button"
                onClick={onLiveDemo}
                disabled={liveLoading}
                title="Simulate fetching live train station, delay, and weather"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-black bg-white px-3 py-2 text-xs font-semibold text-black transition hover:bg-black hover:text-white disabled:opacity-60 dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25 dark:hover:text-blue-200"
              >
                {liveLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Radio className="h-3.5 w-3.5" />
                )}
                Live
              </button>
            </div>
            <p className="mt-1 text-[11px] text-neutral-600 dark:text-slate-500">
              Enter any train number; Live keeps it and simulates status on your selected corridor.
            </p>
          </div>

          {/* Route Selector */}
          <div>
            <label htmlFor="route-select" className="ops-label">
              <span className="flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-black dark:text-blue-400" />
                Route Corridor
              </span>
            </label>
            <select
              id="route-select"
              value={form.route_id}
              onChange={(e) => handleRouteChange(e.target.value)}
              className="ops-input cursor-pointer"
            >
              {ROUTES.map((r) => (
                <option
                  key={r.id}
                  value={r.id}
                  className="bg-white text-black dark:bg-slate-900 dark:text-slate-100"
                >
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Train Type Selector */}
          <div>
            <span className="ops-label">Train Type</span>
            <div className="grid grid-cols-2 gap-2">
              {TRAIN_TYPES.map((type) => {
                const active = form.train_type === type
                const shortLabel = type.includes('Express') ? 'Express / SF' : 'Passenger'
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onChange({ train_type: type })}
                    className={[
                      'rounded-xl border px-3 py-2 text-xs font-semibold transition',
                      active
                        ? 'border-black bg-black text-white dark:border-blue-400/55 dark:bg-blue-500/25 dark:text-blue-200 dark:shadow-lg dark:shadow-blue-500/20'
                        : 'border-black bg-white text-black hover:bg-neutral-100 dark:border-slate-700/70 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200',
                    ].join(' ')}
                  >
                    {shortLabel}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Last Reported Station */}
          <div>
            <label htmlFor="last-station" className="ops-label">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-black dark:text-blue-400" />
                Last Reported Station
              </span>
            </label>
            <select
              id="last-station"
              value={form.last_station}
              onChange={(e) => onChange({ last_station: e.target.value })}
              className="ops-input cursor-pointer"
            >
              {stationOptions.map((st, idx) => (
                <option
                  key={st}
                  value={st}
                  className="bg-white text-black dark:bg-slate-900 dark:text-slate-100"
                >
                  {idx + 1}. {st}
                </option>
              ))}
            </select>
          </div>

          {/* Current Delay */}
          <div>
            <label htmlFor="current-delay" className="ops-label">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-black dark:text-blue-400" />
                Current Delay (min)
              </span>
              <span className="font-mono text-[10px] font-medium text-neutral-600 dark:text-slate-400">
                0–300
              </span>
            </label>
            <input
              id="current-delay"
              type="number"
              min={0}
              max={600}
              step={1}
              value={form.current_delay}
              onChange={(e) => {
                const val = e.target.value
                onChange({ current_delay: val === '' ? '' : Number(val) })
              }}
              className={[
                'ops-input font-mono tabular-nums',
                isDelayOutOfRange || isNegative
                  ? 'border-2 border-black dark:border-amber-500/70'
                  : '',
              ].join(' ')}
            />
            {isDelayOutOfRange && (
              <p className="mt-1.5 flex items-start gap-1.5 text-[11px] font-medium leading-snug text-black dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Flagged as major disruption (&gt;300 min). Estimates extend beyond the core model range.
              </p>
            )}
            {isNegative && (
              <p className="mt-1.5 text-[11px] font-medium text-black dark:text-amber-300">
                Delay must be 0 minutes or greater.
              </p>
            )}
          </div>

          {/* Weather & Day Row */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label htmlFor="weather-select" className="ops-label">
                <span className="flex items-center gap-1.5">
                  <CloudRain className="h-3.5 w-3.5 text-black dark:text-blue-400" />
                  Weather
                </span>
              </label>
              <select
                id="weather-select"
                value={form.weather}
                onChange={(e) => onChange({ weather: e.target.value })}
                className="ops-input cursor-pointer"
              >
                {WEATHER_OPTIONS.map((w) => (
                  <option
                    key={w}
                    value={w}
                    className="bg-white text-black dark:bg-slate-900 dark:text-slate-100"
                  >
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="day-select" className="ops-label">
                Day of Week
              </label>
              <select
                id="day-select"
                value={form.day_of_week}
                onChange={(e) => onChange({ day_of_week: e.target.value })}
                className="ops-input cursor-pointer"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option
                    key={d}
                    value={d}
                    className="bg-white text-black dark:bg-slate-900 dark:text-slate-100"
                  >
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Departure Hour Slider */}
          <div>
            <div className="ops-label">
              <span>Departure Hour</span>
              <span className="rounded-md border border-black bg-white px-2 py-0.5 font-mono text-xs font-semibold text-black tabular-nums dark:border-blue-400/25 dark:bg-slate-950/80 dark:text-blue-300">
                {formatHour(form.departure_hour)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={23}
              step={1}
              value={form.departure_hour}
              onChange={(e) => onChange({ departure_hour: Number(e.target.value) })}
              className="ops-slider mt-1"
              aria-label="Departure hour"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] font-medium text-neutral-600 dark:text-slate-500">
              <span>00:00</span>
              <span>Peak: 07–10 / 17–21</span>
              <span>23:00</span>
            </div>
          </div>

          {/* Special Case / Disruption Toggle */}
          <div
            className={[
              'rounded-xl border p-3.5 transition',
              form.disruption
                ? 'border-black bg-black text-white dark:border-amber-400/45 dark:bg-amber-500/10'
                : 'border-black bg-white dark:border-slate-800 dark:bg-slate-950/50',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={[
                    'text-xs font-semibold',
                    form.disruption
                      ? 'text-white dark:text-amber-200'
                      : 'text-black dark:text-slate-200',
                  ].join(' ')}
                >
                  Special Case / Disruption
                </p>
                <p
                  className={[
                    'mt-0.5 text-[11px] leading-snug',
                    form.disruption
                      ? 'text-neutral-300 dark:text-slate-400'
                      : 'text-neutral-600 dark:text-slate-400',
                  ].join(' ')}
                >
                  Accident / Track Work / Signal Failure
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.disruption}
                onClick={() => onChange({ disruption: !form.disruption })}
                className={[
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition',
                  form.disruption
                    ? 'border-white bg-white dark:border-amber-300/60 dark:bg-amber-400/85'
                    : 'border-black bg-neutral-200 dark:border-slate-600 dark:bg-slate-800',
                ].join(' ')}
              >
                <span
                  className={[
                    'inline-block h-4 w-4 rounded-full transition-transform',
                    form.disruption
                      ? 'translate-x-6 bg-black dark:bg-slate-950'
                      : 'translate-x-1 bg-black dark:bg-slate-950',
                  ].join(' ')}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="space-y-2.5 border-t border-black bg-white p-5 dark:border-slate-800/80 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={onSaveHistory}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 active:scale-[0.99] dark:bg-gradient-to-r dark:from-blue-500 dark:to-indigo-500 dark:shadow-lg dark:shadow-blue-500/20 dark:hover:brightness-110"
          >
            <BookmarkPlus className="h-4 w-4" />
            Save to history
          </button>
          <button
            type="button"
            onClick={onOpenIrctc}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-black bg-white px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-black hover:text-white dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:border-blue-400/50 dark:hover:bg-blue-500/10 dark:hover:text-blue-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Check IRCTC PNR status
          </button>
        </div>
      </aside>
    </>
  )
}
