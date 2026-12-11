# Changelog

## 0.1.0

- First release: `discover`, `terms`, `routes`, `prove`, `plan`, `pay`, and the library behind them.
- `prove` checks each Guardian signature of a VAA against the Guardian set read from the Wormhole Core Contract on chain, proves the
  source block under the Taifoon root and shows the stage Taifoon's producer lane recorded for the message.
- `terms` reads every Wormhole read's 402 and names the networks Taifoon takes payment on that a read does not offer yet.
- Every verb ends with one line to share; `--json` prints the answer alone. The words the CLI prints live in `src/words.json`.
