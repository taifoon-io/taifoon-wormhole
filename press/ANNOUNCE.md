# Taifoon × Wormhole: the announcement kit

Everything for one announcement: the proposal, an X thread, a LinkedIn post, the quotes, the images and the commands behind every
line. Nothing here is posted by itself. Handles are left as `{@wormhole}` for the poster to confirm.

## 1. The proposal

- **Angle: the announcement is a command.** Every post carries one `npx` line the reader can run in seconds, and the image shows what
  that line printed. Nobody has to take a claim on trust, least of all about a message's signatures.
- **The one claim:** an AI agent can buy Wormhole reads from Taifoon one call at a time, paid in USDC from its own wallet, and prove
  any Wormhole message itself: its Guardian signatures checked against the set on chain, its source block under the Taifoon root.
- **Who it is for:** builders who move value over Wormhole and the agents that act on Wormhole messages first; then Wormhole's
  developer community, and the Wormhole team, whose quote post carries it to their followers.
- **Why it travels:** it is runnable (`npx -y @taifoon/wormhole prove`), it is visual (the Guardian quorum at the centre of the
  dial), and every follow-up adds one more command a reader can check.
- **One call to action:** run `npx -y @taifoon/wormhole prove`. The post and the npm page close the thread.

## 2. X thread

Lead post with `card-x-1600x900.png` (or the partnership card, `card-partner-x-1600x900.png`, if Wormhole posts first). Each post is
under 280 as X counts it (a link counts 23).

**1/ (lead)**

```text
Taifoon × {@wormhole}: AI agents can now buy Wormhole reads one call at a time, and prove any Wormhole message themselves.

One line, no key, no sign-up:

npx -y @taifoon/wormhole prove

Guardian signatures checked on chain, the source block proven under one root.
```

**2/** with `terminal-demo.png`

```text
How a message is proven:

1. The VAA comes from Wormhole's public API.
2. Each Guardian signature is recovered and held to the set the Core Contract returns on chain.
3. The source transaction's block is proven under the Taifoon root.

No explorer to trust.
```

**3/** with `terminal-terms.png`

```text
Wormhole reads an agent can buy: a message by its VAA id, a VAA proof, a stuck NTT transfer, a Wormhole-route swap.

npx -y @taifoon/wormhole terms

shows each read's price, the one input it takes and the networks it can be paid on.
```

**4/** with `terminal-routes.png`

```text
Before an agent routes a transfer, it can check how long each stage takes on routes that settle over Wormhole, per pair of chains. Free:

npx -y @taifoon/wormhole routes
```

**5/**

```text
The package holds no key: your wallet signs each payment, the read settles it once and answers. The same package is the library that checks a VAA's signatures in your own code.

npm: https://www.npmjs.com/package/@taifoon/wormhole
Post: https://www.taifoon.io/blog/taifoon-on-wormhole-agent-reads

#Wormhole #AIAgents #x402
```

On X, `@taifoon` inside `npx -y @taifoon/wormhole` is read as a mention of the X account `@taifoon`. Confirm that account is
Taifoon's before posting; if it is not, the image still carries the exact line.

## 3. LinkedIn post

One post with `card-linkedin-1200x627.png` (or `card-partner-linkedin-1200x627.png`).

```text
Taifoon × {@Wormhole}

AI agents can now buy Wormhole reads from Taifoon one call at a time, and prove any Wormhole message themselves.

Try it in a terminal (Node 18 or newer; no key, no sign-up):

npx -y @taifoon/wormhole prove

It takes a recent Wormhole message and proves it twice:
→ every Guardian signature, checked against the Guardian set the Wormhole Core Contract holds on chain
→ the block of its source transaction, proven under the Taifoon root

What builders on Wormhole get:
• Wormhole reads an agent can buy per call: a message by its VAA id, a VAA proof, a stuck NTT transfer, a Wormhole-route swap.
• Payment from the agent's own wallet, in USDC, settled once per call. npx -y @taifoon/wormhole terms shows the networks each read takes.
• Messages anyone can check without trusting an explorer.
• Route timings before routing: npx -y @taifoon/wormhole routes, free.

The package never holds a key: your wallet signs, the read settles.

Read the post: https://www.taifoon.io/blog/taifoon-on-wormhole-agent-reads
Package: https://www.npmjs.com/package/@taifoon/wormhole

#Wormhole #AIAgents #x402
```

## 4. Quotes

Placeholders only: each is written by the person it is attributed to, or left out. Nothing here is a quote until its author sends it.

- **Taifoon:** `{quote from Taifoon's founder, one or two sentences, approved by them}`
- **Wormhole:** `{quote from the Wormhole team, one or two sentences, sent by them}`

## 5. Images

Made by `node press/render.mjs`: it runs each command of [`words.json`](words.json) (this checkout's CLI in place of the published
one, so the images show what ships), saves the output under [`output/`](output/), draws the SVGs in [`src/`](src/) and renders each
to PNG with headless Chrome. The dial's networks and Guardian counts come from the demo's own answer. Run it again right before
posting, so every figure in the images is the one the commands print that day. Taifoon's mark comes from
[`../assets/banner.svg`](../assets/banner.svg); Wormhole's mark, [`marks/wormhole.svg`](marks/wormhole.svg), is Wormhole's white
logomark and wordmark from wormhole.com/brand-and-press.

| File | Size | Use | Alt text |
|---|---|---|---|
| [`card-x-1600x900.png`](card-x-1600x900.png) | 1600 × 900 | X lead post | Taifoon and Wormhole logos. Your AI agent proves a Wormhole message and buys reads per call. A dial: one segment per network Taifoon takes payment on, the Guardian signatures counted at its centre. Below, a terminal running npx -y @taifoon/wormhole prove and its answer line. |
| [`card-linkedin-1200x627.png`](card-linkedin-1200x627.png) | 1200 × 627 | LinkedIn post | The same card for LinkedIn. |
| [`card-square-1080x1080.png`](card-square-1080x1080.png) | 1080 × 1080 | square feeds, quote posts | The same card, square, the dial below the headline. |
| [`card-partner-x-1600x900.png`](card-partner-x-1600x900.png) | 1600 × 900 | the partnership post, either account | Taifoon and Wormhole logos. Taifoon and Wormhole: Wormhole reads for AI agents. Three panels: read, pay, prove. No code. |
| [`card-partner-linkedin-1200x627.png`](card-partner-linkedin-1200x627.png) | 1200 × 627 | the partnership post on LinkedIn | The partnership card for LinkedIn. |
| [`card-partner-square-1080x1080.png`](card-partner-square-1080x1080.png) | 1080 × 1080 | square feeds | The partnership card, square. |
| [`terminal-demo.png`](terminal-demo.png) | 1600 wide | X post 2 | Terminal: npx -y @taifoon/wormhole prints how many Wormhole reads there are, how many take every network, and a Wormhole message proven: how many Guardians signed and the proof of its source block. |
| [`terminal-terms.png`](terminal-terms.png) | 1600 wide | X post 3 | Terminal: npx -y @taifoon/wormhole terms prints how many Wormhole reads take every network. |
| [`terminal-routes.png`](terminal-routes.png) | 1600 wide | X post 4 | Terminal: npx -y @taifoon/wormhole routes prints how many routes over Wormhole are timed, with the public read. |

The film, 17 seconds (Taifoon × Wormhole, read, pay, prove), is rendered by Taifoon's promo engine and served with the post:
`https://www.taifoon.io/blog/video/taifoon-circuit-wormhole.mp4`.

## 6. Try it in seconds

Node 18 or newer. Each command is public, signs nothing and ends with one line to share.

| Run | It prints |
|---|---|
| `npx -y @taifoon/wormhole` | the reads, every read's networks, a recent Wormhole message proven |
| `npx -y @taifoon/wormhole prove` | a Wormhole message: Guardian signatures checked on chain, source block proven, its tracked stage |
| `npx -y @taifoon/wormhole terms` | every Wormhole read's price, input and networks |
| `npx -y @taifoon/wormhole routes` | routes that settle over Wormhole, each stage timed |
| `npx -y @taifoon/wormhole help` | every verb |

## 7. The commands behind each line

Saved by the last `node press/render.mjs`, in [`output/`](output/) with each exit code: `lines.txt` (the cards' terminal: `prove`),
`demo.txt`, `terms.txt`, `routes.txt`, `check-discover.txt`, `check-one-read.txt` and `facts.txt` (the demo's JSON the dial is
drawn from).
