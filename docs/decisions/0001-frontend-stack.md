# 0001: Frontend stack

**Status:** accepted · **Date:** November 2026

## Context

The documents disagree on the frontend stack:

- The Frontend PRD and the Engineering Design propose Next.js with TypeScript and CSS Modules.
- The Development Roadmap lists, under "decisions already made", React with JSX, Vite and Tailwind CSS, with no TypeScript.

The team chose the Roadmap.

## Decision

- React 19 with JSX on Vite.
- Tailwind CSS v4. All colours, radii and shadows are CSS variables (design tokens), so themes and store skins are token swaps.
- React Router v7 data router with lazy route chunks and route guards (logged out, not onboarded, onboarded).
- TanStack Query for server state, React Hook Form with Zod for forms.
- Monaco, lazy-loaded on solve pages only.
- An in-browser mock API (`VITE_USE_MOCKS`) so screens can be built before `calibr8-api` exists.

## Consequences

- Public pages (landing, public profiles, algorithm pages) are client-rendered. Social preview tags for profiles must come from the API's server-rendered Open Graph pages (Roadmap P13).
- Without TypeScript, data shapes are documented in `docs/api-contract.md` and checked with Zod at the edges where it matters (forms now, API responses later).
- Monaco loads from a CDN by default. To use a strict Content Security Policy, self-host it with `loader.config({ monaco })`.
