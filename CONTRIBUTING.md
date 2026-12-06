# Contributing to ATLASResearch

Thanks for contributing. ATLASResearch is an experimental browser-based terrain explorer with simulated drone telemetry and optional aerial-image analysis. Contributions must preserve the distinction between simulation and real-world aircraft or mapping systems.

## Before starting
- Open an issue describing the problem or proposed improvement.
- State whether the change affects simulation, 3D visualization, image analysis, or persistence.
- Do not describe simulated telemetry as live aircraft telemetry.
- Do not submit sensitive imagery, location data or credentials.

## Development
- Use Bun 1.x and Node.js 22.12+.
- Install with `bun install --frozen-lockfile`.
- Run `bun run lint`, `bun run build` and `bun run test`.
- Keep Gemini credentials on the server.
- Validate upload size and MIME type, and document any new data sent to external providers.
- Any public AI endpoint must have an explicit authentication, abuse-control and rate-limit design before production exposure.

## Pull requests
Explain the expected behavior, test steps, screenshots where useful, and any new environment variables or external services. Include tests where practical.

## Safety
This project is not a flight-control, navigation or surveying system. Do not introduce features that imply operational aircraft control without a separately reviewed scope and safety case.
