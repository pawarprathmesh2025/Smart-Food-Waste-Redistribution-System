
from pathlib import Path

import joblib
import pandas as pd

from app.schemas import MatchingRequest

# Load the trained recipient model
MODEL_PATH = (
    Path(__file__).resolve().parents[2]
    / "models"
    / "recipient_model.joblib"
)

model = joblib.load(MODEL_PATH)


def rank_recipients(data: MatchingRequest) -> dict:
    results = []
    food = data.food_type.strip().lower()

    for recipient in data.recipients:
        accepted = {
            item.strip().lower()
            for item in recipient.accepted_food_types
        }

        # Hard check: recipient must accept this food type
        if food not in accepted and "all" not in accepted:
            continue

        # Do not recommend recipients with no capacity or no need
        if recipient.capacity_kg <= 0 or recipient.required_quantity_kg <= 0:
            continue

        # Allow partial delivery when the recipient cannot take
        # the entire available quantity.
        suggested = min(
            data.available_quantity_kg,
            recipient.capacity_kg,
            recipient.required_quantity_kg
        )

        if suggested <= 0:
            continue

        # Build the exact features used during model training
        input_data = pd.DataFrame([{
            "food_type": data.food_type,
            "quantity_kg": suggested,
            "distance_km": recipient.distance_km,
            "recipient_capacity_kg": recipient.capacity_kg,
            "required_quantity_kg": recipient.required_quantity_kg,
            "people_served": recipient.people_served,
            "urgency_hours": recipient.urgency_hours,
            "accepts_food_type": 1
        }])

        # Predict recipient suitability
        prediction = model.predict(input_data)[0]

        probabilities = model.predict_proba(input_data)[0]
        classes = [int(value) for value in model.classes_]

        suitable_index = classes.index(1)
        score = float(probabilities[suitable_index]) * 100

        # Only include recipients classified as suitable
        if int(prediction) != 1:
            continue

        explanation = [
            f"Recipient accepts {data.food_type}.",
            f"Distance: {recipient.distance_km} km.",
            f"Recipient capacity: {recipient.capacity_kg} kg.",
            f"Required quantity: {recipient.required_quantity_kg} kg.",
            f"People served: {recipient.people_served}.",
            f"Urgency: {recipient.urgency_hours} hours."
        ]

        results.append({
            "recipient_id": recipient.recipient_id,
            "name": recipient.name,
            "score": round(score, 2),
            "suggested_quantity_kg": round(suggested, 2),
            "explanation": explanation
        })

    # Highest suitability probability first
    results.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return {"matches": results}
