
from pathlib import Path
import pandas as pd
import joblib

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

ROOT = Path(__file__).resolve().parents[2]

DATA_PATH = ROOT / "data" / "recipient_dataset.csv"
MODEL_DIR = ROOT / "models"
MODEL_PATH = MODEL_DIR / "recipient_model.joblib"


def main():
    # Load dataset
    df = pd.read_csv(DATA_PATH)

    required = {
        "food_type",
        "quantity_kg",
        "distance_km",
        "recipient_capacity_kg",
        "required_quantity_kg",
        "people_served",
        "urgency_hours",
        "accepts_food_type",
        "is_suitable"
    }

    missing = required - set(df.columns)

    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")

    df = df.dropna(subset=list(required))

    # Input features
    X = df.drop(columns=["is_suitable"])

    # Target
    y = df["is_suitable"].astype(int)

    if y.nunique() < 2:
        raise ValueError("Dataset must contain both 0 and 1 labels.")

    categorical = ["food_type"]

    numeric = [
        "quantity_kg",
        "distance_km",
        "recipient_capacity_kg",
        "required_quantity_kg",
        "people_served",
        "urgency_hours",
        "accepts_food_type"
    ]

    # Preprocessing
    preprocess = ColumnTransformer([
        ("categorical",
         OneHotEncoder(handle_unknown="ignore"),
         categorical),
        ("numeric", "passthrough", numeric)
    ])

    # ML model
    pipeline = Pipeline([
        ("preprocess", preprocess),
        ("model", RandomForestClassifier(
            n_estimators=200,
            random_state=42,
            class_weight="balanced"
        ))
    ])

    # Split dataset
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.25,
        random_state=42,
        stratify=y
    )

    # Train
    pipeline.fit(X_train, y_train)

    # Evaluate
    predictions = pipeline.predict(X_test)

    print("Recipient model trained!")
    print("Accuracy:", accuracy_score(y_test, predictions))
    print(classification_report(y_test, predictions))

    # Save model
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)

    print(f"Model saved to: {MODEL_PATH}")


if __name__ == "__main__":
    main()
