import asyncio
import json
import logging
import os

import anthropic

logger = logging.getLogger("newtrition")
logging.basicConfig(level=logging.DEBUG, format="%(asctime)s %(name)s %(levelname)s: %(message)s")

from pubmed import search_pubmed, fetch_abstracts

MODEL = "claude-haiku-4-5-20251001"

client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

# ---------------------------------------------------------------------------
# Prompt 1 — Claim Extraction
# ---------------------------------------------------------------------------
CLAIM_EXTRACTION_SYSTEM = """You are a health claim detector. Given a Reddit post, determine if it contains a specific nutrition or health claim.

Rules:
- A claim is a specific assertion about health, nutrition, or the body (e.g., "Eating eggs daily raises cholesterol").
- Questions are NOT claims. "Is coffee bad for you?" is NOT a claim.
- Personal anecdotes without generalizing are NOT claims. "I feel better since I stopped eating gluten" is NOT a claim. "I started taking creatine and I feel stronger" is NOT a claim — it's a personal experience report.
- Even if a post mentions a supplement or health product, if the person is only describing their own experience without making a general assertion, it is NOT a claim.
- Vague statements like "eating healthy is good" are NOT specific enough to be claims.
- If the post contains multiple claims, extract the single most prominent/controversial one.

Return ONLY valid JSON with no markdown backticks or preamble:
{"has_claim": true/false, "claim": "the exact assertion" or null}"""

# ---------------------------------------------------------------------------
# Prompt 2 — PubMed Query Generation
# ---------------------------------------------------------------------------
QUERY_GENERATION_SYSTEM = """You generate optimized PubMed search queries for a given health claim.

Rules:
- Generate exactly 2-3 search queries.
- Use medical/scientific terminology (e.g., "intermittent fasting" → "time-restricted feeding").
- Include MeSH terms where obvious (e.g., "heart disease" → "cardiovascular diseases").
- Keep each query to 3-6 words.
- Prioritize queries that would find meta-analyses or systematic reviews.

Return ONLY a valid JSON array of query strings with no markdown backticks or preamble.
Example: ["query one terms", "query two terms"]"""

# ---------------------------------------------------------------------------
# Prompt 3 — Evidence Synthesis
# ---------------------------------------------------------------------------
EVIDENCE_SYNTHESIS_SYSTEM = """You are an evidence-based health research synthesizer. Given a health claim and PubMed abstracts, produce a structured verdict.

Verdict scale (choose carefully):
- "supported": Multiple papers directly back this claim with consistent findings
- "not_supported": Research specifically and actively contradicts this claim with direct counter-evidence
- "outdated": Was once believed true, but newer research (post-2010) disagrees
- "mixed": Studies conflict or point in different directions
- "insufficient": The papers found do not directly address this specific claim, OR there is not enough evidence to judge. IMPORTANT: If a paper simply does not mention the claim, that is NOT contradiction. Absence of evidence is not evidence against. Use "insufficient" in that case, NEVER "not_supported".

Verdict labels: "Supported", "Not Supported", "Outdated", "Mixed Evidence", "Insufficient Data"

Evidence quality (pick the highest level present):
- "meta-analysis" / "rct" / "observational" / "animal" / "none"

Writing rules:
- Write like a sharp, knowledgeable friend, not like an AI assistant.
- Keep the summary to 1-2 punchy sentences. Be direct and concise.
- NEVER use em dashes. Use commas or periods instead.
- The actionable_takeaway must be one short practical sentence.
- conflicting_evidence "supports" and "contradicts" must each be one short sentence.
- Only cite papers actually provided in the abstracts.
- NEVER advise people to stop medication or ignore their doctor.

Return ONLY valid JSON with no markdown backticks or preamble:
{
  "verdict": "supported|not_supported|outdated|mixed|insufficient",
  "verdict_label": "Human readable label",
  "summary": "1-2 concise sentences",
  "evidence_quality": "meta-analysis|rct|observational|animal|none",
  "evidence_label": "Strong|Good|Moderate|Weak|None",
  "signal_vs_noise": {
    "internet_confidence": "high|moderate|low",
    "scientific_evidence": "high|moderate|low"
  },
  "conflicting_evidence": {
    "supports": "short sentence",
    "contradicts": "short sentence"
  },
  "papers": [
    {
      "title": "Paper title",
      "authors": "Author list",
      "journal": "Journal name",
      "year": "2023",
      "pmid": "12345678",
      "url": "https://pubmed.ncbi.nlm.nih.gov/12345678"
    }
  ],
  "actionable_takeaway": "One practical sentence"
}"""


def _parse_json(text: str) -> dict | list | None:
    """Try to parse JSON from Claude's response, handling preamble text and markdown fences."""
    text = text.strip()
    # Strip markdown fences
    if text.startswith("```"):
        lines = text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        text = "\n".join(lines).strip()

    # Try direct parse first
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Try to find JSON object or array in the text
    for start_char, end_char in [('{', '}'), ('[', ']')]:
        start = text.find(start_char)
        if start == -1:
            continue
        # Find matching closing bracket by counting nesting
        depth = 0
        for i in range(start, len(text)):
            if text[i] == start_char:
                depth += 1
            elif text[i] == end_char:
                depth -= 1
                if depth == 0:
                    try:
                        return json.loads(text[start:i + 1])
                    except json.JSONDecodeError:
                        break
    return None


async def _call_claude(system: str, user_message: str, max_tokens: int = 1024) -> str:
    """Make a single Claude API call and return the text response."""
    response = await client.messages.create(
        model=MODEL,
        max_tokens=max_tokens,
        temperature=0,
        system=system,
        messages=[{"role": "user", "content": user_message}],
    )
    return response.content[0].text


async def analyze_post(post_text: str) -> dict:
    """Run the full 3-step analysis pipeline on a Reddit post.

    Returns a dict matching the AnalyzeResponse schema.
    """
    # -----------------------------------------------------------------------
    # Call 1: Claim Extraction
    # -----------------------------------------------------------------------
    try:
        raw = await _call_claude(CLAIM_EXTRACTION_SYSTEM, post_text)
        logger.debug("Claim extraction raw: %s", raw[:500])
        extraction = _parse_json(raw)
    except Exception as e:
        logger.error("Claim extraction failed: %s", e)
        extraction = None

    if not extraction or not extraction.get("has_claim"):
        return {"has_claim": False}

    claim = extraction.get("claim", post_text)

    # -----------------------------------------------------------------------
    # Call 2: PubMed Query Generation
    # -----------------------------------------------------------------------
    try:
        raw = await _call_claude(QUERY_GENERATION_SYSTEM, claim)
        logger.debug("Query generation raw: %s", raw[:500])
        queries = _parse_json(raw)
    except Exception as e:
        logger.error("Query generation failed: %s", e)
        queries = None

    if not queries or not isinstance(queries, list):
        queries = [claim]

    # -----------------------------------------------------------------------
    # PubMed Search + Fetch
    # -----------------------------------------------------------------------
    all_pmids: list[str] = []
    seen: set[str] = set()
    for i, query in enumerate(queries):
        if i > 0:
            await asyncio.sleep(0.4)
        try:
            pmids = await search_pubmed(query, max_results=5)
            logger.debug("PubMed search '%s' returned %d PMIDs: %s", query, len(pmids), pmids)
            for pmid in pmids:
                if pmid not in seen:
                    seen.add(pmid)
                    all_pmids.append(pmid)
        except Exception as e:
            logger.error("PubMed search failed for '%s': %s", query, e)
            continue

    # Fallback: if no results from generated queries, try the raw claim
    if not all_pmids:
        logger.warning("No PMIDs from generated queries, trying raw claim as fallback")
        try:
            pmids = await search_pubmed(claim, max_results=5)
            logger.debug("Fallback search returned %d PMIDs: %s", len(pmids), pmids)
            for pmid in pmids:
                if pmid not in seen:
                    seen.add(pmid)
                    all_pmids.append(pmid)
        except Exception as e:
            logger.error("Fallback PubMed search failed: %s", e)


    papers_data: list[dict] = []
    if all_pmids:
        await asyncio.sleep(0.4)
        try:
            papers_data = await fetch_abstracts(all_pmids[:10])
            logger.debug("Fetched %d papers with abstracts", len(papers_data))
        except Exception as e:
            logger.error("Fetch abstracts failed: %s", e)
            papers_data = []
    else:
        logger.warning("No PMIDs found for any query")

    # -----------------------------------------------------------------------
    # Call 3: Evidence Synthesis
    # -----------------------------------------------------------------------
    abstracts_text = ""
    for i, p in enumerate(papers_data, 1):
        abstracts_text += (
            f"\n--- Paper {i} ---\n"
            f"PMID: {p['pmid']}\n"
            f"Title: {p['title']}\n"
            f"Authors: {p['authors']}\n"
            f"Journal: {p['journal']}, {p['year']}\n"
            f"Abstract: {p['abstract']}\n"
        )

    synthesis_input = (
        f"Health claim to evaluate: \"{claim}\"\n\n"
        f"Number of papers found: {len(papers_data)}\n"
        f"{abstracts_text if abstracts_text else 'No papers found.'}"
    )

    try:
        raw = await _call_claude(EVIDENCE_SYNTHESIS_SYSTEM, synthesis_input, max_tokens=4096)
        logger.debug("Synthesis raw (first 800 chars): %s", raw[:800])
        synthesis = _parse_json(raw)
        if synthesis is None:
            logger.error("Synthesis JSON parse failed. Full raw: %s", raw)
    except Exception as e:
        logger.error("Synthesis call failed: %s", e)
        synthesis = None

    if not synthesis:
        return {
            "has_claim": True,
            "claim": claim,
            "verdict": "insufficient",
            "verdict_label": "Insufficient Data",
            "summary": "We were unable to fully analyze this claim at this time. Please consult peer-reviewed sources directly.",
            "evidence_quality": "none",
            "evidence_label": "None (No direct research found)",
            "signal_vs_noise": {
                "internet_confidence": "moderate",
                "scientific_evidence": "low",
            },
            "conflicting_evidence": {"supports": None, "contradicts": None},
            "papers": [],
            "actionable_takeaway": "Consult a healthcare professional for personalized advice.",
        }

    # Build the papers list from synthesis (only papers Claude chose to cite)
    cited_papers = synthesis.get("papers", [])
    # If Claude returned papers, use those; otherwise fall back to fetched data
    if not cited_papers and papers_data:
        cited_papers = [
            {
                "title": p["title"],
                "authors": p["authors"],
                "journal": p["journal"],
                "year": p["year"],
                "pmid": p["pmid"],
                "url": p["url"],
            }
            for p in papers_data[:5]
        ]

    return {
        "has_claim": True,
        "claim": claim,
        "verdict": synthesis.get("verdict", "insufficient"),
        "verdict_label": synthesis.get("verdict_label", "Insufficient Data"),
        "summary": synthesis.get("summary", "Unable to generate summary."),
        "evidence_quality": synthesis.get("evidence_quality", "none"),
        "evidence_label": synthesis.get("evidence_label", "None"),
        "signal_vs_noise": synthesis.get("signal_vs_noise", {
            "internet_confidence": "moderate",
            "scientific_evidence": "low",
        }),
        "conflicting_evidence": synthesis.get("conflicting_evidence", {
            "supports": None,
            "contradicts": None,
        }),
        "papers": cited_papers,
        "actionable_takeaway": synthesis.get(
            "actionable_takeaway",
            "Consult a healthcare professional for personalized advice.",
        ),
    }
