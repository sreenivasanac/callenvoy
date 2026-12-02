# CallEnvoy: notes for coding agents and reviewers

A phone-call MCP server: an AI agent asks for a call, CallEnvoy places it through Twilio and a person can watch and take over in the web console. The GitHub repository is `callenvoy`; a local checkout may still be named `holdforme`.

## Layout

- `callenvoy/`: the service. Python 3.12, FastAPI, Pipecat. `main.py` (HTTP and the app), `mcp_server.py` (MCP tools), `bot.py` and `calls.py` (the call), `guard.py` (limits and rules), `vault.py` (protected details), `store.py` (data), `auth.py`, `oauth.py`, `signin.py`, `keys.py` (accounts and users' provider keys).
- `client/`: the console. Expo web, TypeScript, NativeWind 5 (Tailwind 4). `dev/mock-api.mjs` is a mock API for UI work without the service.
- `tests/`: service tests. `client/test/`: console tests.
- `deploy/`, `docker-compose.yml`, `Dockerfile`, `docs/SELF_HOSTING.md`: self-hosting.
- `DESIGN.md`: the console's design system. Read it before any UI change.

## Commands

```bash
uv run pytest                      # service tests, no network
pnpm --dir client install
pnpm --dir client run typecheck
pnpm --dir client test
pnpm --dir client run build
uv run uvicorn callenvoy.main:app --host 127.0.0.1 --port 3021
```

Use `uv` for Python and `pnpm` for Node. CI (`.github/workflows`) runs the first five commands.

## Rules to hold in review

- Protected details (SSN, PIN, card number) go through `callenvoy/vault.py` and are typed into the call live. The model never receives their values, and they are never logged.
- Users' provider keys are stored encrypted and never returned by an API or written to a log.
- Service tests make no network calls and place no real phone calls.
- Console styling uses the tokens in `client/src/global.css`. No one-off values in class names (`w-[13px]`); CI fails on them in the `.ts` and `.tsx` files under `client/src`.
- A change to a limit or rule in `guard.py` needs a test in `tests/test_guard.py`.
- The README describes behaviour and costs to users; a change that alters either updates the README in the same change.
