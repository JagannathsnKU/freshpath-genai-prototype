# FreshPath AI Dashboard (React)

React + TypeScript + Tailwind frontend for the FreshPath AI Profit Copilot. Uses a single-page dashboard with:

- **shadcn-style** layout: `src/components/ui` for UI components
- **Tailwind CSS** for styling
- **Framer Motion** for animations; **lucide-react** for icons
- **Typewriter** AI suggestion effect

## Setup

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Project structure

- `src/components/ui` — UI components (e.g. `spatial-product-showcase.tsx` = FreshPath dashboard)
- `src/lib/utils.ts` — `cn()` for class names (shadcn-style)
- `src/hooks` — e.g. `useTypewriter`
- `src/types` — TypeScript types
- `src/data` — Mock data (replace with API later)

## Adding shadcn components via CLI

If you want to add more shadcn/ui components later:

1. Install the shadcn CLI:  
   `npx shadcn@latest init`  
   (Use defaults; it will use `components.json` and create `src/components/ui` if missing.)

2. Add components:  
   `npx shadcn@latest add button`  
   etc.

**Why `components/ui`?**  
shadcn expects components in `components/ui` so it can generate and overwrite files in one place. This project already uses `src/components/ui`; the alias in `components.json` points `@/components` to `src/components`, so `ui` is `src/components/ui`.

## Tailwind

Configured in `tailwind.config.js` with content from `index.html` and `src/**/*.{js,ts,jsx,tsx}`. No extra setup.

## TypeScript

Configured in `tsconfig.json` with path alias `@/*` → `./src/*`. Use `@/components/ui/...` for imports.

## Data

Dashboard data is mocked in `src/data/mockDashboard.ts`. To connect the real Streamlit backend later, add an API (e.g. FastAPI) that returns the same shape as `DashboardData` and replace the mock in `App.tsx` with a `useEffect`/fetch or React Query.
