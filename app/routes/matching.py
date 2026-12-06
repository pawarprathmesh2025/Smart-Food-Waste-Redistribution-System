from fastapi import APIRouter
from app.schemas import MatchingRequest, MatchingResponse
from app.services.matching_service import rank_recipients

router = APIRouter()

@router.post("/rank", response_model=MatchingResponse)
def rank(request: MatchingRequest):
    return rank_recipients(request)
