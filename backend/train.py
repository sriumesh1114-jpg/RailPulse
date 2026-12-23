"""Generate synthetic railway delay dataset and train the RailPulse ML model.

Run from the backend directory:
    python train.py
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from config import (
    DAYS_OF_WEEK,
    PEAK_HOURS,
    ROUTES,
    TRAIN_TYPES,
    WEATHER_OPTIONS,
    WEEKEND_DAYS,
)

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"
CSV_PATH = DATA_DIR / "train_delays.csv"
MODEL_PATH = MODELS_DIR / "delay_model.joblib"
DIAGNOSTICS_PATH = MODELS_DIR / "diagnostics.json"

WEATHER_DELAY_EFFECT = {
    "Clear": 0.0,
    "Cloudy": 1.1,
    "Rain": 4.8,
    "Heavy Rain / Fog": 11.4,
}


def generate_synthetic_dataset(n_rows: int = 2800, seed: int = 42) -> pd.DataFrame:
    """Create a realistic synthetic historical dataset of segment delay propagation."""
    rng = np.random.default_rng(seed)
    route_ids = list(ROUTES.keys())

    rows = []
    for _ in range(n_rows):
        route_id = str(rng.choice(route_ids))
        route = ROUTES[route_id]
        n_segments = len(route["stations"]) - 1
        seg_idx = int(rng.integers(0, n_segments))
        train_type = str(rng.choice(TRAIN_TYPES, p=[0.6, 0.4]))
        weather = str(rng.choice(WEATHER_OPTIONS, p=[0.48, 0.24, 0.18, 0.10]))
        day_of_week = str(rng.choice(DAYS_OF_WEEK))
        departure_hour = int(rng.integers(0, 24))

        # Previous delay skewed realistically toward 0–60 min with occasional longer delays
        regime = rng.random()
        if regime < 0.25:
            prev_delay = float(rng.uniform(0, 6))
        elif regime < 0.80:
            prev_delay = float(rng.uniform(6, 45))
        elif regime < 0.95:
            prev_delay = float(rng.uniform(45, 95))
        else:
            prev_delay = float(rng.uniform(95, 160))
        prev_delay = round(prev_delay, 1)

        is_peak = 1 if departure_hour in PEAK_HOURS else 0
        is_weekend = 1 if day_of_week in WEEKEND_DAYS else 0
        congestion = route["junction_congestion"][seg_idx]

        # Weather impact (second strongest driver after previous delay, plus speed-restriction drag)
        weather_impact = WEATHER_DELAY_EFFECT[weather] * rng.uniform(0.85, 1.25)
        if weather == "Heavy Rain / Fog":
            weather_impact += prev_delay * 0.08
        elif weather == "Rain":
            weather_impact += prev_delay * 0.03

        # Peak hour traffic (07:00-10:00 and 17:00-21:00)
        peak_impact = rng.uniform(3.5, 7.2) if is_peak else rng.uniform(-0.3, 0.8)

        # Weekend passenger surge
        weekend_impact = rng.uniform(2.0, 4.4) if is_weekend else rng.uniform(-0.2, 0.6)

        # Recovery vs accumulation by train type:
        # Express trains gradually recover 1–3 min per clear segment when delayed.
        # Passenger trains hold or slightly gain delay.
        if train_type == "Express / Superfast":
            if weather == "Clear" and prev_delay > 1.0:
                recovery = -min(prev_delay, rng.uniform(1.0, 3.0))
            elif weather == "Cloudy" and prev_delay > 3.0:
                recovery = -min(prev_delay, rng.uniform(0.4, 1.8))
            elif prev_delay > 12.0:
                recovery = -rng.uniform(0.0, 0.8)
            else:
                recovery = 0.0
        else:
            recovery = rng.uniform(0.4, 2.2) if prev_delay > 0 else rng.uniform(0.0, 1.2)

        noise = float(rng.normal(0.0, 2.1))
        next_delay = (
            prev_delay
            + weather_impact
            + peak_impact
            + weekend_impact
            + recovery
            + (congestion - 0.5) * 1.4
            + noise
        )
        next_delay = round(float(np.clip(next_delay, 0.0, 360.0)), 1)

        rows.append(
            {
                "route_id": route_id,
                "from_station": route["stations"][seg_idx],
                "to_station": route["stations"][seg_idx + 1],
                "segment_index": seg_idx,
                "train_type": train_type,
                "previous_delay": prev_delay,
                "weather": weather,
                "day_of_week": day_of_week,
                "departure_hour": departure_hour,
                "is_peak_hour": is_peak,
                "is_weekend": is_weekend,
                "next_delay": next_delay,
            }
        )

    return pd.DataFrame(rows)


def build_feature_matrix(df: pd.DataFrame) -> pd.DataFrame:
    return df[
        [
            "previous_delay",
            "weather",
            "departure_hour",
            "is_peak_hour",
            "day_of_week",
            "is_weekend",
            "train_type",
            "route_id",
            "segment_index",
        ]
    ].copy()


def group_permutation_importance(
    pipeline: Pipeline,
    X_test: pd.DataFrame,
    y_test: pd.Series,
    random_state: int = 42,
) -> tuple[list[dict], dict[str, float]]:
    """Compute exact holdout permutation importance and group into user-facing drivers."""
    perm = permutation_importance(
        pipeline,
        X_test,
        y_test,
        n_repeats=10,
        random_state=random_state,
        scoring="r2",
    )

    raw_importances = {
        col: max(0.0, float(val))
        for col, val in zip(X_test.columns, perm.importances_mean)
    }

    # Combine engineered indicators with their parent driver
    grouped = {
        "Previous delay": raw_importances["previous_delay"],
        "Weather": raw_importances["weather"],
        "Hour": raw_importances["departure_hour"] + raw_importances["is_peak_hour"],
        "Day": raw_importances["day_of_week"] + raw_importances["is_weekend"],
    }
    extras = {
        "Train type": raw_importances["train_type"],
        "Route / segment": raw_importances["route_id"] + raw_importances["segment_index"],
    }

    total_core = sum(grouped.values()) or 1.0
    total_all = sum(grouped.values()) + sum(extras.values()) or 1.0

    core_items = [
        {
            "feature": name,
            "importance": round((val / total_core) * 100.0, 1),
            "raw_score": round(val, 4),
            "share_of_all": round((val / total_all) * 100.0, 1),
        }
        for name, val in grouped.items()
    ]
    core_items.sort(key=lambda x: x["importance"], reverse=True)

    return core_items, {k: round(v, 4) for k, v in {**grouped, **extras}.items()}


def train_and_save() -> dict:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    df = generate_synthetic_dataset(n_rows=2800, seed=42)
    df.to_csv(CSV_PATH, index=False)

    X = build_feature_matrix(df)
    y = df["next_delay"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    numeric_features = ["previous_delay", "departure_hour", "is_peak_hour", "is_weekend", "segment_index"]
    categorical_features = ["weather", "day_of_week", "train_type", "route_id"]

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_features),
            ("cat", OneHotEncoder(handle_unknown="ignore"), categorical_features),
        ]
    )

    candidates = {
        "Ridge Regression": Pipeline(
            steps=[("prep", preprocessor), ("model", Ridge(alpha=1.0))]
        ),
        "Random Forest Regressor": Pipeline(
            steps=[
                ("prep", preprocessor),
                (
                    "model",
                    RandomForestRegressor(
                        n_estimators=220,
                        max_depth=14,
                        min_samples_leaf=3,
                        random_state=42,
                        n_jobs=-1,
                    ),
                ),
            ]
        ),
    }

    best_name = ""
    best_pipeline = None
    best_mae = float("inf")
    comparison = []

    for name, pipe in candidates.items():
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        mae = float(mean_absolute_error(y_test, preds))
        r2 = float(r2_score(y_test, preds))
        comparison.append({"model": name, "mae": round(mae, 3), "r2": round(r2, 4)})
        if mae < best_mae:
            best_mae = mae
            best_name = name
            best_pipeline = pipe

    assert best_pipeline is not None
    final_preds = best_pipeline.predict(X_test)
    holdout_mae = float(mean_absolute_error(y_test, final_preds))
    holdout_r2 = float(r2_score(y_test, final_preds))

    feature_importances, raw_grouped = group_permutation_importance(
        best_pipeline, X_test, y_test, random_state=42
    )

    diagnostics = {
        "model_name": best_name,
        "dataset_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "holdout_mae": round(holdout_mae, 2),
        "holdout_r2": round(holdout_r2, 4),
        "feature_importance": feature_importances,
        "raw_grouped_importance": raw_grouped,
        "model_comparison": comparison,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }

    joblib.dump(best_pipeline, MODEL_PATH)
    DIAGNOSTICS_PATH.write_text(json.dumps(diagnostics, indent=2), encoding="utf-8")

    print(f"Saved dataset ({len(df)} rows) -> {CSV_PATH}")
    print(f"Selected model: {best_name}")
    print(f"Holdout MAE: {holdout_mae:.2f} min | Holdout R²: {holdout_r2:.4f}")
    print("Feature importance (core drivers):")
    for item in feature_importances:
        print(f"  - {item['feature']}: {item['importance']:.1f}%")
    print(f"Saved model -> {MODEL_PATH}")
    print(f"Saved diagnostics -> {DIAGNOSTICS_PATH}")
    return diagnostics


if __name__ == "__main__":
    train_and_save()
