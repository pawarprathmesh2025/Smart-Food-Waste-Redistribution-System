
from pathlib import Path
import joblib
import pandas as pd

from app.schemas import DemandRequest

# Locate the trained model
MODEL_PATH = (
    Path(__file__).resolve().parents[2]
    / "models"
    / "demand_model.joblib"
)

# Load the model once
model = joblib.load(MODEL_PATH)


def predict_demand(data: DemandRequest) -> dict:

    # Prepare input features as a DataFrame
    input_data = pd.DataFrame([{
        "area_id": data.area_id,
        "food_type": data.food_type,
        "day_of_week": data.day_of_week,
        "month": data.month
    }])

    # Predict demand
    prediction = max(
        0.0,
        float(model.predict(input_data)[0])
    )

    recommendation = (
        "Demand appears sufficient for the available quantity."
        if prediction >= data.available_quantity_kg
        else "Consider splitting the listing across multiple suitable recipients."
    )

    return {
        "predicted_demand_kg": round(prediction, 2),
        "model_status": "trained_model",
        "recommendation": recommendation
    }
