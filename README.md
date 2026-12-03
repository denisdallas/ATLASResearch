# Greenstone — ATLAS Research Environment

ATLAS (Autonomous Terrain & Location Analysis System) is an experimental browser application in the Greenstone repository. It combines a simulated drone flight environment, a 3D terrain explorer, and optional server-side aerial-image analysis through Google Gemini.

## What is implemented

- A React and TypeScript interface for mission controls, a browser-based drone physics simulation, and a 3D spatial view.
- Simulated telemetry and flight-session events. The app does not connect to a physical aircraft, live telemetry, or authoritative mapping data.
- Spatial markers and session snapshots that can be saved to the research library.
- A Gemini-backed image analysis endpoint that returns structured observations and explicit uncertainty notes when a server API key is configured.
- A research library that starts empty and stores records in this browser's local storage. It does not synchronize records between users or devices.

## Current limits and safe use

This is an experimental, single-user application. It has no account system or authentication for `POST /api/ai/analyze`. Keep it on a trusted local network. Before exposing it publicly, add an authentication layer and request limits or place it behind a verified access gateway.

The Gemini API key is used by the Express server and must not be exposed in browser code. An image is sent to Google Gemini only when analysis is requested. The app does not store the uploaded image on its server; saved research records contain analysis details in browser local storage.

Flight telemetry is simulated. Do not use this app for real aircraft control, navigation, surveying, or operational decisions. Only upload images you are authorized to process.

## Run locally

Requirements: Bun 1.x and Node.js 22.12 or later.

```sh
bun install --frozen-lockfile
Copy-Item .env.example .env  # PowerShell
bun run dev
```

On macOS or Linux, copy the example with `cp .env.example .env`. Set `GEMINI_API_KEY` in `.env` to enable image analysis. Without a key, the simulation and 3D explorer remain available and the AI endpoint reports that it is not configured.

The app runs at [http://localhost:3000](http://localhost:3000). The backend health endpoint is `GET /api/health`; `GET /api/ai/status` reports whether the server has a Gemini key configured.

## Checks

```sh
bun run lint
bun run build
bun run test
```

The API smoke check starts the production server without a Gemini key and verifies the health, status, and unconfigured-analysis responses. It makes no external model request. GitHub Actions runs these checks for pushes and pull requests targeting `main`.

## License

Original application code and project documentation are licensed under MIT; see [LICENSE](LICENSE). The repository contains no bundled research reports or sample datasets. MIT does not grant rights to Google or Gemini marks, user-provided imagery, or provider-generated responses.
