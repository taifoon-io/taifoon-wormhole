# Taifoon on Wormhole: notes for coding agents

What this repo is: the SDK (`src/`) and CLI (`bin/cli.mjs`, `taifoon-wormhole`) for buying Taifoon's Wormhole reads per call over
x402 and proving Wormhole messages: a VAA's Guardian signatures held to the Guardian set the Core Contract holds on chain, the source
transaction's block proven under the Taifoon root, and the stage Taifoon's producer lane recorded. Nothing here holds a key: the payer
signs with its own wallet.

- Try it: `node bin/cli.mjs` (the demo pays nothing). Commands: `discover`, `terms`, `routes`, `prove`, `plan`, `pay`.
  `node bin/cli.mjs help` lists them; `--json` prints the answer alone. Every word the CLI prints is in `src/words.json`;
  `bin/cli.mjs` holds no sentence.
- Tests: `npm test` (offline: the signature check against keys of its own, the plan against viem's EIP-712), `npm run test:live`
  (the public endpoints, Wormhole's API and the chain).
- Skills: `node skills/run.mjs <skill>` runs a skill's steps live; `node skills/run.mjs --render` writes each SKILL.md from its
  `steps.json`. Edit `steps.json`, never the rendered Steps section.
- Values: each chain's Wormhole id, the message API and the protocols come only from `coord-lang/wormhole.json`
  (`scripts/vendor.mjs`, checked by `cue vet -c cue/wormhole.cue coord-lang/wormhole.json`). Reads, prices, networks and payees are
  read live. Never type a chain, a network, a token, an address or a price in `src/` or `bin/`.
- MCP: `node bin/cli.mjs mcp` (`src/mcp.mjs`) serves the partner profile `https://coord.taifoon.dev/mcp/partner/wormhole` on stdio, the skills as prompts (`examples/mcp.json`). API: `https://coord.taifoon.dev/v1/openapi.json`.

Never put a key, a signature or a secret in this repo.
