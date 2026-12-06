
from pathlib import Path

import joblib
import pandas as pd

from app.schemas import WasteRiskRequest

# Load the trained model
MODEL_PATH = (
    Path(__file__).resolve().parents[2]
    / "models"
    / "waste_risk_model.joblib"
)

model = joblib.load(MODEL_PATH)


def estimate_waste_risk(data: WasteRiskRequest) -> dict:

    # IMPORTANT: Use a DataFrame, not a Python list
    input_data = pd.DataFrame([{
        "food_type": data.food_type,
        "quantity_kg": data.quantity_kg,
        "shelf_life_hours": data.shelf_life_hours,
        "demand_kg": data.demand_kg
    }])

    # Predict waste risk
    prediction = model.predict(input_data)[0]

    risk_level = str(prediction).lower()

    # Calculate probability of High risk
    probabilities = model.predict_proba(input_data)[0]

    classes = [str(label).lower() for label in model.classes_]

    high_index = classes.index("high")

    risk_score = round(
        float(probabilities[high_index]) * 100, 1
    )

    reasons = [
        f"Model predicted {risk_level} waste risk.",
        f"Food quantity: {data.quantity_kg} kg.",
        f"Shelf life: {data.shelf_life_hours} hours.",
        f"Expected demand: {data.demand_kg} kg."
    ]

    return {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "reasons": reasons,
        "safety_note": (
            "AI decision-support estimate only. "
            "This prediction does not certify food as safe. "
            "Follow food-safety rules and qualified inspection."
        )
    }
