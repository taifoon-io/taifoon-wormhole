#!/usr/bin/env node
// Writes coord-lang/wormhole.json from the coord language: each chain's Wormhole id (lang/cue/chains.cue, exported to
// lang/cue/gen/chains.json), the Wormhole venue's public message API (lang/cue/venues-registry.cue, the wormhole row's cross_chain.track
// source), the protocol whose routes the Wormhole partner page reads live (lang/cue/desk.cue hires.wormhole) and the producer lane
// that tracks a Wormhole message by its VAA id (chains.cue lane_sets, the decoder keyed by the Wormhole id). That file is the only
// place this repo gets them from; nothing in src/ or bin/ types a chain, an API or a protocol.
//   COORD=<coord checkout> node scripts/vendor.mjs          write the file
//   COORD=<coord checkout> node scripts/vendor.mjs --check  fail when the committed file differs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'coord-lang', 'wormhole.json');
const COORD = process.env.COORD;
if (!COORD) { process.stderr.write('vendor: set COORD to a coord checkout\n'); process.exit(2); }
const J = (f) => JSON.parse(readFileSync(join(COORD, f), 'utf8'));
const register = J('lang/cue/gen/chains.json');
const venue = J('lang/gen/venues-registry.json').venues.wormhole;
const track = venue?.resells?.find((r) => r.class === 'cross_chain.track');
if (!track?.source) throw new Error('vendor: the wormhole venue names no cross_chain.track source');
const hires = J('lang/gen/desk-circuit.json').words.hires?.wormhole;
const routes = hires?.agents?.find((a) => a.reads)?.reads;
if (!routes) throw new Error('vendor: the wormhole partner page reads no protocol');
// the producer lane that keys a message by its Wormhole id: the lane set whose decoder takes the chain's Wormhole id
const lane = Object.values(register.lane_sets).find((l) => l.events?.some((e) => e.decoder?.chain_param === 'wormhole'));
if (!lane?.protocol) throw new Error('vendor: no lane set keys a message by its Wormhole id');

// every chain of the register that names its Wormhole id and is not a test chain; the proof API takes an EVM chain by its number and
// a Solana chain by its family name
const proofChain = (c) => (c.family === 'evm' ? c.chain_id.split(':')[1] : c.family === 'solana' ? 'solana' : null);
const chains = Object.values(register.list)
  .filter((c) => Number.isInteger(c.wormhole) && !c.devnet && proofChain(c))
  .map((c) => ({ network: c.chain_id, name: c.name, wormhole: c.wormhole, proof_chain: proofChain(c) }))
  .sort((a, b) => a.wormhole - b.wormhole);

// the MCP partner profile of this package (lang/cue/mcp-servers.cue profiles): the path `mcp` serves on stdio
const profile = J('lang/gen/mcp-servers.json').profiles?.['wormhole'];
if (!profile?.path) throw new Error('vendor: mcp-servers.json names no wormhole profile');

const doc = {
  generated_from: 'coord lang/cue/chains.cue (list[].wormhole), venues-registry.cue (wormhole cross_chain.track source), desk.cue (hires.wormhole reads) and chains.cue lane_sets (the Wormhole-keyed lane), and lang/gen/mcp-servers.json (profiles: the MCP path), by scripts/vendor.mjs; never edit by hand',
  mcp_path: profile.path,
  message_api: new URL(track.source).origin,
  routes_protocol: routes,
  message_protocol: lane.protocol,
  chains,
};
const text = `${JSON.stringify(doc, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const now = readFileSync(OUT, 'utf8');
  if (now !== text) { process.stderr.write('vendor: coord-lang/wormhole.json differs from the coord language (node scripts/vendor.mjs)\n'); process.exit(1); }
  process.stdout.write('vendor: coord-lang/wormhole.json is current\n');
} else { writeFileSync(OUT, text); process.stdout.write(`vendor: wrote ${OUT}\n`); }
