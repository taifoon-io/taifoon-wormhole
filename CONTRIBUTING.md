# Contributing

Small, checked changes are welcome.

- `npm test` must pass offline, and `npm run test:live` against the live endpoints and the chain.
- `node skills/run.mjs --check`: each SKILL.md is its `steps.json`.
- Chains, Wormhole ids and protocols come from `coord-lang/wormhole.json` only. Do not type a chain, a network, a token, an address or
  a price.
- Never add a key, a signature or an address of an account that signs.
- Open an issue before a large change.
