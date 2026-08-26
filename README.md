# IndMeth

Marketing website for **IndMeth** — an industrial engineering consultancy focused on process
engineering, quality management, standardization, continuous improvement, industrial
automation/IoT, and custom machine development.

> Engineering better methods. Delivering real results.

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com)
- Fonts: Poppins (headings) and Montserrat (body) via `next/font/google`
- Deployed on [Vercel](https://vercel.com)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

- `src/app` — routes (Home, Services, About, Approach, Insights, Contact) and metadata
  (sitemap, robots, OG image, favicons)
- `src/components/brand` — the IndMeth logo mark and lockup (light/dark/teal variants)
- `src/components/layout` — Navbar, Footer, page hero, floating WhatsApp button
- `src/components/ui` — shared UI primitives (buttons, container, decorative blueprint graphics)
- `src/lib/site.ts` — site-wide config (contact details, nav, metadata)
- `src/lib/content.ts` — services, process, industries, and insights content
- `public/brand` — exported logo/icon assets (SVG + PNG) for reuse outside the app

## Brand

Colors, typography, and the logo were designed to match the IndMeth brand guide (Navy
`#0D1B2A`, Teal `#08969C`, Light Gray `#F2F4F7`, Charcoal `#2B2E34`; Poppins/Montserrat).
The logo mark is implemented as an inline SVG component (`src/components/brand/Mark.tsx`) with
light, dark, and teal variants for use on any background.

## Deployment

The project is deployed on Vercel. Pushing to `main` triggers a production deployment.
