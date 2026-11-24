from pydantic import BaseModel, Field
from typing import Optional, List


class WasteRiskRequest(BaseModel):
    food_type: str = Field(..., examples=["Cooked Meals"])
    quantity_kg: float = Field(..., gt=0)
    shelf_life_hours: float = Field(..., ge=0)
    demand_kg: float = Field(..., ge=0)


class WasteRiskResponse(BaseModel):
    risk_score: float
    risk_level: str
    reasons: List[str]
    safety_note: str

class DemandRequest(BaseModel):
    area_id: str
    food_type: str
    day_of_week: int = Field(..., ge=0, le=6)
    month: int = Field(..., ge=1, le=12)
    available_quantity_kg: float = Field(..., ge=0)

class DemandResponse(BaseModel):
    predicted_demand_kg: float
    model_status: str
    recommendation: str


class Recipient(BaseModel):
    recipient_id: str
    name: str
    accepted_food_types: List[str]
    required_quantity_kg: float = Field(..., ge=0)
    capacity_kg: float = Field(..., ge=0)
    distance_km: float = Field(..., ge=0)
    people_served: int = Field(..., ge=0)
    urgency_hours: float = Field(..., ge=0)


class MatchingRequest(BaseModel):
    food_type: str
    available_quantity_kg: float = Field(..., gt=0)
    recipients: List[Recipient]

class MatchResult(BaseModel):
    recipient_id: str
    name: str
    score: float
    suggested_quantity_kg: float
    explanation: List[str]

class MatchingResponse(BaseModel):
    matches: List[MatchResult]
