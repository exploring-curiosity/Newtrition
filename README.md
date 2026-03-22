# Newtrition

Research you can actually use. Newtrition fetches the latest health and wellness studies from PubMed, translates them through Claude into short, readable insights, and delivers them in two ways:

1. **Webapp** — A daily research feed across 7 wellness categories
2. **Chrome Extension** — Inline fact-checks on Reddit health claims

---

## Architecture

```
Extension (Chrome)  ──POST /analyze──▶  Backend (FastAPI :8000)  ◀──GET /feed──  Webapp (Next.js :3000)
                                              │
                                        PubMed + Claude
```

Both the extension and the webapp talk to the same Python backend. The webapp is pure UI — all analysis happens server-side.

## Categories

| ID | Label | What it covers |
|----|-------|----------------|
| `metabolic` | Metabolic Nutrition | Diet quality, glycemic control, micronutrients |
| `gut` | Gut & Microbiome | Prebiotics, probiotics, gut-brain axis |
| `sleep` | Sleep & Circadian | Sleep hygiene, chronotherapy, REM/NREM |
| `training` | Training | Resistance, endurance, HIIT, periodization |
| `recovery` | Recovery | Inflammation, HRV, thermal exposure |
| `cognition` | Cognition | Neuroplasticity, executive function, BDNF |
| `habits` | Habit Design | Behavior change, adherence, self-regulation |

## Setup

### Prerequisites

- Python 3.11+
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)

### 1. Environment

Create a `.env` file in the project root:

```
ANTHROPIC_API_KEY=sk-ant-...
```

### 2. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Endpoints:**

| Method | Path | Used by | Description |
|--------|------|---------|-------------|
| `GET` | `/health` | — | Health check |
| `GET` | `/feed?category=gut&q=&limit=5` | Webapp | Narrative feed cards |
| `GET` | `/categories` | Webapp | Available categories |
| `POST` | `/analyze` | Extension | Reddit claim analysis |

### 3. Webapp

```bash
cd webapp
npm install
npm run dev
```

Opens at [http://localhost:3000](http://localhost:3000). Proxies to the backend at `http://localhost:8000` by default (configurable via `BACKEND_URL` env var).

### 4. Extension

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `extension/` folder
4. Browse Reddit — health claims get auto-analyzed

## Tech Stack

- **Backend:** Python, FastAPI, Anthropic SDK, httpx
- **Webapp:** Next.js 15, React 18, Tailwind CSS, Lucide icons
- **Extension:** Vanilla JS, Chrome Manifest V3
- **APIs:** PubMed E-utilities, Claude (`claude-haiku-4-5-20251001`)

## Project Structure

```
├── backend/
│   ├── main.py            # FastAPI app, routes
│   ├── analyzer.py        # Extension: claim extraction + evidence synthesis
│   ├── feed.py            # Webapp: PubMed fetch + narrative transformation
│   ├── pubmed.py          # PubMed search + abstract fetching
│   ├── models.py          # Pydantic schemas
│   └── requirements.txt
├── webapp/
│   └── src/
│       ├── app/           # Next.js pages + API route (proxy)
│       ├── components/    # UI: header, cards, feed, search, skeleton
│       ├── data/          # Theme definitions, sample data
│       └── lib/           # Utilities
├── extension/
│   ├── manifest.json
│   ├── background/        # Service worker
│   ├── content/           # Detector, card injector, styles
│   └── popup/             # Extension popup UI
└── .env                   # API keys (gitignored)
```
