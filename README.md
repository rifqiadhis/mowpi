# mowpi

A web-based API client. Build and send HTTP requests, inspect responses, and organize them into collections — all from the browser, without an account.

Requests are forwarded through a small local proxy server so you can hit any API regardless of its CORS policy.

## Status

Working in-progress build. Sending requests, viewing responses, and organizing saved requests into collections all work. Environments, history, and a few body/auth options are not wired up yet.

## Structure

```
apps/web      SvelteKit frontend (SPA)
apps/proxy    Fastify proxy that forwards requests and bypasses CORS
packages/shared   Shared TypeScript types
```

## Requirements

- Node.js 20+
- pnpm 9+

## Getting started

```bash
pnpm install

pnpm dev:proxy   # proxy on http://localhost:8787
pnpm dev:web     # frontend on http://localhost:5173
```

Proxy configuration:

- `CORS_ORIGIN`: comma-separated frontend origins allowed by CORS.
- `MAX_CONCURRENT_REQUESTS`: global in-flight request limit, default `20`.
- `TRUST_PROXY_HOPS`: trusted reverse-proxy hop count used to derive the client IP for rate limiting. Leave unset when directly exposed.
- `NODE_ENV=production`: hides internal upstream DNS/TLS/network error details.

## Scripts

| Command          | Description                       |
| ---------------- | --------------------------------- |
| `pnpm dev:proxy` | Start the proxy in watch mode     |
| `pnpm dev:web`   | Start the SvelteKit dev server    |
| `pnpm typecheck` | Typecheck all workspaces          |
| `pnpm lint`      | Lint and format-check the web app |

## Features

Implemented:

- Request builder — method, URL, query params, headers, raw JSON/text body
- Auth tab — bearer, basic, API key (header or query)
- Response viewer — status, timing, size, headers, pretty-printed JSON tree, raw toggle
- Collections — nested folders, save/load requests, duplicate
- Local persistence via IndexedDB

Planned:

- Environments with variable interpolation (`{{base_url}}`)
- Request history
- form-data and x-www-form-urlencoded bodies
- File uploads

## License

ISC
