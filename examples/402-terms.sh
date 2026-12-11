#!/bin/sh
# A Wormhole read's 402 with no payment: the PAYMENT-REQUIRED header decoded, one line per network it can be paid on. Needs curl,
# base64 and jq.
curl -s -D - -o /dev/null 'https://coord.taifoon.dev/v1/x402/class/cross_chain.track' \
  | sed -n 's/^payment-required: *//Ip' | tr -d '\r' | base64 -d | jq -r '.accepts[] | "\(.network) \(.scheme) \(.amount) \(.asset)"'
