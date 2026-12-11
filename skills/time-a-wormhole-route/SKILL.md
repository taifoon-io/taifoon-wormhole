---
name: time-a-wormhole-route
description: Read how long each stage of a cross-chain route over Wormhole takes, per source and destination chain (median and 90th percentile), from Taifoon's free route read. Use before an agent routes a transfer, to pick the route that settles fastest.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0"}
keywords: [wormhole, route, latency, cross-chain, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Time a route over Wormhole

Taifoon times the orders of a protocol that settles over Wormhole, stage by stage, per pair of chains. The read is free.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

1. The busiest routes with each stage's median and 90th percentile, and the public read they come from.
   ```sh
   npx -y @taifoon/wormhole routes --json
   ```
