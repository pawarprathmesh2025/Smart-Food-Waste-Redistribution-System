from fastapi import APIRouter
from app.schemas import DemandRequest, DemandResponse
from app.services.demand_service import predict_demand

router = APIRouter()

@router.post("/predict", response_model=DemandResponse)
def predict(request: DemandRequest):
    return predict_demand(request)
