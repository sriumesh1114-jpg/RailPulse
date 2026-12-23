import React from 'react'
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Cpu, WifiOff } from 'lucide-react'

const BAR_COLORS_DARK = ['#60a5fa', '#818cf8', '#a78bfa', '#64748b']
const BAR_COLORS_LIGHT = ['#000000', '#404040', '#737373', '#a3a3a3']

function ImportanceTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null
  const item = payload[0].payload
  return (
    <div className="rounded-lg border border-black bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900/95">
      <p className="font-semibold text-black dark:text-white">{item.feature}</p>
      <p className="mt-0.5 font-mono text-black tabular-nums dark:text-blue-300">
        {item.importance.toFixed(1)}% relative share
      </p>
      <p className="text-[10px] text-neutral-600 dark:text-slate-400">
        Holdout perm. ΔR²: {item.raw_score.toFixed(4)}
      </p>
    </div>
  )
}

export default function DiagnosticsCard({ diagnostics, apiOnline }) {
  const isDark = true
  const barColors = isDark ? BAR_COLORS_DARK : BAR_COLORS_LIGHT
  const hasMetrics = Boolean(diagnostics && apiOnline)
  const features = diagnostics?.feature_importance || []

  return (
    <div className="glass-panel flex h-full flex-col rounded-2xl p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-black dark:text-indigo-300" />
            <h3 className="text-base font-bold text-black dark:text-white">
              Model Diagnostics
            </h3>
          </div>
          <p className="mt-1 text-xs text-neutral-700 dark:text-slate-400">
            {hasMetrics
              ? `${diagnostics.model_name} · ${diagnostics.test_rows} holdout rows`
              : 'Live metrics computed by train.py'}
          </p>
        </div>
      </div>

      {hasMetrics ? (
        <>
          {/* Real Holdout Metrics */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-black bg-white p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-700 dark:text-slate-400">
                Holdout MAE
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-black tabular-nums dark:text-blue-300">
                {diagnostics.holdout_mae.toFixed(2)}
                <span className="ml-1 text-xs font-normal text-neutral-600 dark:text-slate-400">
                  min
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-black bg-white p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-700 dark:text-slate-400">
                Holdout R²
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-black tabular-nums dark:text-indigo-300">
                {diagnostics.holdout_r2.toFixed(4)}
              </p>
            </div>
          </div>

          {/* Horizontal Feature Importance Bar Chart */}
          <div className="mt-5 flex-1">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-black dark:text-slate-400">
                Feature Importance
              </span>
              <span className="text-[10px] font-medium text-neutral-600 dark:text-slate-400">
                Permutation ΔR²
              </span>
            </div>

            <div className="h-[172px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={features}
                  layout="vertical"
                  margin={{ top: 2, right: 32, left: 4, bottom: 2 }}
                  barCategoryGap="24%"
                >
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    axisLine={false}
                    tickLine={false}
                    width={96}
                    tick={{ fill: isDark ? '#cbd5e1' : '#000000', fontSize: 11, fontWeight: isDark ? 400 : 500 }}
                  />
                  <Tooltip
                    cursor={{
                      fill: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(0, 0, 0, 0.05)',
                    }}
                    content={<ImportanceTooltip />}
                  />
                  <Bar
                    dataKey="importance"
                    radius={[0, 6, 6, 0]}
                    minPointSize={6}
                    background={{
                      fill: isDark ? 'rgba(30, 41, 59, 0.55)' : '#e5e5e5',
                      radius: 6,
                    }}
                  >
                    {features.map((entry, idx) => (
                      <Cell key={entry.feature} fill={barColors[idx % barColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Exact numeric readouts underneath so tiny non-zero shares remain legible */}
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-black/15 pt-3 text-[11px] dark:border-slate-800">
              {features.map((item, idx) => (
                <div key={item.feature} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate text-neutral-700 dark:text-slate-400">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: barColors[idx % barColors.length] }}
                    />
                    {item.feature}
                  </span>
                  <span className="font-mono font-medium text-black tabular-nums dark:text-slate-200">
                    {item.importance.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-3 text-[10px] leading-relaxed text-neutral-600 dark:text-slate-500">
            Trained on {diagnostics.dataset_rows.toLocaleString()} synthetic segment records
            ({diagnostics.train_rows.toLocaleString()} train /{' '}
            {diagnostics.test_rows.toLocaleString()} test).
          </p>
        </>
      ) : (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-black bg-neutral-50 p-5 text-center dark:border-slate-700 dark:bg-slate-950/45">
          <WifiOff className="h-8 w-8 text-black dark:text-amber-300/80" />
          <p className="mt-3 text-sm font-semibold text-black dark:text-slate-200">
            FastAPI backend offline
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-700 dark:text-slate-400">
            Forecasts are running via the client-side fallback. Start the backend server to
            load computed holdout MAE, R², and permutation feature importance from{' '}
            <code className="font-mono font-semibold text-black dark:text-blue-300">
              /api/diagnostics
            </code>
            .
          </p>
        </div>
      )}
    </div>
  )
}
