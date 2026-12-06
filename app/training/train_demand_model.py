from pathlib import Path
import pandas as pd
import joblib
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score

ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT / "data" / "demand_dataset.csv"
MODEL_DIR = ROOT / "models"
MODEL_PATH = MODEL_DIR / "demand_model.joblib"

def main():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)
    required = {"area_id", "food_type", "day_of_week", "month", "demand_kg"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"CSV is missing columns: {sorted(missing)}")

    df = df.dropna(subset=list(required)).copy()
    X = df[["area_id", "food_type", "day_of_week", "month"]]
    y = pd.to_numeric(df["demand_kg"], errors="coerce")
    valid = y.notna() & (y >= 0)
    X, y = X.loc[valid], y.loc[valid]
    if len(X) < 10:
        raise ValueError("At least 10 valid rows are required for this demo trainer.")

    categorical = ["area_id", "food_type"]
    numeric = ["day_of_week", "month"]
    preprocess = ColumnTransformer([
        ("categorical", OneHotEncoder(handle_unknown="ignore"), categorical),
        ("numeric", "passthrough", numeric)
    ])
    pipeline = Pipeline([
        ("preprocess", preprocess),
        ("model", RandomForestRegressor(n_estimators=200, random_state=42))
    ])

    if len(X) >= 20:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )
        pipeline.fit(X_train, y_train)
        pred = pipeline.predict(X_test)
        print(f"Validation MAE: {mean_absolute_error(y_test, pred):.3f} kg")
        if y_test.nunique() > 1:
            print(f"Validation R2: {r2_score(y_test, pred):.3f}")
    else:
        pipeline.fit(X, y)
        print("Small dataset: trained on all rows; no holdout metrics reported.")

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)
    print(f"Saved model to: {MODEL_PATH}")

if __name__ == "__main__":
    main()
