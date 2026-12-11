---
name: prove-a-wormhole-message
description: Prove a Wormhole message by its VAA id: each Guardian signature recovered and held to the Guardian set read from the Wormhole Core Contract on chain, and the source transaction's block proven under the Taifoon root. Use when an agent must show that a cross-chain message is genuine before it acts on it, without trusting an explorer.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0"}
keywords: [wormhole, vaa, guardians, proof, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Prove a Wormhole message

A Wormhole message is valid when a quorum of the Guardian set signed its body. This skill reads the VAA from Wormhole's public API, checks every signature against the set the Core Contract holds on chain, and proves the block of the source transaction under the Taifoon root, one hash over every chain Taifoon reads.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

1. A recent Wormhole message, proven: Guardian signatures valid against the on-chain set, its source block under the Taifoon root, and the stage Taifoon's producer lane recorded for it.
   ```sh
   npx -y @taifoon/wormhole prove --json
   ```
2. A message you name by its VAA id. It exits 2 when the signatures do not reach the quorum or the source block is not under the root yet.
   ```sh
   npx -y @taifoon/wormhole prove $VAA --json
   ```

Fill in: `$VAA` a Wormhole VAA id, `<emitter chain>/<emitter, 64 hex>/<sequence>` (a message's `id` on Wormholescan, or `id` from `prove --json`).
