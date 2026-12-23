import React, { useMemo, useState } from 'react'
import { History, Search, Trash2 } from 'lucide-react'
import { formatHour } from '../data/constants'

export default function HistoryTable({ items, onDelete, onClearAll }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) =>
      [
        item.train_number,
        item.train_type,
        item.route_name,
        item.origin_station,
        item.next_station,
        item.weather,
        item.day_of_week,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    )
  }, [items, query])

  return (
    <section className="glass-panel rounded-2xl p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <History className="h-4 w-4 text-black dark:text-blue-400" />
          <h3 className="text-base font-bold text-black dark:text-white">
            Forecast History
          </h3>
          <span className="rounded-full border border-black bg-black px-2.5 py-0.5 font-mono text-xs text-white tabular-nums dark:border-slate-700 dark:bg-slate-950/70 dark:text-blue-300">
            {items.length}
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-black dark:text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by train, route, station..."
              className="ops-input py-2 pl-9 pr-3 text-xs sm:w-64"
            />
          </div>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={onClearAll}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black bg-white px-3 py-2 text-xs font-medium text-black transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-amber-400/40 dark:hover:bg-amber-500/10 dark:hover:text-amber-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/40 bg-neutral-50 px-4 py-10 text-center dark:border-slate-800 dark:bg-slate-950/35">
            <p className="text-sm font-medium text-black dark:text-slate-300">
              {items.length === 0
                ? 'No forecasts saved yet.'
                : 'No saved forecasts match your filter.'}
            </p>
            <p className="mt-1 text-xs text-neutral-600 dark:text-slate-500">
              {items.length === 0
                ? 'Click "Save to history" in the sidebar to log snapshots in browser storage.'
                : 'Try searching by a different train number, route, or station name.'}
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-black text-[10px] font-bold uppercase tracking-[0.12em] text-black dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4">Saved</th>
                <th className="py-3 pr-4">Train</th>
                <th className="py-3 pr-4">Route</th>
                <th className="py-3 pr-4">Segment</th>
                <th className="py-3 pr-4">Conditions</th>
                <th className="py-3 pr-4 text-right">Current</th>
                <th className="py-3 pr-4 text-right">Forecast</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/15 dark:divide-slate-800/70">
              {filtered.map((item) => {
                const isSpecial = item.is_special_case
                const delta = item.delta_vs_current ?? 0
                const deltaBadge =
                  delta > 0.4
                    ? {
                        text: `+${Math.round(delta)}m`,
                        cls: 'border-black bg-black text-white dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200',
                      }
                    : delta < -0.4
                      ? {
                          text: `${Math.round(delta)}m`,
                          cls: 'border-black bg-neutral-100 text-black dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-200',
                        }
                      : {
                          text: '0m',
                          cls: 'border-black bg-white text-black dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300',
                        }

                return (
                  <tr
                    key={item.id}
                    className="transition hover:bg-neutral-100 dark:hover:bg-blue-400/[0.05]"
                  >
                    <td className="whitespace-nowrap py-3 pr-4 font-mono text-[11px] text-neutral-700 tabular-nums dark:text-slate-400">
                      {item.saved_at_label}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <p className="font-mono font-semibold text-black dark:text-white">
                        {item.train_number || 'Not specified'}
                      </p>
                      <p className="text-[10px] text-neutral-600 dark:text-slate-500">
                        {item.train_type?.includes('Express') ? 'Express / SF' : 'Passenger'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-neutral-800 dark:text-slate-300">
                      {item.route_name}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-black dark:text-slate-200">
                      {item.origin_station}{' '}
                      <span className="font-bold text-black dark:text-blue-400">→</span>{' '}
                      {item.next_station}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-neutral-700 dark:text-slate-400">
                      {item.weather} · {item.day_of_week.slice(0, 3)},{' '}
                      {formatHour(item.departure_hour)}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-right font-mono font-medium text-black tabular-nums dark:text-slate-200">
                      {Math.round(item.current_delay)} min
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-right">
                      {isSpecial ? (
                        <span className="rounded-md border border-black bg-black px-2 py-0.5 text-[10px] font-semibold text-white dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                          Special Case
                        </span>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-2">
                          <span className="font-mono font-bold text-black tabular-nums dark:text-white">
                            {Math.round(item.next_station_delay)} min
                          </span>
                          <span
                            className={[
                              'rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                              deltaBadge.cls,
                            ].join(' ')}
                          >
                            {deltaBadge.text}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Delete forecast for ${item.train_number || 'train'}`}
                        className="rounded-lg p-1.5 text-black transition hover:bg-black hover:text-white dark:text-slate-500 dark:hover:bg-amber-500/15 dark:hover:text-amber-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}
