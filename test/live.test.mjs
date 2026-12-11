// Live, against Taifoon's public endpoints, Wormhole's public API and the Core Contract on chain (LIVE=1). Reads only: nothing is
// signed, sent or paid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discover, prove, routes, termsAll } from '../src/index.mjs';

const live = { skip: process.env.LIVE !== '1' && 'set LIVE=1 to read the live endpoints' };

test('the discovery document lists Wormhole reads, and each answers 402 with its input', live, async () => {
  const d = await discover();
  assert.ok(d.reads.length > 0 && d.networks.length > 0);
  const t = await termsAll();
  for (const r of t.reads) { assert.equal(r.status, 402, r.resource); assert.ok(r.input, r.resource); assert.ok(r.offered > 0, r.resource); }
});

test('a recent Wormhole message: a quorum of Guardians signed it, and its source block is read against the Taifoon root', live, async () => {
  const p = await prove();
  assert.equal(p.guardians.ok, true);
  assert.ok(p.guardians.valid >= p.guardians.quorum);
  assert.ok(typeof p.source.proven === 'boolean');
});

test('the routes timed over Wormhole read with their stages', live, async () => {
  const r = await routes();
  assert.ok(r.paths > 0 && r.top.length > 0);
});
