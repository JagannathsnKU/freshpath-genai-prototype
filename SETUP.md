# FreshPath GenAI Prototype — Setup & Integration

This repo contains:

1. **Streamlit app** (`app_prototype.py`) — Python dashboard that reads CSVs and shows AI-style recommendations.
2. **React dashboard** (`frontend/`) — TypeScript + Tailwind + Framer Motion UI that mirrors the dashboard on a single page with a typewriter AI suggestion and a FreshPath hero image.

---

## Running the React dashboard (new UI)

The React app uses **shadcn-style** structure, **Tailwind CSS**, and **TypeScript**.

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. You’ll see:

- One hero image (FreshPath / fresh produce from Unsplash)
- “AI analyzed” badge and store context
- **Typewriter effect** for the main AI suggestion
- Store snapshot metrics (SKUs, high-risk count, margin at risk, perishables)
- Tabs: **Priorities** (do first / then monitor), **Transfers**, **How AI decides**

Data is **mocked** in `frontend/src/data/mockDashboard.ts`. To use live data, add an API (e.g. from the Streamlit backend or a separate service) and replace the mock in `App.tsx`.

---

## Running the Streamlit app (original)

```bash
# From repo root; use existing venv or create one
python -m venv .venv_local
source .venv_local/bin/activate   # Windows: .venv_local\Scripts\activate
pip install streamlit pandas numpy duckdb
streamlit run app_prototype.py
```

Open **http://localhost:8501**.

---

## Frontend structure (shadcn / Tailwind / TypeScript)

| Item | Location |
|------|----------|
| **Components** | `frontend/src/components/ui/` (default for shadcn-style UI) |
| **Main dashboard** | `frontend/src/components/ui/spatial-product-showcase.tsx` (FreshPath single-page dashboard) |
| **Styles** | Tailwind in `frontend/src/index.css`; config in `frontend/tailwind.config.js` |
| **Utils** | `frontend/src/lib/utils.ts` — `cn()` for class names |
| **Path alias** | `@/*` → `frontend/src/*` (see `vite.config.ts` and `tsconfig.json`) |

**Why `components/ui`?**  
shadcn expects UI building blocks in `components/ui`. This project uses `src/components/ui`; `components.json` is set so the shadcn CLI uses the same paths. Keeping UI components in one place keeps the design system consistent and makes it easy to add more shadcn components later.

---

## Adding shadcn components via CLI

From the `frontend` directory:

```bash
npx shadcn@latest init
```

Use the defaults (or confirm `components.json` and `src/components/ui`). Then add components, e.g.:

```bash
npx shadcn@latest add button
npx shadcn@latest add card
```

---

## Dependencies (already in `frontend/package.json`)

- **react**, **react-dom** — UI
- **framer-motion** — animations (hero, tabs, typewriter container)
- **lucide-react** — icons (Package, AlertTriangle, DollarSign, Leaf, etc.)
- **tailwindcss** — styling
- **clsx**, **tailwind-merge** — `cn()` for conditional classes (shadcn-style)
- **TypeScript** — types; path alias `@/*` for imports

---

## Image asset

The hero uses an Unsplash image (fresh produce):

`https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80`

Defined in `frontend/src/components/ui/spatial-product-showcase.tsx` as `FRESHPATH_IMAGE`. Replace this constant to point to your own asset if needed.
