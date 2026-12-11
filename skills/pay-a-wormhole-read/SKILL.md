---
name: pay-a-wormhole-read
description: Pay one Taifoon Wormhole read over x402 from your own wallet: read its 402, build the EIP-3009 authorization your wallet signs (exact on an EVM network), then send it with the read's input and get the answer. Use when an agent buys a Wormhole read; the package holds no key.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0"}
keywords: [wormhole, x402, payment, usdc, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Pay a Wormhole read

One call, one price, paid on the network your agent already holds USDC on. The package builds the payment; your wallet signs it; the read settles it and answers.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

1. The read's 402: price, networks and the input it takes.
   ```sh
   npx -y @taifoon/wormhole terms $READ --json
   ```
2. The authorization your wallet signs on the network you name. Save it as plan.json and sign `typedData` (viem `signTypedData`). Nothing is signed here.
   ```sh
   npx -y @taifoon/wormhole plan $NETWORK $PAYER --json
   ```
3. Send the signed payment with the read's input (here a VAA id). The read settles it and answers with the work.
   ```sh
   npx -y @taifoon/wormhole pay $VAA --plan plan.json --signature 0x…
   ```

Fill in: `$VAA` a Wormhole VAA id, `<emitter chain>/<emitter, 64 hex>/<sequence>` (a message's `id` on Wormholescan, or `id` from `prove --json`); `$READ` a Wormhole read's URL, from `discover`; `$NETWORK` the EVM network you pay on, as the read's 402 names it (`eip155:<chain id>`); `$PAYER` your paying address on that network.
