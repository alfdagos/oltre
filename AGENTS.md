## Frontend architecture
- Keep editorial content in a typed browser-safe data module; this frontend-only site must remain independent of backend services.
- Use the root editorial shell for shared navigation and search, and separate content routes for archives, articles, and the publication manifesto; this preserves direct links and consistent navigation.
- Keep all visual tokens and reusable editorial layouts in the global stylesheet; this maintains a coherent publication identity.

- Generate leaf SEO metadata and structured data through the browser-safe SEO helper; canonical and Open Graph URLs must self-reference each page without depending on a preview host.
- Do not emit demo publication dates, fictional credentials, or relative social image URLs in SEO metadata; structured data must reflect the visible content honestly.
