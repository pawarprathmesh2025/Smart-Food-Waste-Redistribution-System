from fastapi import APIRouter
from app.schemas import WasteRiskRequest, WasteRiskResponse
from app.services.waste_risk_service import estimate_waste_risk

router = APIRouter()

@router.post("/predict", response_model=WasteRiskResponse)
def predict(request: WasteRiskRequest):
    return estimate_waste_risk(request)
