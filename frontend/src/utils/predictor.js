import {
  DAYS_OF_WEEK,
  DEMO_TRAINS,
  PEAK_HOURS,
  ROUTES,
  WEATHER_OPTIONS,
  WEEKEND_DAYS,
} from '../data/constants'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

const WEATHER_EFFECT = {
  Clear: 0.0,
  Cloudy: 1.1,
  Rain: 4.8,
  'Heavy Rain / Fog': 11.4,
}

function buildScheduleSuggestion({
  trainType,
  nextDelay,
  finalDelay,
  currentDelay,
  weather,
  isPeak,
  isSpecialCase,
  isMajorDisruption,
  remainingStops,
}) {
  if (isSpecialCase) {
    return {
      severity: 'advisory',
      title: 'Manual Dispatch Control Required',
      summary:
        'Special case disruption (accident, track work, or signal failure) bypasses statistical forecasting. Coordinate with section controller for block clearance, caution orders, and passenger diversion alerts.',
      actions: [
        'Hold automated timetable recovery calculations until track/signal clearance.',
        'Issue manual ETA updates and downstream connection holds.',
        'Reroute following Express services to alternate loop lines where available.',
      ],
      recoverable_minutes: 0,
    }
  }

  if (isMajorDisruption) {
    return {
      severity: 'warning',
      title: 'Major Disruption Protocol (>300 min)',
      summary: `Current delay of ${Math.round(currentDelay)} min exceeds the standard 0–300 min regression envelope. Treat cascading estimates as indicative and prepare crew relief and connection rescheduling.`,
      actions: [
        'Evaluate crew duty-hour limits and arrange relief staff at the next major junction.',
        'Pre-assign downstream rake links and issue a formal rescheduling advisory.',
        'Add a 30+ min buffer to connecting departures.',
      ],
      recoverable_minutes: 0,
    }
  }

  const isExpress = trainType === 'Express / Superfast'
  let recoverable = 0
  const actions = []

  if (isExpress && nextDelay > 15) {
    const perStopSlack = weather === 'Clear' || weather === 'Cloudy' ? 2.5 : 1.2
    recoverable = Math.min(
      Math.round(nextDelay * 0.45),
      Math.max(3, Math.round(remainingStops * perStopSlack))
    )
    actions.push(
      `Grant priority clearance over slower Passenger / freight traffic (est. ${recoverable} min recoverable across ${remainingStops} remaining stop(s)).`
    )
    actions.push('Shorten scheduled commercial dwell times by 1–2 min at intermediate halts.')
  } else if (!isExpress && nextDelay > 15) {
    recoverable = Math.min(
      Math.round(nextDelay * 0.25),
      Math.max(2, Math.round(remainingStops * 1.0))
    )
    actions.push(
      `Hold at designated loop sidings only when required for Express overtakes; tighten turnaround slack to recover ~${recoverable} min.`
    )
  }

  if (nextDelay > 30 || finalDelay > 30) {
    const bufferMin = Math.max(nextDelay, finalDelay) < 50 ? 20 : 35
    actions.push(
      `Apply a +${bufferMin} min buffer adjustment for downstream connecting trains and platform allocation.`
    )
    return {
      severity: 'elevated',
      title: 'Priority Clearance & Connection Buffer Recommended',
      summary: `Projected delay peaks at ${Math.round(Math.max(nextDelay, finalDelay))} min. Combine path prioritization with downstream buffer adjustments to prevent cascading corridor congestion.`,
      actions,
      recoverable_minutes: recoverable,
    }
  }

  if (nextDelay > 15) {
    return {
      severity: 'moderate',
      title: 'Active Delay Recovery Window',
      summary: `${isExpress ? 'Express' : 'Passenger'} service is forecasted at ${Math.round(nextDelay)} min late at the next station. Tightened dwell management can recover up to ~${recoverable} min.`,
      actions: [
        ...actions,
        isPeak
          ? 'Monitor peak-hour headway spacing at upcoming junctions.'
          : 'Maintain standard green-wave signal progression where possible.',
      ],
      recoverable_minutes: recoverable,
    }
  }

  const delta = nextDelay - currentDelay
  const summary =
    delta < -0.5
      ? `Train is on track to recover ~${Math.abs(Math.round(delta))} min by the next station. Maintain current slot priority and standard dwell times.`
      : `Projected delay remains within normal tolerance (${Math.round(nextDelay)} min). No timetable reshuffling or connection holds are currently needed.`

  return {
    severity: 'normal',
    title: 'Nominal Corridor Operations',
    summary,
    actions: [
      'Keep scheduled platform assignments and normal dwell margins.',
      'Continue monitoring weather updates along downstream segments.',
    ],
    recoverable_minutes: finalDelay < currentDelay ? Math.max(0, Math.round(currentDelay - finalDelay)) : 0,
  }
}

export function predictFallback(payload) {
  const route = ROUTES.find((r) => r.id === payload.route_id) || ROUTES[0]
  const stations = route.stations
  const startIdx = Math.max(0, stations.indexOf(payload.last_station))
  const remainingStations = stations.slice(startIdx + 1)
  const currentDelay = Math.max(0, Number(payload.current_delay) || 0)
  const isMajorDisruption = currentDelay > 300
  const isPeak = PEAK_HOURS.has(Number(payload.departure_hour))

  if (payload.disruption) {
    let cumulative = 0
    const projections = remainingStations.map((station, offset) => {
      const segIdx = startIdx + offset
      cumulative += route.segmentMinutes[segIdx] || 45
      return {
        station,
        segment_index: segIdx,
        predicted_delay: null,
        delta_vs_current: null,
        delta_vs_prev: null,
        estimated_hour: (Number(payload.departure_hour) + Math.floor(cumulative / 60)) % 24,
      }
    })
    return {
      source: 'fallback',
      model_name: 'Client-side fallback (backend offline)',
      route_id: route.id,
      route_name: route.name,
      origin_station: stations[startIdx],
      next_station: remainingStations[0],
      is_special_case: true,
      is_major_disruption: isMajorDisruption,
      current_delay: Math.round(currentDelay * 10) / 10,
      next_station_delay: null,
      delta_vs_current: null,
      projections,
      suggestion: buildScheduleSuggestion({
        trainType: payload.train_type,
        nextDelay: currentDelay,
        finalDelay: currentDelay,
        currentDelay,
        weather: payload.weather,
        isPeak,
        isSpecialCase: true,
        isMajorDisruption,
        remainingStops: remainingStations.length,
      }),
    }
  }

  let runningDelay = currentDelay
  let cumulativeMinutes = 0
  const dayIdx = Math.max(0, DAYS_OF_WEEK.indexOf(payload.day_of_week))
  const isExpress = payload.train_type === 'Express / Superfast'

  const projections = remainingStations.map((station, offset) => {
    const segIdx = startIdx + offset
    cumulativeMinutes += route.segmentMinutes[segIdx] || 45
    const totalHours = Number(payload.departure_hour) + Math.floor(cumulativeMinutes / 60)
    const estHour = totalHours % 24
    const estDay = DAYS_OF_WEEK[(dayIdx + Math.floor(totalHours / 24)) % 7]

    const weatherImpact = WEATHER_EFFECT[payload.weather] ?? 0
    const peakImpact = PEAK_HOURS.has(estHour) ? 3.8 : 0.15
    const weekendImpact = WEEKEND_DAYS.has(estDay) ? 1.9 : 0.1
    const congestion = (route.junctionCongestion[segIdx] ?? 0.5) - 0.5

    let recovery = 0
    if (isExpress) {
      if (payload.weather === 'Clear' && runningDelay > 1) {
        recovery = -Math.min(runningDelay, 2.0)
      } else if (payload.weather === 'Cloudy' && runningDelay > 3) {
        recovery = -Math.min(runningDelay, 1.1)
      } else if (runningDelay > 12) {
        recovery = -0.4
      }
    } else {
      recovery = runningDelay > 0 ? 1.2 : 0.5
    }

    const next = Math.max(
      0,
      Math.round((runningDelay + weatherImpact + peakImpact + weekendImpact + recovery + congestion * 1.1) * 10) / 10
    )
    const deltaPrev = Math.round((next - runningDelay) * 10) / 10
    const deltaCurr = Math.round((next - currentDelay) * 10) / 10
    runningDelay = next

    return {
      station,
      segment_index: segIdx,
      predicted_delay: next,
      delta_vs_current: deltaCurr,
      delta_vs_prev: deltaPrev,
      estimated_hour: estHour,
    }
  })

  const nextDelay = projections[0]?.predicted_delay ?? currentDelay
  const finalDelay = projections[projections.length - 1]?.predicted_delay ?? currentDelay

  return {
    source: 'fallback',
    model_name: 'Client-side fallback (backend offline)',
    route_id: route.id,
    route_name: route.name,
    origin_station: stations[startIdx],
    next_station: remainingStations[0],
    is_special_case: false,
    is_major_disruption: isMajorDisruption,
    current_delay: Math.round(currentDelay * 10) / 10,
    next_station_delay: nextDelay,
    delta_vs_current: Math.round((nextDelay - currentDelay) * 10) / 10,
    projections,
    suggestion: buildScheduleSuggestion({
      trainType: payload.train_type,
      nextDelay,
      finalDelay,
      currentDelay,
      weather: payload.weather,
      isPeak,
      isSpecialCase: false,
      isMajorDisruption,
      remainingStops: remainingStations.length,
    }),
  }
}

export async function fetchDiagnostics(signal) {
  const res = await fetch(`${API_BASE}/api/diagnostics`, { signal })
  if (!res.ok) throw new Error(`Diagnostics HTTP ${res.status}`)
  return res.json()
}

function stableHash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function buildSimulatedDemo(trainNumber, routeId) {
  const cleaned = String(trainNumber || '').trim()
  const activeRoute =
    ROUTES.find((r) => r.id === routeId) ||
    ROUTES[stableHash(cleaned || 'default') % ROUTES.length]
  const stations = activeRoute.stations.slice(0, -1)

  if (cleaned) {
    const preset = DEMO_TRAINS.find((t) => t.train_number === cleaned)
    if (preset) {
      if (routeId && preset.route_id !== routeId) {
        const h = stableHash(`${cleaned}:${activeRoute.id}`)
        return {
          ...preset,
          train_name: `${preset.train_name} (simulated on ${activeRoute.code})`,
          route_id: activeRoute.id,
          last_station: stations[h % stations.length],
          is_custom: false,
        }
      }
      return { ...preset, is_custom: false }
    }

    // Custom train number: preserve user's train number AND selected route corridor
    const h = stableHash(`${cleaned}:${activeRoute.id}`)
    const trainType =
      cleaned.startsWith('1') || cleaned.startsWith('2') || h % 3 !== 0
        ? 'Express / Superfast'
        : 'Passenger / Local'
    return {
      train_number: cleaned,
      train_name: `Simulated feed · #${cleaned}`,
      route_id: activeRoute.id,
      train_type: trainType,
      last_station: stations[h % stations.length],
      current_delay: 4 + ((h >>> 4) % 42),
      weather: WEATHER_OPTIONS[(h >>> 10) % WEATHER_OPTIONS.length],
      day_of_week: DAYS_OF_WEEK[(h >>> 14) % DAYS_OF_WEEK.length],
      departure_hour: (h >>> 18) % 24,
      is_custom: true,
    }
  }

  const candidates = routeId
    ? DEMO_TRAINS.filter((t) => t.route_id === routeId)
    : DEMO_TRAINS
  const pick = candidates[Math.floor(Math.random() * candidates.length)] || DEMO_TRAINS[0]
  return { ...pick, is_custom: false }
}

export async function fetchLiveDemo(trainNumber, routeId) {
  const cleaned = String(trainNumber || '').trim()
  try {
    const params = new URLSearchParams()
    if (cleaned) params.set('train_number', cleaned)
    if (routeId) params.set('route_id', routeId)
    const query = params.toString() ? `?${params.toString()}` : ''
    const res = await fetch(`${API_BASE}/api/live-demo${query}`)
    if (!res.ok) throw new Error('Demo endpoint unavailable')
    const data = await res.json()
    // Defensive guard: never allow stale server response to overwrite a typed train number
    if (cleaned && data.train_number !== cleaned) {
      return buildSimulatedDemo(cleaned, routeId)
    }
    return data
  } catch {
    return buildSimulatedDemo(cleaned, routeId)
  }
}

export async function requestPrediction(payload, signal) {
  try {
    const res = await fetch(`${API_BASE}/api/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    })
    if (!res.ok) {
      throw new Error(`Predict HTTP ${res.status}`)
    }
    return { data: await res.json(), online: true }
  } catch (err) {
    if (err.name === 'AbortError') throw err
    return { data: predictFallback(payload), online: false }
  }
}
