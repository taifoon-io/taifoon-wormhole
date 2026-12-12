<p align="center">
  <img src="https://raw.githubusercontent.com/taifoon-io/taifoon-wormhole/master/assets/banner.svg" alt="Taifoon on Wormhole" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@taifoon/wormhole"><img src="https://img.shields.io/npm/v/@taifoon/wormhole?style=flat-square&labelColor=000000&color=3DA5FF&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@taifoon/wormhole"><img src="https://img.shields.io/npm/dm/@taifoon/wormhole?style=flat-square&labelColor=000000&color=3DA5FF" alt="npm downloads"></a>
  <a href="https://github.com/taifoon-io/taifoon-wormhole/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/taifoon-io/taifoon-wormhole/test.yml?branch=master&style=flat-square&labelColor=000000&label=tests" alt="tests"></a>
  <a href="https://github.com/taifoon-io/taifoon-wormhole/actions/workflows/skills.yml"><img src="https://img.shields.io/github/actions/workflow/status/taifoon-io/taifoon-wormhole/skills.yml?branch=master&style=flat-square&labelColor=000000&label=skills%20run%20daily" alt="skills run daily"></a>
  <img src="https://img.shields.io/badge/provenance-signed-00B5B8?style=flat-square&labelColor=000000" alt="provenance">
  <img src="https://img.shields.io/badge/keys%20held-0-E6F0F7?style=flat-square&labelColor=000000" alt="no keys held">
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@taifoon/wormhole?style=flat-square&labelColor=000000&color=E6F0F7" alt="MIT"></a>
</p>

**Your AI agent buys Wormhole reads per call, pays on the network it already holds USDC on, and proves any Wormhole message, from one command.**

```sh
npx -y @taifoon/wormhole prove
```

```
→ Wormhole message <id>: 13 of 19 Guardians signed (quorum 13), source block proven under the Taifoon root: <proof link>
```

No sign-up, no API key, nothing to install. The package never holds a key: your wallet signs each payment.

## What you run, what you get

Every verb ends with one line you can paste anywhere: the public link to what it found, priced, timed or proved.

| Run | You get | It ends with |
|---|---|---|
| `npx -y @taifoon/wormhole discover` | the Wormhole reads Taifoon sells per call, and the networks it takes payment on | the public discovery document |
| `npx -y @taifoon/wormhole terms` | every read's price, the input it takes, the networks it can be paid on | how many reads take every network |
| `npx -y @taifoon/wormhole terms <read-url>` | one read's HTTP 402: every network, scheme, amount and payee | the price and the read's link |
| `npx -y @taifoon/wormhole routes` | routes that settle over Wormhole, each stage timed per pair of chains (free) | the public read |
| `npx -y @taifoon/wormhole prove [vaa-id]` | a Wormhole message: each Guardian signature checked against the set on chain, its source block proven under the Taifoon root, its tracked stage | the public proof link |
| `npx -y @taifoon/wormhole plan <network> <address>` | the USDC authorization your wallet signs for one read (EIP-3009, `exact`) | the next command to run |
| `npx -y @taifoon/wormhole pay <vaa-id> --plan plan.json --signature 0x…` | the payment settles and the read answers | the settlement transaction |

With no verb it runs `discover`, `terms` and `prove` and pays nothing. Add `--json` for the answer alone, for scripts and agents.
`npx -y @taifoon/wormhole help` lists every verb.

## The reads

`discover` lists them live from Taifoon's public [x402 discovery document](https://coord.taifoon.dev/.well-known/x402); each one
answers an unpaid call with its HTTP 402, the one input it takes and what it offers.

| Read | Input | The offer, as its 402 states it |
|---|---|---|
| A Wormhole message | `vaa_id` | emitter, sequence, Guardian signatures, status, the source and destination transactions |
| A VAA proof | `vaa_id` | the message's stage and the proof of each transition, redeemed or not |
| A stuck NTT transfer | `vaa_id` | diagnosed as queued, relaying or redeemed |
| A Wormhole-route swap | `source_tx` | the swap's stages, proven |

## How it works

1. **Find.** `discover` reads Taifoon's public x402 discovery document and keeps the reads about Wormhole.
2. **Price.** `terms` calls each read without paying. It answers HTTP 402 with one price and one entry per network it can be paid on,
   and says which networks Taifoon takes that a read does not offer yet.
3. **Pay.** `plan` builds the USDC authorization for the network you name; your wallet signs it; `pay` sends it with the read's
   input, the read settles it once and the answer comes back.
4. **Prove.** `prove` reads a VAA from Wormhole's public API, recovers each Guardian signature over the message body and holds it to
   the Guardian set the Wormhole Core Contract holds on chain. Then it proves the block of the source transaction under the Taifoon
   root, one hash over every chain Taifoon reads, and shows the stage Taifoon's own lane recorded for the message, anchored in that
   root.

## As a library

The same package is the library.

```js
import { discover, terms, planExact, exactPayload, envelope, pay, prove } from '@taifoon/wormhole';

const { reads, networks } = await discover();                          // the Wormhole reads, the networks Taifoon takes
const [read] = reads;
const t = await terms(read.resource, { method: read.method, networks }); // its 402, the input it takes
const accept = t.accepts.find((a) => a.network === 'eip155:8453' && a.scheme === 'exact');
const plan = planExact(accept, { payer: myAddress });                   // the authorization to sign
const signature = await myWallet.signTypedData(plan.typedData);         // your wallet, your key
await pay(read.resource, envelope(accept, exactPayload(plan, signature), t.resource), { input: t.input, value: vaaId });

const p = await prove(vaaId);                                           // signatures on chain, source block under the root
```

`parseVaa` and `checkSignatures` (`@taifoon/wormhole/vaa`) check any version 1 VAA against a Guardian set offline. The whole payment
flow with viem is [`examples/pay-exact-viem.mjs`](examples/pay-exact-viem.mjs).

## For agents

- **MCP:** `npx -y @taifoon/wormhole mcp` starts Taifoon's chain and settle tools on the Wormhole networks, with this package's skills as prompts ([`examples/mcp.json`](examples/mcp.json)); the same tools over HTTP: `https://coord.taifoon.dev/mcp/partner/wormhole`.
- **Skills:** [`skills/`](skills/README.md) has four agent skills: find the reads, prove a message, time a route, pay a read. CI runs
  every step against production every day.
- **Machine-readable:** [`llms.txt`](llms.txt), and every verb with `--json`.

## The Taifoon packages

| Package | What it does |
|---|---|
| [`@taifoon/wormhole`](https://www.npmjs.com/package/@taifoon/wormhole) | Wormhole reads per call, Wormhole messages proven (this package) |
| [`@taifoon/incentiv`](https://www.npmjs.com/package/@taifoon/incentiv) | pay, grade and prove on Incentiv |
| [`@taifoon/cli`](https://www.npmjs.com/package/@taifoon/cli) | the whole Taifoon coordination layer in a terminal |
| [`@taifoon/jev`](https://www.npmjs.com/package/@taifoon/jev) | grade agent jobs and record the verdict on chain |
| [`n8n-nodes-taifoon`](https://www.npmjs.com/package/n8n-nodes-taifoon) | Taifoon in an n8n workflow |

## Where the values come from

Each chain's Wormhole id, Wormhole's public message API and the protocol whose routes are timed are vendored from Taifoon's coord
language into [`coord-lang/wormhole.json`](coord-lang/wormhole.json) and checked by [`cue/wormhole.cue`](cue/wormhole.cue). The reads,
their prices, networks, payees and inputs are read from the discovery document and each read's own 402 at call time; the Guardian set
from the Core Contract on chain. The words the CLI prints live in [`src/words.json`](src/words.json).

`npm test` holds the signature check to keys of its own and the payment plan to viem's EIP-712; `npm run test:live` reads the live
endpoints and the chain. Changes: [`CHANGELOG.md`](CHANGELOG.md).

## Links

- Wormhole: <https://wormhole.com/docs/protocol/infrastructure/vaas/> (VAAs) and <https://wormholescan.io>
- Taifoon API: <https://coord.taifoon.dev/v1/openapi.json> · MCP: <https://coord.taifoon.dev/mcp> · <https://www.taifoon.io>

MIT licensed.
