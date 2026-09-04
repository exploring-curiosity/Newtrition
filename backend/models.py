from __future__ import annotations

from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class VerdictType(str, Enum):
    supported = "supported"
    not_supported = "not_supported"
    outdated = "outdated"
    mixed = "mixed"
    insufficient = "insufficient"


class EvidenceQuality(str, Enum):
    meta_analysis = "meta-analysis"
    rct = "rct"
    observational = "observational"
    animal = "animal"
    none = "none"


class ConfidenceLevel(str, Enum):
    high = "high"
    moderate = "moderate"
    low = "low"


class AnalyzeRequest(BaseModel):
    post_text: str = Field(..., max_length=5000)
    post_id: str
    subreddit: str


class Paper(BaseModel):
    title: str
    authors: str
    journal: str
    year: str
    pmid: str
    url: str


class SignalVsNoise(BaseModel):
    internet_confidence: ConfidenceLevel
    scientific_evidence: ConfidenceLevel


class ConflictingEvidence(BaseModel):
    supports: Optional[str] = None
    contradicts: Optional[str] = None


class AnalyzeResponse(BaseModel):
    has_claim: bool
    claim: Optional[str] = None
    verdict: Optional[VerdictType] = None
    verdict_label: Optional[str] = None
    summary: Optional[str] = None
    evidence_quality: Optional[EvidenceQuality] = None
    evidence_label: Optional[str] = None
    signal_vs_noise: Optional[SignalVsNoise] = None
    conflicting_evidence: Optional[ConflictingEvidence] = None
    papers: Optional[list[Paper]] = None
    actionable_takeaway: Optional[str] = None
