---
applyTo: "**"
---

# Architecture rules

- Maintain separation between frontend and backend.
- Use Python for the backend.
- Use PostgreSQL for persistent application data.
- Support local deployment through Docker Compose.
- Persist uploaded images and application data across container recreation.
- Keep the application local-first and self-hostable.
- Do not introduce mandatory paid services or external cloud dependencies without approval.
- Never hardcode credentials or secrets.
- Prefer simple, maintainable solutions.
- Avoid implementing speculative future requirements.