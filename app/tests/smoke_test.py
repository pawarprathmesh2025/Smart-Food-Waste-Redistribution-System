import json
from urllib.request import Request, urlopen

BASE = "http://127.0.0.1:8000"

def post(path, payload):
    request = Request(
        BASE + path,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urlopen(request, timeout=10) as response:
        print(path, response.status)
        print(response.read().decode("utf-8"))

if __name__ == "__main__":
    print(urlopen(BASE + "/health", timeout=10).read().decode("utf-8"))
    post("/api/waste-risk/predict", {
        "food_type": "cooked_meal",
        "hours_since_preparation": 3,
        "storage_temperature_c": 4,
        "packaging_intact": True,
        "is_perishable": True
    })
    post("/api/demand/predict", {
        "area_id": "A1",
        "food_type": "vegetables",
        "day_of_week": 2,
        "month": 11,
        "available_quantity_kg": 20
    })
    post("/api/matching/rank", {
        "food_type": "vegetables",
        "available_quantity_kg": 20,
        "recipients": [
            {
                "recipient_id": "R1",
                "name": "Community Kitchen",
                "accepted_food_types": ["vegetables", "all"],
                "required_quantity_kg": 15,
                "capacity_kg": 25,
                "distance_km": 2.5,
                "urgency": 5
            },
            {
                "recipient_id": "R2",
                "name": "Shelter",
                "accepted_food_types": ["cooked_meal"],
                "required_quantity_kg": 10,
                "capacity_kg": 10,
                "distance_km": 1,
                "urgency": 4
            }
        ]
    })
