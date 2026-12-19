import asyncio
import os
from contextlib import asynccontextmanager, suppress
from uuid import uuid4

from backend.app.services.reconcile import reconcile
from backend.app.api.routes.site import serve_client

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.routes import auth, courses, health, materials, quizzes, study_tasks
from backend.app.core.config import settings
from backend.app.db.session import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    job = asyncio.create_task(reconcile()) if settings.task_queue_mode == "cloud" else None
    try:
        yield
    finally:
        if job:
            job.cancel()
            with suppress(asyncio.CancelledError):
                await job


app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=([settings.frontend_url] if settings.app_env == "production" else
                   [settings.frontend_url, "http://localhost:5173", "http://127.0.0.1:5173"]),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(courses.router, prefix="/api")
app.include_router(study_tasks.router, prefix="/api")

app.include_router(materials.router, prefix="/api")
app.include_router(quizzes.router, prefix="/api")
app.include_router(auth.router, prefix="/api")


@app.middleware("http")
async def request_metadata(request, call_next):
    request.state.request_id = str(uuid4())
    response = await call_next(request)
    response.headers["X-Request-ID"] = request.state.request_id
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "private, no-store"
    return response


if directory := os.getenv("STATIC_DIR"):
    serve_client(app, directory)
