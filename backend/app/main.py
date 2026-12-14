import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_dashboard import router as dashboard_router
from app.api.routes_ingestion import router as ingestion_router
from app.api.routes_items import router as items_router
from app.api.routes_reports import router as reports_router
from app.core.startup import initialize_database
from app.db.session import SessionLocal, engine
from app.services.ingestion_service import recover_interrupted
from app.workers.scheduler import create_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database(engine, SessionLocal)
    with SessionLocal() as session:
        recover_interrupted(session)
    scheduler = None
    if os.getenv("ENABLE_SCHEDULER", "false").lower() in {"1", "true", "yes", "on"}:
        scheduler = create_scheduler(start=True)
        app.state.scheduler = scheduler
    try:
        yield
    finally:
        if scheduler and hasattr(scheduler, "shutdown"):
            scheduler.shutdown()


app = FastAPI(title="AI Research Radar API", version="0.1.0", lifespan=lifespan)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(dashboard_router)
app.include_router(ingestion_router)
app.include_router(items_router)
app.include_router(reports_router)
