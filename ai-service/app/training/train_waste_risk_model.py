
from pathlib import Path
import pandas as pd
import joblib

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline

ROOT = Path(__file__).resolve().parents[2]

DATA_PATH = ROOT / "data" / "waste_risk_dataset.csv"
MODEL_DIR = ROOT / "models"
MODEL_PATH = MODEL_DIR / "waste_risk_model.joblib"


def main():
    df = pd.read_csv(DATA_PATH)

    required = {
        "food_type",
        "quantity_kg",
        "shelf_life_hours",
        "demand_kg",
        "waste_risk"
    }

    missing = required - set(df.columns)

    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")

    df = df.dropna(subset=list(required))

    X = df[
        ["food_type", "quantity_kg", "shelf_life_hours", "demand_kg"]
    ]

    y = df["waste_risk"]

    categorical = ["food_type"]
    numeric = ["quantity_kg", "shelf_life_hours", "demand_kg"]

    preprocess = ColumnTransformer([
        ("categorical", OneHotEncoder(handle_unknown="ignore"), categorical),
        ("numeric", "passthrough", numeric)
    ])

    pipeline = Pipeline([
        ("preprocess", preprocess),
        ("model", RandomForestClassifier(
            n_estimators=200,
            random_state=42,
            class_weight="balanced"
        ))
    ])

    pipeline.fit(X, y)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)

    print("Waste risk model trained successfully!")
    print(f"Saved model to: {MODEL_PATH}")
    print("Classes:", pipeline.named_steps["model"].classes_)


if __name__ == "__main__":
    main()
