"""FastAPI backend serving RailPulse delay predictions and ML diagnostics."""

from __future__ import annotations

import hashlib
import json
import random
from pathlib import Path
from typing import Optional

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from config import (
    DAYS_OF_WEEK,
    DEMO_TRAINS,
    PEAK_HOURS,
    ROUTES,
    TRAIN_TYPES,
    WEATHER_OPTIONS,
    WEEKEND_DAYS,
)

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "delay_model.joblib"
DIAGNOSTICS_PATH = BASE_DIR / "models" / "diagnostics.json"

app = FastAPI(
    title="RailPulse API",
    description="Intelligent Railway Scheduling and Delay Prediction System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

model_pipeline = None
diagnostics_cache: Optional[dict] = None


def load_artifacts() -> None:
    global model_pipeline, diagnostics_cache
    if MODEL_PATH.exists():
        model_pipeline = joblib.load(MODEL_PATH)
    if DIAGNOSTICS_PATH.exists():
        diagnostics_cache = json.loads(DIAGNOSTICS_PATH.read_text(encoding="utf-8"))


load_artifacts()


class PredictRequest(BaseModel):
    train_number: Optional[str] = ""
    route_id: str
    train_type: str = "Express / Superfast"
    last_station: str
    current_delay: float = Field(..., ge=0)
    weather: str = "Clear"
    day_of_week: str = "Monday"
    departure_hour: int = Field(..., ge=0, le=23)
    disruption: bool = False


def build_schedule_suggestion(
    train_type: str,
    next_delay: float,
    final_delay: float,
    current_delay: float,
    weather: str,
    is_peak: bool,
    is_special_case: bool,
    is_major_disruption: bool,
    remaining_stops: int,
) -> dict:
    if is_special_case:
        return {
            "severity": "advisory",
            "title": "Manual Dispatch Control Required",
            "summary": (
                "Special case disruption (accident, track work, or signal failure) bypasses "
                "statistical forecasting. Coordinate with section controller for block clearance, "
                "caution orders, and passenger diversion alerts."
            ),
            "actions": [
                "Hold automated timetable recovery calculations until track/signal clearance.",
                "Issue manual ETA updates and downstream connection holds.",
                "Reroute following Express services to alternate loop lines where available.",
            ],
            "recoverable_minutes": 0,
        }

    if is_major_disruption:
        return {
            "severity": "warning",
            "title": "Major Disruption Protocol (>300 min)",
            "summary": (
                f"Current delay of {round(current_delay)} min exceeds the standard 0–300 min "
                "regression envelope. Treat cascading estimates as indicative and prepare crew "
                "relief and connection rescheduling."
            ),
            "actions": [
                "Evaluate crew duty-hour limits and arrange relief staff at the next major junction.",
                "Pre-assign downstream rake links and issue a formal rescheduling advisory.",
                "Add a 30+ min buffer to connecting departures.",
            ],
            "recoverable_minutes": 0,
        }

    is_express = train_type == "Express / Superfast"
    recoverable = 0
    actions = []

    if is_express and next_delay > 15:
        per_stop_slack = 2.5 if weather in ("Clear", "Cloudy") else 1.2
        recoverable = min(round(next_delay * 0.45), max(3, round(remaining_stops * per_stop_slack)))
        actions.append(
            f"Grant priority clearance over slower Passenger / freight traffic (est. {recoverable} min recoverable across {remaining_stops} remaining stop(s))."
        )
        actions.append("Shorten scheduled commercial dwell times by 1–2 min at intermediate halts.")
    elif not is_express and next_delay > 15:
        recoverable = min(round(next_delay * 0.25), max(2, round(remaining_stops * 1.0)))
        actions.append(
            f"Hold at designated loop sidings only when required for Express overtakes; tighten turnaround slack to recover ~{recoverable} min."
        )

    if next_delay > 30 or final_delay > 30:
        buffer_min = 20 if max(next_delay, final_delay) < 50 else 35
        actions.append(
            f"Apply a +{buffer_min} min buffer adjustment for downstream connecting trains and platform allocation."
        )
        return {
            "severity": "elevated",
            "title": "Priority Clearance & Connection Buffer Recommended",
            "summary": (
                f"Projected delay peaks at {round(max(next_delay, final_delay))} min. "
                "Combine path prioritization with downstream buffer adjustments to prevent cascading corridor congestion."
            ),
            "actions": actions,
            "recoverable_minutes": recoverable,
        }

    if next_delay > 15:
        return {
            "severity": "moderate",
            "title": "Active Delay Recovery Window",
            "summary": (
                f"{'Express' if is_express else 'Passenger'} service is forecasted at "
                f"{round(next_delay)} min late at the next station. "
                f"Tightened dwell management can recover up to ~{recoverable} min."
            ),
            "actions": actions
            + (
                ["Monitor peak-hour headway spacing at upcoming junctions."]
                if is_peak
                else ["Maintain standard green-wave signal progression where possible."]
            ),
            "recoverable_minutes": recoverable,
        }

    delta = next_delay - current_delay
    if delta < -0.5:
        summary = (
            f"Train is on track to recover ~{abs(round(delta))} min by the next station. "
            "Maintain current slot priority and standard dwell times."
        )
    else:
        summary = (
            f"Projected delay remains within normal tolerance ({round(next_delay)} min). "
            "No timetable reshuffling or connection holds are currently needed."
        )

    return {
        "severity": "normal",
        "title": "Nominal Corridor Operations",
        "summary": summary,
        "actions": [
            "Keep scheduled platform assignments and normal dwell margins.",
            "Continue monitoring weather updates along downstream segments.",
        ],
        "recoverable_minutes": max(0, round(current_delay - final_delay)) if final_delay < current_delay else 0,
    }


@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "model_loaded": model_pipeline is not None,
        "diagnostics_loaded": diagnostics_cache is not None,
    }


@app.get("/api/routes")
def get_routes() -> dict:
    return {
        "routes": list(ROUTES.values()),
        "train_types": TRAIN_TYPES,
        "weather_options": WEATHER_OPTIONS,
        "days_of_week": DAYS_OF_WEEK,
    }


@app.get("/api/diagnostics")
def get_diagnostics() -> dict:
    if diagnostics_cache is None:
        load_artifacts()
    if diagnostics_cache is None:
        raise HTTPException(
            status_code=503,
            detail="Model diagnostics not found. Run `python train.py` in backend/ first.",
        )
    return diagnostics_cache


@app.get("/api/live-demo")
def get_live_demo(
    train_number: Optional[str] = None,
    route_id: Optional[str] = None,
) -> dict:
    cleaned = (train_number or "").strip()
    target_route_id = route_id if route_id in ROUTES else None

    if cleaned:
        # 1. Exact match in curated demo presets
        for item in DEMO_TRAINS:
            if item["train_number"] == cleaned:
                if target_route_id and item["route_id"] != target_route_id:
                    # Keep the user's selected corridor instead of unexpectedly jumping routes
                    route = ROUTES[target_route_id]
                    digest = int(hashlib.sha256(f"{cleaned}:{target_route_id}".encode("utf-8")).hexdigest()[:8], 16)
                    stations = route["stations"][:-1]
                    return {
                        "train_number": cleaned,
                        "train_name": f"{item['train_name']} (simulated on {route['code']})",
                        "route_id": target_route_id,
                        "train_type": item["train_type"],
                        "last_station": stations[digest % len(stations)],
                        "current_delay": item["current_delay"],
                        "weather": item["weather"],
                        "day_of_week": item["day_of_week"],
                        "departure_hour": item["departure_hour"],
                        "is_custom": False,
                    }
                return {**item, "is_custom": False}

        # 2. Custom train number: NEVER overwrite it with a preset demo train!
        # Generate deterministic simulated telemetry on the user's chosen corridor.
        if target_route_id is None:
            route_keys = list(ROUTES.keys())
            digest_route = int(hashlib.sha256(cleaned.encode("utf-8")).hexdigest()[:8], 16)
            target_route_id = route_keys[digest_route % len(route_keys)]

        route = ROUTES[target_route_id]
        digest = int(hashlib.sha256(f"{cleaned}:{target_route_id}".encode("utf-8")).hexdigest(), 16)
        stations = route["stations"][:-1]

        train_type = (
            "Express / Superfast"
            if cleaned.startswith(("1", "2")) or (digest % 3 != 0)
            else "Passenger / Local"
        )
        return {
            "train_number": cleaned,
            "train_name": f"Simulated feed · #{cleaned}",
            "route_id": target_route_id,
            "train_type": train_type,
            "last_station": stations[digest % len(stations)],
            "current_delay": int(4 + ((digest >> 4) % 42)),
            "weather": WEATHER_OPTIONS[(digest >> 10) % len(WEATHER_OPTIONS)],
            "day_of_week": DAYS_OF_WEEK[(digest >> 14) % len(DAYS_OF_WEEK)],
            "departure_hour": int((digest >> 18) % 24),
            "is_custom": True,
        }

    # Empty train number: cycle a demo train (preferring the active route corridor)
    candidates = (
        [t for t in DEMO_TRAINS if t["route_id"] == target_route_id]
        if target_route_id
        else DEMO_TRAINS
    )
    return {**random.choice(candidates or DEMO_TRAINS), "is_custom": False}


@app.post("/api/predict")
def predict_delay(req: PredictRequest) -> dict:
    if req.route_id not in ROUTES:
        raise HTTPException(status_code=400, detail=f"Unknown route_id: {req.route_id}")
    if req.train_type not in TRAIN_TYPES:
        raise HTTPException(status_code=400, detail=f"Unknown train_type: {req.train_type}")
    if req.weather not in WEATHER_OPTIONS:
        raise HTTPException(status_code=400, detail=f"Unknown weather: {req.weather}")
    if req.day_of_week not in DAYS_OF_WEEK:
        raise HTTPException(status_code=400, detail=f"Unknown day_of_week: {req.day_of_week}")

    route = ROUTES[req.route_id]
    stations = route["stations"]
    if req.last_station not in stations[:-1]:
        raise HTTPException(
            status_code=400,
            detail=f"Last reported station must be one of: {', '.join(stations[:-1])}",
        )

    if model_pipeline is None:
        load_artifacts()
    if model_pipeline is None and not req.disruption:
        raise HTTPException(
            status_code=503,
            detail="Trained model not found. Run `python train.py` in backend/ first.",
        )

    start_idx = stations.index(req.last_station)
    remaining_stations = stations[start_idx + 1 :]
    is_major_disruption = req.current_delay > 300
    is_peak = req.departure_hour in PEAK_HOURS
    is_weekend = req.day_of_week in WEEKEND_DAYS

    if req.disruption:
        projections = [
            {
                "station": st,
                "segment_index": start_idx + offset,
                "predicted_delay": None,
                "delta_vs_current": None,
                "delta_vs_prev": None,
                "estimated_hour": (req.departure_hour + (sum(route["segment_minutes"][start_idx : start_idx + offset + 1]) // 60)) % 24,
            }
            for offset, st in enumerate(remaining_stations)
        ]
        suggestion = build_schedule_suggestion(
            train_type=req.train_type,
            next_delay=req.current_delay,
            final_delay=req.current_delay,
            current_delay=req.current_delay,
            weather=req.weather,
            is_peak=is_peak,
            is_special_case=True,
            is_major_disruption=is_major_disruption,
            remaining_stops=len(remaining_stations),
        )
        return {
            "source": "backend",
            "model_name": diagnostics_cache["model_name"] if diagnostics_cache else "Unavailable",
            "route_id": req.route_id,
            "route_name": route["name"],
            "origin_station": req.last_station,
            "next_station": remaining_stations[0],
            "is_special_case": True,
            "is_major_disruption": is_major_disruption,
            "current_delay": round(req.current_delay, 1),
            "next_station_delay": None,
            "delta_vs_current": None,
            "projections": projections,
            "suggestion": suggestion,
        }

    # Cascading iterative prediction using the trained scikit-learn model
    projections = []
    running_delay = float(req.current_delay)
    cumulative_minutes = 0
    day_idx = DAYS_OF_WEEK.index(req.day_of_week)

    for offset, station_name in enumerate(remaining_stations):
        seg_idx = start_idx + offset
        cumulative_minutes += route["segment_minutes"][seg_idx]
        total_hours = req.departure_hour + (cumulative_minutes // 60)
        est_hour = total_hours % 24
        est_day = DAYS_OF_WEEK[(day_idx + (total_hours // 24)) % 7]

        input_df = pd.DataFrame(
            [
                {
                    "previous_delay": running_delay,
                    "weather": req.weather,
                    "departure_hour": est_hour,
                    "is_peak_hour": 1 if est_hour in PEAK_HOURS else 0,
                    "day_of_week": est_day,
                    "is_weekend": 1 if est_day in WEEKEND_DAYS else 0,
                    "train_type": req.train_type,
                    "route_id": req.route_id,
                    "segment_index": seg_idx,
                }
            ]
        )

        # For values above the training domain (>300), extrapolate linearly using delta at boundary
        if running_delay > 300:
            base_df = input_df.copy()
            base_df["previous_delay"] = 240.0
            base_pred = float(model_pipeline.predict(base_df)[0])
            predicted = max(0.0, running_delay + (base_pred - 240.0))
        else:
            predicted = max(0.0, float(model_pipeline.predict(input_df)[0]))

        predicted = round(predicted, 1)
        delta_prev = round(predicted - running_delay, 1)
        delta_curr = round(predicted - float(req.current_delay), 1)

        projections.append(
            {
                "station": station_name,
                "segment_index": seg_idx,
                "predicted_delay": predicted,
                "delta_vs_current": delta_curr,
                "delta_vs_prev": delta_prev,
                "estimated_hour": est_hour,
            }
        )
        running_delay = predicted

    next_delay = projections[0]["predicted_delay"]
    final_delay = projections[-1]["predicted_delay"]

    suggestion = build_schedule_suggestion(
        train_type=req.train_type,
        next_delay=next_delay,
        final_delay=final_delay,
        current_delay=req.current_delay,
        weather=req.weather,
        is_peak=is_peak,
        is_special_case=False,
        is_major_disruption=is_major_disruption,
        remaining_stops=len(remaining_stations),
    )

    return {
        "source": "backend",
        "model_name": diagnostics_cache["model_name"] if diagnostics_cache else "Trained Model",
        "route_id": req.route_id,
        "route_name": route["name"],
        "origin_station": req.last_station,
        "next_station": remaining_stations[0],
        "is_special_case": False,
        "is_major_disruption": is_major_disruption,
        "current_delay": round(req.current_delay, 1),
        "next_station_delay": next_delay,
        "delta_vs_current": round(next_delay - req.current_delay, 1),
        "projections": projections,
        "suggestion": suggestion,
    }
