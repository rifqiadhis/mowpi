# mowpi

A web-based API client. Build and send HTTP requests, inspect responses, and organize them into collections from all from the browser, without an account.

Requests are forwarded through a small local proxy server so you can hit any API regardless of its CORS policy.

## Status

Early development. The proxy backend and repo scaffold are in place; the request builder UI is not built yet.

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

# run both apps in parallel (two terminals, or use --parallel)
pnpm dev:proxy   # starts proxy on http://localhost:8787
pnpm dev:web     # starts frontend on http://localhost:5173
```

## Scripts

| Command          | Description                        |
| ---------------- | ---------------------------------- |
| `pnpm dev:proxy` | Start the proxy in watch mode      |
| `pnpm dev:web`   | Start the SvelteKit dev server     |
| `pnpm typecheck` | Typecheck all workspaces           |
| `pnpm lint`      | Lint and format-check the web app  |

## Planned features

- Request builder (methods, params, headers, body types, auth)
- Response viewer (pretty JSON, headers, timing, size)
- Collections and folders
- Environments with variable interpolation
- Request history
- Local persistence via IndexedDB

## License

ISC
