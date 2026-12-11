// Offline: the VAA reader and the signature check held to keys of our own making, the payment plan held to viem's EIP-712, the
// envelope to a round trip, the vendored register to its shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { secp256k1 } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { verifyTypedData } from 'viem';
import { LANG, chainOf, checkSignatures, envelope, exactPayload, parseVaa, parseVaaId, paymentHeader, planExact, quorum } from '../src/index.mjs';

const addr = (priv) => `0x${Buffer.from(keccak_256(secp256k1.getPublicKey(priv, false).slice(1)).slice(12)).toString('hex')}`;
const keys = Array.from({ length: 4 }, () => secp256k1.utils.randomPrivateKey());
const set = keys.map(addr);

/** a version 1 VAA over a body, signed by the guardians at the given indices */
function vaaOf(body, signers, guardianSet = 3) {
  const digest = keccak_256(keccak_256(body));
  const sigs = signers.map((g) => { const s = secp256k1.sign(digest, keys[g]); return Uint8Array.from([g, ...s.toCompactRawBytes(), s.recovery]); });
  const head = Uint8Array.from([1, 0, 0, 0, guardianSet, sigs.length]);
  return Buffer.from(Uint8Array.from([...head, ...sigs.flatMap((s) => [...s]), ...body])).toString('base64');
}
const body = Uint8Array.from([0, 0, 0, 1, 0, 0, 0, 2, 0, 30, ...new Uint8Array(31), 7, 0, 0, 0, 0, 0, 0, 0, 9, 1, 0xaa]);

test('a VAA id reads as chain, emitter and sequence; anything else is refused', () => {
  assert.deepEqual(parseVaaId(`30/${'0'.repeat(62)}ab/12`), { emitterChain: 30, emitterAddress: `${'0'.repeat(62)}ab`, sequence: '12' });
  assert.equal(parseVaaId('30/0xab/12'), null);
});

test('the body fields are read where version 1 puts them', () => {
  const v = parseVaa(vaaOf(body, [0, 1, 2]));
  assert.equal(v.guardianSetIndex, 3);
  assert.equal(v.emitterChain, 30);
  assert.equal(v.emitterAddress, `${'0'.repeat(62)}07`);
  assert.equal(v.sequence, '9');
  assert.equal(v.consistencyLevel, 1);
});

test('a quorum of the set holds; one short, a wrong key or a repeated index does not', () => {
  assert.equal(quorum(19), 13);
  assert.equal(checkSignatures(parseVaa(vaaOf(body, [0, 1, 2])), set).ok, true);
  assert.equal(checkSignatures(parseVaa(vaaOf(body, [0, 1])), set).ok, false);
  const swapped = [set[1], set[0], ...set.slice(2)];
  assert.equal(checkSignatures(parseVaa(vaaOf(body, [0, 1, 2])), swapped).valid, 1);
  assert.equal(checkSignatures(parseVaa(vaaOf(body, [0, 0, 1, 2])), set).ok, false);
});

test('the exact plan is the EIP-3009 authorization viem signs and verifies', async () => {
  const account = privateKeyToAccount(generatePrivateKey());
  const accept = { scheme: 'exact', network: 'eip155:8453', amount: '1200', asset: `0x${'33'.repeat(20)}`, payTo: `0x${'11'.repeat(20)}`, maxTimeoutSeconds: 300, extra: { name: 'USD Coin', version: '2' } };
  const plan = planExact(accept, { payer: account.address, nowS: 1_800_000_000 });
  assert.equal(plan.authorization.validBefore, String(1_800_000_000 + 300));
  const signature = await account.signTypedData(plan.typedData);
  assert.equal(await verifyTypedData({ ...plan.typedData, address: account.address, signature }), true);
  const env = envelope(accept, exactPayload(plan, signature), { url: 'https://x.example' });
  assert.deepEqual(JSON.parse(Buffer.from(paymentHeader(env), 'base64').toString()), env);
  assert.throws(() => planExact({ ...accept, network: 'solana:x' }, { payer: account.address }));
});

test('the vendored register: every chain has its Wormhole id and the route the proof API takes', () => {
  assert.ok(LANG.chains.length > 0);
  for (const c of LANG.chains) {
    assert.ok(Number.isInteger(c.wormhole) && c.wormhole > 0);
    assert.equal(chainOf(c.wormhole), c);
    assert.ok(c.network.startsWith('eip155:') ? c.proof_chain === c.network.split(':')[1] : c.proof_chain === 'solana');
  }
  assert.match(LANG.message_api, /^https:\/\//);
});
