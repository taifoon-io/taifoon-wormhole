---
name: find-wormhole-reads
description: Find the Wormhole reads Taifoon sells per call over x402, their price, the one input each takes and the networks each can be paid on, from Taifoon's public discovery document and each read's own HTTP 402. Use when an agent needs Wormhole data (a message by its VAA id, a VAA proof, a stuck NTT transfer, a Wormhole-route swap) and must know what it costs and where it can pay.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0"}
keywords: [wormhole, x402, discovery, price, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Find the Wormhole reads

Taifoon sells Wormhole reads per call over x402. Each read answers an unpaid call with HTTP 402: one price, one entry per network it can be paid on, and the one input it takes.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

1. The Wormhole reads in Taifoon's discovery document, and the networks Taifoon takes payment on.
   ```sh
   npx -y @taifoon/wormhole discover --json
   ```
2. Every read's 402: its price, the input it takes, how many networks it offers and which networks it does not offer yet.
   ```sh
   npx -y @taifoon/wormhole terms --json
   ```
3. One read's full 402: every accepts entry (network, scheme, amount, asset, payee, window) and its input.
   ```sh
   npx -y @taifoon/wormhole terms $READ --json
   ```

Fill in: `$READ` a Wormhole read's URL, from `discover`.
