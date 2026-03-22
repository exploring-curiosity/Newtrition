"""Feed module — fetches latest PubMed papers for a wellness category and
transforms them into short, narrative feed cards via Claude.

This powers the webapp. The extension's /analyze endpoint is untouched.
"""

import asyncio
import json
import logging
import os
from typing import Optional

import anthropic

from pubmed import search_pubmed, fetch_abstracts

logger = logging.getLogger("newtrition")

MODEL = "claude-haiku-4-5-20251001"

client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

# ── Categories with PubMed query seeds ─────────────────────────────────────

CATEGORIES = {
    "metabolic": {
        "label": "Metabolic Nutrition",
        "query": "(diet quality OR glycemic control OR micronutrient) AND (clinical trial OR randomized OR metabolic)",
    },
    "gut": {
        "label": "Gut & Microbiome",
        "query": "(gut microbiome OR prebiotic OR probiotic OR gut-brain axis) AND (clinical trial OR intervention OR microbiota)",
    },
    "sleep": {
        "label": "Sleep & Circadian",
        "query": "(sleep hygiene OR chronotherapy OR circadian rhythm OR REM sleep OR NREM) AND (intervention OR trial)",
    },
    "training": {
        "label": "Training",
        "query": "(resistance training OR endurance OR HIIT OR periodization) AND (performance OR hypertrophy OR VO2max)",
    },
    "recovery": {
        "label": "Recovery",
        "query": "(exercise recovery OR inflammation OR heart rate variability OR cold water immersion OR sauna) AND (biomarker OR performance)",
    },
    "cognition": {
        "label": "Cognition",
        "query": "(neuroplasticity OR executive function OR cognitive enhancement OR BDNF) AND (intervention OR trial OR nutrition OR exercise)",
    },
    "habits": {
        "label": "Habit Design",
        "query": "(behavior change OR habit formation OR dietary adherence OR self-regulation) AND (intervention OR nudge OR randomized)",
    },
}

# ── Claude prompt for narrative transformation ──────────────────────────────

FEED_SYSTEM = """You transform academic research papers into short, punchy social-media-style feed cards for regular people.

Rules:
- Write like a sharp friend texting you something cool they just read.
- NEVER use em dashes. Use commas, periods, or "and" instead.
- Keep everything extremely concise. Every word must earn its place.
- The "hook" is ONE short catchy sentence (max 15 words) that makes someone stop scrolling. Think notification energy.
- The "headline" is ONE sentence that tells what the study actually found. Include a specific number if the abstract has one.
- "whyItMatters" is 2 sentences max. What did the researchers do, and why should a normal person care? No jargon.
- "bottomLine" is ONE practical sentence: what can someone do with this info today?
- Never say "studies show" or "research suggests." Just tell the story.
- Never start with "This study" or "Researchers found."
- Use active voice. Be direct. Sound human.

Return ONLY valid JSON, no markdown fences:
{
  "hook": "short catchy sentence",
  "headline": "one sentence with the key finding",
  "whyItMatters": "1-2 plain sentences",
  "bottomLine": "one actionable sentence"
}"""


def _parse_json(text: str):
    """Try to extract JSON from Claude's response."""
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        text = "\n".join(lines).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    match = None
    start = text.find("{")
    if start != -1:
        depth = 0
        for i in range(start, len(text)):
            if text[i] == "{":
                depth += 1
            elif text[i] == "}":
                depth -= 1
                if depth == 0:
                    try:
                        return json.loads(text[start : i + 1])
                    except json.JSONDecodeError:
                        break
    return None


async def _call_claude(system: str, user_message: str) -> str:
    response = await client.messages.create(
        model=MODEL,
        max_tokens=512,
        temperature=0.7,
        system=system,
        messages=[{"role": "user", "content": user_message}],
    )
    return response.content[0].text


async def _analyze_paper(paper: dict, category_label: str) -> Optional[dict]:
    """Transform one PubMed paper into a narrative feed card."""
    abstract_snippet = (paper.get("abstract") or "")[:600]
    if len(abstract_snippet) < 30:
        return None

    user_msg = (
        f"Category: {category_label}\n"
        f"Title: {paper['title']}\n"
        f"Journal: {paper['journal']}, {paper['year']}\n"
        f"Abstract: {abstract_snippet}"
    )

    try:
        raw = await _call_claude(FEED_SYSTEM, user_msg)
        parsed = _parse_json(raw)
        if not parsed or "hook" not in parsed:
            return None
        return {
            "id": f"pubmed-{paper['pmid']}",
            "themeId": None,  # caller sets this
            "title": paper["title"],
            "hook": parsed["hook"],
            "headline": parsed["headline"],
            "whyItMatters": parsed["whyItMatters"],
            "bottomLine": parsed["bottomLine"],
            "signalScore": 0.7,
            "journal": paper["journal"],
            "publishedDate": paper["year"],
            "tags": [],
            "citation": {
                "authors": paper["authors"],
                "year": paper["year"],
                "doi": "",
                "url": paper["url"],
            },
        }
    except Exception as e:
        logger.error("Feed analysis failed for PMID %s: %s", paper.get("pmid"), e)
        return None


async def get_feed(category_id: str, search_query: Optional[str] = None, limit: int = 5) -> list[dict]:
    """Fetch latest PubMed papers for a category, analyze each via Claude,
    and return narrative feed cards."""

    cat = CATEGORIES.get(category_id)
    if not cat:
        return []

    query = cat["query"]
    if search_query:
        query = f"({query}) AND ({search_query})"

    # Search PubMed
    try:
        pmids = await search_pubmed(query, max_results=limit)
        logger.debug("Feed search for '%s' returned %d PMIDs", category_id, len(pmids))
    except Exception as e:
        logger.error("Feed PubMed search failed: %s", e)
        return []

    if not pmids:
        return []

    # Fetch abstracts
    await asyncio.sleep(0.35)
    try:
        papers = await fetch_abstracts(pmids)
    except Exception as e:
        logger.error("Feed fetch_abstracts failed: %s", e)
        return []

    # Analyze in parallel (batches of 3)
    results: list[dict] = []
    for i in range(0, len(papers), 3):
        batch = papers[i : i + 3]
        analyzed = await asyncio.gather(
            *[_analyze_paper(p, cat["label"]) for p in batch]
        )
        for card in analyzed:
            if card:
                card["themeId"] = category_id
                results.append(card)
        if i + 3 < len(papers):
            await asyncio.sleep(0.3)

    return results
