# Wanderlust: shared system contracts

- Use the same domain terminology across the frontend, backend and documentation.
- Keep business rules and persistence authoritative in the backend. The frontend may validate input for usability but must not be the sole enforcement point.
- Keep API requests, responses and their frontend consumers consistent. When a contract changes, update affected consumers and verification together.
- Represent missing information explicitly rather than substituting invented data.
- Keep secrets and environment-specific configuration out of committed source code.
- Do not introduce an additional service or architectural layer merely to satisfy a convention.
