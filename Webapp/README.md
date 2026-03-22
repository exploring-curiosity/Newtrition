# Newtrition Web App

Evidence-first wellness feed that translates peer-reviewed research into an addictive-yet-ethical UI.

## Stack
- Next.js 15 (App Router, TypeScript)
- Tailwind CSS for expressive theming
- PubMed E-utilities (esearch + esummary) for live ingestion
- Search asks PubMed with your theme query + freeform term for instant recall

## Getting Started
1. Install dependencies
   ```bash
   npm install
   ```
2. Create `.env.local`
   ```bash
   NCBI_API_KEY=your_key_optional
   ```
   > Optional but recommended to unlock higher PubMed rate limits.
3. Run the dev server
   ```bash
   npm run dev
   ```
4. Build for production
   ```bash
   npm run build
   npm start
   ```

## Deploy
- **Vercel**: push this folder to Git (e.g., `codex/newtrition-ui`), connect on Vercel, provide env vars, deploy.
- **Self-hosted**: `npm run build` then serve `.next` with any Node process manager.

## Theme Taxonomy
See `src/data/themes.ts` for the curated ingestion queries per theme (metabolic, gut, sleep, cognition, stress, hormonal, longevity, immune, energy, habit, etc.).

## Notes
- `src/lib/pubmed.ts` handles graceful fallback to curated citations if the API quota is hit.
- All UI components live under `src/components` and are intentionally lightweight to keep hackathon velocity high.
