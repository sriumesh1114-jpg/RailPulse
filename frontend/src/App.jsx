import React, { useEffect, useMemo, useRef, useState } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import KpiCards from './components/KpiCards'
import RouteSegmentPill from './components/RouteSegmentPill'
import DisruptionBanner from './components/DisruptionBanner'
import DelayChart from './components/DelayChart'
import DiagnosticsCard from './components/DiagnosticsCard'
import ScheduleSuggestion from './components/ScheduleSuggestion'
import HistoryTable from './components/HistoryTable'
import IrctcModal from './components/IrctcModal'
import { ROUTES } from './data/constants'
import {
  fetchDiagnostics,
  fetchLiveDemo,
  predictFallback,
  requestPrediction,
} from './utils/predictor'
import { loadHistory, saveHistory } from './utils/storage'

const INITIAL_FORM = {
  train_number: '',
  route_id: 'vskp-bza',
  train_type: 'Express / Superfast',
  last_station: 'Samalkot',
  current_delay: 24,
  weather: 'Rain',
  day_of_week: 'Friday',
  departure_hour: 18,
  disruption: false,
}

export default function App() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [prediction, setPrediction] = useState(() => predictFallback(INITIAL_FORM))
  const [diagnostics, setDiagnostics] = useState(null)
  const [apiOnline, setApiOnline] = useState(false)
  const [history, setHistory] = useState(() => loadHistory())
  const [mobileOpen, setMobileOpen] = useState(false)
  const [irctcOpen, setIrctcOpen] = useState(false)
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveLabel, setLiveLabel] = useState('')
  const [toast, setToast] = useState('')
  const diagnosticsRef = useRef(null)

  useEffect(() => {
    diagnosticsRef.current = diagnostics
  }, [diagnostics])

  const activeRoute = useMemo(
    () => ROUTES.find((r) => r.id === form.route_id) || ROUTES[0],
    [form.route_id]
  )

  const handleFormChange = (patch) => {
    setForm((prev) => {
      const next = { ...prev, ...patch }
      // Always keep last_station valid for the selected route corridor
      if (patch.route_id !== undefined || patch.last_station !== undefined) {
        const nextRoute = ROUTES.find((r) => r.id === next.route_id) || ROUTES[0]
        const validStations = nextRoute.stations.slice(0, -1)
        if (!validStations.includes(next.last_station)) {
          next.last_station = validStations[0]
        }
      }
      return next
    })
    if (patch.train_number !== undefined || patch.route_id !== undefined) {
      setLiveLabel('')
    }
  }

  // Persist history to localStorage whenever it changes
  useEffect(() => {
    saveHistory(history)
  }, [history])

  // Fetch real model diagnostics on mount
  useEffect(() => {
    const controller = new AbortController()
    fetchDiagnostics(controller.signal)
      .then((data) => {
        setDiagnostics(data)
        setApiOnline(true)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setApiOnline(false)
        }
      })
    return () => controller.abort()
  }, [])

  // Fetch live prediction whenever journey details change (graceful fallback if offline)
  useEffect(() => {
    const sanitizedDelay =
      form.current_delay === '' || Number.isNaN(Number(form.current_delay))
        ? 0
        : Math.max(0, Number(form.current_delay))

    const routeObj = ROUTES.find((r) => r.id === form.route_id) || ROUTES[0]
    const validStations = routeObj.stations.slice(0, -1)
    const safeStation = validStations.includes(form.last_station)
      ? form.last_station
      : validStations[0]

    const payload = {
      train_number: form.train_number.trim(),
      route_id: routeObj.id,
      train_type: form.train_type,
      last_station: safeStation,
      current_delay: sanitizedDelay,
      weather: form.weather,
      day_of_week: form.day_of_week,
      departure_hour: Number(form.departure_hour),
      disruption: Boolean(form.disruption),
    }

    // Show synchronous preview immediately so switching corridors never flashes stale stations
    setPrediction(predictFallback(payload))

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const { data, online } = await requestPrediction(payload, controller.signal)
        setPrediction(data)
        setApiOnline(online)
        if (online && !diagnosticsRef.current) {
          fetchDiagnostics(controller.signal)
            .then(setDiagnostics)
            .catch(() => {})
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setPrediction(predictFallback(payload))
          setApiOnline(false)
        }
      }
    }, 90)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [form])

  const showToast = (msg) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr))
    }, 2600)
  }

  const handleLiveDemo = async () => {
    setLiveLoading(true)
    try {
      const typedNumber = form.train_number.trim()
      const demo = await fetchLiveDemo(typedNumber, form.route_id)
      const targetRoute = ROUTES.find((r) => r.id === demo.route_id) || activeRoute
      const validStations = targetRoute.stations.slice(0, -1)
      const safeStation = validStations.includes(demo.last_station)
        ? demo.last_station
        : validStations[0]

      setForm({
        train_number: typedNumber || demo.train_number,
        route_id: targetRoute.id,
        train_type: demo.train_type,
        last_station: safeStation,
        current_delay: demo.current_delay,
        weather: demo.weather,
        day_of_week: demo.day_of_week,
        departure_hour: demo.departure_hour,
        disruption: false,
      })
      setLiveLabel(demo.train_name || 'Demo telemetry loaded')
      showToast(
        demo.is_custom
          ? `Simulated feed loaded for train ${typedNumber} on ${targetRoute.name}`
          : `Loaded demo feed for ${demo.train_number} (${demo.train_name})`
      )
    } finally {
      setLiveLoading(false)
    }
  }

  const handleSaveHistory = () => {
    if (!prediction) return
    const now = new Date()
    const entry = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      saved_at_label: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      train_number: form.train_number.trim() || 'Not specified',
      train_type: form.train_type,
      route_name: activeRoute.name,
      origin_station: prediction.origin_station,
      next_station: prediction.next_station,
      weather: form.weather,
      day_of_week: form.day_of_week,
      departure_hour: form.departure_hour,
      current_delay: prediction.current_delay,
      next_station_delay: prediction.next_station_delay,
      delta_vs_current: prediction.delta_vs_current,
      is_special_case: prediction.is_special_case,
    }
    setHistory((prev) => [entry, ...prev])
    showToast('Forecast saved to history')
    setMobileOpen(false)
  }

  const handleDeleteHistory = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id))
  }

  const handleClearHistory = () => {
    setHistory([])
    showToast('Cleared forecast history')
  }

  return (
    <div className="min-h-screen text-slate-900 transition-colors duration-200 dark:text-slate-100">
      <Sidebar
        form={form}
        onChange={handleFormChange}
        onLiveDemo={handleLiveDemo}
        liveLoading={liveLoading}
        liveLabel={liveLabel}
        onSaveHistory={handleSaveHistory}
        onOpenIrctc={() => setIrctcOpen(true)}
        isOpenMobile={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Scrollable Operations Dashboard */}
      <main className="min-h-screen px-4 py-5 sm:px-6 lg:ml-[320px] lg:px-10 lg:py-7">
        <div className="mx-auto max-w-6xl space-y-6">
          <Header
            apiOnline={apiOnline}
            onOpenMobileMenu={() => setMobileOpen(true)}
          />

          <KpiCards
            form={form}
            prediction={prediction}
            routeName={activeRoute.name}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <RouteSegmentPill
              origin={prediction?.origin_station || form.last_station}
              nextStation={prediction?.next_station || activeRoute.stations[1]}
              weather={form.weather}
              day={form.day_of_week}
              hour={form.departure_hour}
            />
          </div>

          <DisruptionBanner
            isSpecialCase={prediction?.is_special_case}
            isMajorDisruption={prediction?.is_major_disruption}
            currentDelay={prediction?.current_delay ?? form.current_delay}
          />

          {/* Remaining Route Projection (65% Chart / 35% Diagnostics) */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="min-w-0 xl:col-span-8">
              <DelayChart prediction={prediction} />
            </div>
            <div className="min-w-0 xl:col-span-4">
              <DiagnosticsCard diagnostics={diagnostics} apiOnline={apiOnline} />
            </div>
          </section>

          <ScheduleSuggestion suggestion={prediction?.suggestion} />

          <HistoryTable
            items={history}
            onDelete={handleDeleteHistory}
            onClearAll={handleClearHistory}
          />

          <footer className="border-t border-black pt-5 text-center text-xs text-neutral-700 dark:border-slate-800 dark:text-slate-500">
            Demo only: forecasts use synthetic historical data and are not official railway
            information.
          </footer>
        </div>
      </main>

      <IrctcModal open={irctcOpen} onClose={() => setIrctcOpen(false)} />

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-black bg-black px-4 py-2.5 text-xs font-medium text-white shadow-xl backdrop-blur-md dark:border-blue-400/35 dark:bg-slate-900/95 dark:text-blue-200">
          {toast}
        </div>
      )}
    </div>
  )
}
