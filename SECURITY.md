# Security

The current application has no user authentication or rate limiting on `POST /api/ai/analyze`. Keep it local or behind trusted network access. Do not expose the endpoint publicly until access control and request-abuse protections are in place.

Keep `GEMINI_API_KEY` in the server environment. Do not commit real keys or put them in browser-exposed `VITE_*` variables.

Please use GitHub's private vulnerability reporting for this repository if it is enabled. Otherwise, contact the repository owner privately.
