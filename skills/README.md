# Skills

Agent skills for Wormhole (`SKILL.md` with `name`, `description`, `metadata`, then when to use it and its steps as commands).

| Skill | Use it to |
|---|---|
| [`find-wormhole-reads`](find-wormhole-reads/SKILL.md) | find the Wormhole reads Taifoon sells per call, their price, input and networks |
| [`prove-a-wormhole-message`](prove-a-wormhole-message/SKILL.md) | check a VAA's Guardian signatures on chain and prove its source block under the Taifoon root |
| [`time-a-wormhole-route`](time-a-wormhole-route/SKILL.md) | read how long each stage of a route over Wormhole takes, per pair of chains |
| [`pay-a-wormhole-read`](pay-a-wormhole-read/SKILL.md) | pay one Wormhole read over x402 from your own wallet |

Each skill's steps live in its `steps.json`: its SKILL.md is written from that list (`node skills/run.mjs --render`), and CI runs it
against the live endpoints every day and on every change (`.github/workflows/skills.yml`). A step that writes, spends or signs is shown
and named, not run. Nothing here holds a key or sends a transaction.
