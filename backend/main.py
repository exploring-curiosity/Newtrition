import os
from typing import Optional

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from models import AnalyzeRequest, AnalyzeResponse
from analyzer import analyze_post
from feed import get_feed, CATEGORIES

app = FastAPI(title="Newtrition API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest):
    result = await analyze_post(request.post_text)
    return AnalyzeResponse(**result)


@app.get("/feed")
async def feed(
    category: str = Query(..., description="Category ID (metabolic, gut, sleep, training, recovery, cognition, habits)"),
    q: Optional[str] = Query(None, description="Optional search query to narrow results"),
    limit: int = Query(5, ge=1, le=10, description="Number of papers to return"),
):
    """Return narrative feed cards for a wellness category.
    Used by the webapp. Does NOT affect the /analyze endpoint used by the extension."""
    insights = await get_feed(category, search_query=q, limit=limit)
    return {"insights": insights}


@app.get("/categories")
async def categories():
    """Return available feed categories."""
    return {
        "categories": [
            {"id": k, "label": v["label"]}
            for k, v in CATEGORIES.items()
        ]
    }
