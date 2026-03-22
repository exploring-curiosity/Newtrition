import xml.etree.ElementTree as ET
from typing import Optional

import httpx

ESEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
EFETCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"


async def search_pubmed(query: str, max_results: int = 5) -> list[str]:
    """Search PubMed and return a list of PMIDs."""
    params = {
        "db": "pubmed",
        "term": query,
        "retmax": max_results,
        "retmode": "json",
        "sort": "relevance",
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(ESEARCH_URL, params=params)
        resp.raise_for_status()
        data = resp.json()
        return data.get("esearchresult", {}).get("idlist", [])


def _parse_authors(article: ET.Element) -> str:
    """Extract first 3 authors + et al. from an article element."""
    author_list = article.find(".//AuthorList")
    if author_list is None:
        return "Unknown"
    authors = []
    for author in author_list.findall("Author"):
        last = author.findtext("LastName", "")
        initials = author.findtext("Initials", "")
        if last:
            authors.append(f"{last} {initials}".strip())
    if not authors:
        return "Unknown"
    if len(authors) > 3:
        return ", ".join(authors[:3]) + " et al."
    return ", ".join(authors)


def _parse_abstract(article: ET.Element) -> str:
    """Extract abstract text, handling labeled sections."""
    abstract_el = article.find(".//Abstract")
    if abstract_el is None:
        return ""
    parts = []
    for text_el in abstract_el.findall("AbstractText"):
        label = text_el.get("Label", "")
        text = "".join(text_el.itertext()).strip()
        if label:
            parts.append(f"{label}: {text}")
        else:
            parts.append(text)
    return " ".join(parts)


def _parse_year(article: ET.Element) -> str:
    """Extract publication year."""
    year = article.findtext(".//PubDate/Year")
    if year:
        return year
    medline_date = article.findtext(".//PubDate/MedlineDate", "")
    if medline_date:
        return medline_date[:4]
    return "Unknown"


async def fetch_abstracts(pmids: list[str]) -> list[dict]:
    """Fetch paper details from PubMed for a list of PMIDs."""
    if not pmids:
        return []

    params = {
        "db": "pubmed",
        "id": ",".join(pmids),
        "rettype": "xml",
        "retmode": "xml",
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(EFETCH_URL, params=params)
        resp.raise_for_status()

    papers = []
    try:
        root = ET.fromstring(resp.text)
        for article_wrap in root.findall(".//PubmedArticle"):
            try:
                article = article_wrap.find(".//Article")
                if article is None:
                    continue

                medline = article_wrap.find(".//MedlineCitation")
                pmid = medline.findtext("PMID", "") if medline is not None else ""

                title = article.findtext(".//ArticleTitle", "No title")
                abstract = _parse_abstract(article)
                authors = _parse_authors(article)
                journal = article.findtext(".//Journal/Title", "Unknown Journal")
                year = _parse_year(article)

                papers.append({
                    "pmid": pmid,
                    "title": title,
                    "abstract": abstract,
                    "authors": authors,
                    "journal": journal,
                    "year": year,
                    "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}",
                })
            except Exception:
                continue
    except ET.ParseError:
        pass

    return papers
