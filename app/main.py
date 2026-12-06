from fastapi import FastAPI
from app.routes import waste_risk, demand, matching

app = FastAPI(
    title="Smart Food Redistribution AI Service",
    version="1.0.0",
    description="AI decision-support APIs for food waste risk, demand prediction, and recipient matching."
)

app.include_router(waste_risk.router, prefix="/api/waste-risk", tags=["Waste Risk"])
app.include_router(demand.router, prefix="/api/demand", tags=["Demand"])
app.include_router(matching.router, prefix="/api/matching", tags=["Recipient Matching"])

@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-service"}
