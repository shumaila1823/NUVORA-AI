# NUVORA AI — A New Life for Everything

An intelligent circular economy platform built with React, TypeScript, Tailwind CSS, Express, Three.js, Recharts, Framer Motion, Firebase (Auth + Firestore), and the Google Gemini Interactions API.

## Included Modules
1. **Home** — Interactive 3D hero scene, circular process overview, featured transformations, clearly labelled demo impact stats, marketplace preview, and sustainability stories.
2. **Object Intelligence Studio** — Upload, drag & drop, or camera-capture images for server-side Gemini multimodal inspection (materials, visible wear, reuse potential, repairability, and honest safety notes).
3. **Second-Life Generator** — Generates 6 practical transformation ideas with tools, materials, costs, steps, safety precautions, before/after concept illustrations, saving, and XP logging.
4. **Repair Intelligence** — Multimodal visible-damage assessment, multiple repair approaches, repair-vs-replace estimates, and explicit electrical/chemical/battery/structural hazard warnings.
5. **Reuse Marketplace** — Searchable second-life listings with filters, favorites, listing creation, Firestore persistence, and safe inquiry messaging.
6. **Donation & Recycling Finder** — Manual city search and optional geolocation links to OpenStreetMap alongside clearly labelled demo directory templates.
7. **Circular Universe (3D)** — Interactive Three.js orbital ecosystem with 7 clickable stages, glowing energy journey token, OrbitControls, and a collapsible bottom control dock.
8. **Environmental Impact** — Recharts line, bar, and donut visualizations driven by real recorded user activities (plus a clearly labelled Sample Preview toggle) and transparent calculation factors.
9. **Nuvora Rewards** — XP points, levels, achievement badges, daily missions with duplicate-claim prevention, and sample leaderboard preview.
10. **AI Assistant** — Context-aware Gemini assistant connected to the currently active analyzed object.
11. **My Dashboard** — Saved objects, saved transformations, estimated waste diverted, money saved, and activity log.
12. **Profile & Settings** — Google sign-in/out, guest mode local storage controls, profile preferences, and reduced-motion accessibility toggle.

## Local Setup

```bash
npm install
cp .env.example .env
# Set GEMINI_API_KEY in .env (server-side only)
npm run dev
```

Open `http://localhost:3000`.

## Scripts
- `npm run dev` — Starts the full-stack Express + Vite middleware dev server on port 3000.
- `npm run build` — Builds the client production bundle into `dist/`.
- `npm run start` — Starts the production server.
- `npm run lint` — Runs TypeScript type-checking (`tsc --noEmit`).

## Firebase & Security Rules
- Client configuration is loaded from `firebase-applet-config.json` (with explicit `firestoreDatabaseId`).
- Hardened Firestore rules live in `firestore.rules`, aligned with `firebase-blueprint.json` and `security_spec.md`.
- Always review and test security rules before sharing an app broadly.

## Deployment Notes
- Set `GEMINI_API_KEY` as a server-side environment secret (never expose it in frontend `VITE_*` variables).
- Environmental metrics and demo marketplace/finder entries are explicitly labelled as estimates or demonstration examples.
