# CallEnvoy: notes for coding agents and reviewers

A phone-call MCP server: an AI agent asks for a call, CallEnvoy places it through Twilio and a person can watch and take over in the web console. The GitHub repository is `callenvoy`; a local checkout may still be named `holdforme`.

## Where things are not obvious

- `client/dev/mock-api.mjs` is a mock API for UI work without the service.
- `DESIGN.md` is the console's design system. Read it before any UI change.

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
