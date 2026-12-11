// Taifoon's Wormhole reads: find them in the x402 discovery document, read each one's 402 on every network Taifoon takes, read the
// routes Taifoon times over Wormhole for free, prove a Wormhole message (its Guardian signatures held to the Guardian set on chain, its
// source transaction proven under the Taifoon root), and pay a read with a payment the payer's own wallet signed. Nothing here holds a
// key, signs or settles.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { keccak_256 } from '@noble/hashes/sha3';
import { bytesToHex } from '@noble/hashes/utils';
import { checkSignatures, parseVaa, parseVaaId } from './vaa.mjs';

export * from './vaa.mjs';
/** each chain's Wormhole id, the Wormhole message API and the protocol whose routes are timed, vendored from the coord language */
export const LANG = JSON.parse(readFileSync(new URL('../coord-lang/wormhole.json', import.meta.url), 'utf8'));
/** the longest window a signed payment may stand */
export const MAX_WINDOW_S = 300;

const COORD = () => process.env.TAIFOON_COORD ?? 'https://coord.taifoon.dev';
const b64json = (s) => JSON.parse(Buffer.from(s, 'base64').toString('utf8'));
const toB64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');

async function getJson(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const text = await r.text();
  let body; try { body = JSON.parse(text); } catch { body = { text: text.slice(0, 500) }; } // a body that is not JSON is kept as text for the caller to read
  return { status: r.status, headers: r.headers, body };
}
export const coord = async (path, init) => (await getJson(`${COORD()}${path}`, init)).body;

/** a chain of the vendored register by its Wormhole id or its network id */
export const chainOf = (q) => LANG.chains.find((c) => c.wormhole === Number(q) || c.network === q || c.proof_chain === String(q)) ?? null;

/** The discovery document's Wormhole reads (a resource whose description or address names Wormhole) and the networks Taifoon takes payment on. */
export async function discover() {
  const d = await coord('/.well-known/x402');
  const reads = (d.resourceCatalog ?? []).filter((r) => /wormhole/i.test(`${r.description ?? ''} ${r.resource ?? ''}`))
    .map((r) => ({ resource: r.resource, method: r.method, description: r.description, price_usd: r.price_usd, networks: [...new Set((r.accepts ?? []).map((a) => a.network))] }));
  return { reads, networks: (d.networks ?? []).map((n) => ({ network: n.network, name: n.name })), url: `${COORD()}/.well-known/x402` };
}

/** the one input a read takes, from its 402's bazaar block: where it goes (query or body) and its name */
function inputOf(req) {
  const i = req?.extensions?.bazaar?.info?.input ?? {};
  const fromQuery = Object.keys(i.queryParams ?? {});
  const fromBody = Object.keys(i.body ?? {});
  return { method: i.method ?? 'POST', in: fromQuery.length ? 'query' : 'body', field: fromQuery[0] ?? fromBody[0] ?? null, example: (i.queryParams ?? i.body ?? {})[fromQuery[0] ?? fromBody[0]] ?? null };
}
/** a read's request with its one input filled */
function request(url, input, value) {
  const u = new URL(url);
  if (input.in === 'query' && value != null) u.searchParams.set(input.field, value);
  const body = input.in === 'body' ? JSON.stringify(value != null && input.field ? { [input.field]: value } : {}) : undefined;
  return { url: u.href, init: { method: input.method, headers: { 'content-type': 'application/json' }, ...(input.method === 'GET' ? {} : { body }) } };
}

/** A read's live 402, called with no payment: every accepts entry, the input it takes, and the networks Taifoon takes that it does not offer. */
export async function terms(url, { method, networks } = {}) {
  const probe = await getJson(url, { method: method ?? 'POST', headers: { 'content-type': 'application/json' }, ...(method === 'GET' ? {} : { body: '{}' }) });
  const header = probe.headers.get('payment-required');
  const req = header ? b64json(header) : probe.body?.x402 ?? probe.body;
  const accepts = req?.accepts ?? [];
  const offered = new Set(accepts.map((a) => a.network));
  const all = networks ?? (await discover()).networks;
  return { status: probe.status, x402Version: req?.x402Version ?? null, resource: req?.resource ?? { url }, input: inputOf(req), accepts,
    networks: [...offered], missing: all.filter((n) => !offered.has(n.network)).map((n) => n.network) };
}

/** Every Wormhole read's 402 on every network: one row per read, its price and the networks it offers and misses. */
export async function termsAll() {
  const d = await discover();
  const rows = [];
  for (const r of d.reads) {
    const t = await terms(r.resource, { method: r.method, networks: d.networks });
    rows.push({ resource: r.resource, method: r.method, status: t.status, price_usd: r.price_usd, input: t.input.field, offered: t.networks.length, missing: t.missing });
  }
  return { reads: rows, networks: d.networks.length, url: d.url };
}

/** The routes Taifoon times over Wormhole, free: per source and destination chain, how long each stage takes, read from the coord API. */
export async function routes({ top = 5 } = {}) {
  const p = LANG.routes_protocol;
  const [paths, stuck, roots] = await Promise.all([coord(`/v1/protocol/${p}/paths`), coord(`/v1/protocol/${p}/stuck`), coord('/v1/root/chains')]);
  if (!Array.isArray(paths.paths)) throw new Error(paths.code ?? paths.error ?? 'routes_unread');
  const names = Object.fromEntries((roots.chains ?? []).map((c) => [c.chain_id, c.network_name]));
  const name = (id) => names[id] ?? chainOf(id)?.name ?? String(id);
  const busiest = [...paths.paths].sort((a, b) => Object.values(b.to ?? {}).reduce((n, s) => n + (s.n ?? 0), 0) - Object.values(a.to ?? {}).reduce((n, s) => n + (s.n ?? 0), 0));
  return {
    protocol: p, generated_at: paths.generated_at, window: paths.window, stages: paths.stages, paths: paths.paths.length, tracked: stuck.tracked ?? null,
    top: busiest.slice(0, top).map((x) => ({ from: name(x.src_chain), to: name(x.dst_chain), stages: Object.fromEntries(Object.entries(x.to ?? {}).map(([s, v]) => [s, { p50_s: v.p50_s, p90_s: v.p90_s, n: v.n }])) })),
    read: `${COORD()}/v1/protocol/${p}/paths`,
  };
}

/** the healthiest public RPC of a chain, as the coord rotation reads it */
export async function rpcUrl(chainId) {
  const d = await coord(`/v1/rpc/${chainId}`);
  if (!d.best) throw new Error(`no RPC for chain ${chainId} in the coord rotation`);
  return d.best;
}
async function ethCall(chainId, to, data) {
  const { body } = await getJson(await rpcUrl(chainId), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] }) });
  if (body.error) throw new Error(`eth_call: ${body.error.message}`);
  return body.result;
}
const word = (hex, i) => BigInt(`0x${hex.slice(2 + i * 64, 2 + (i + 1) * 64)}`);

/**
 * A Guardian set as the Wormhole Core Contract holds it on chain: getGuardianSet(index) on the first EVM chain of the vendored register
 * whose Core Contract the coord protocol table names. Returns the keys, their chain and the contract read.
 */
export async function guardianSet(index) {
  const table = await coord('/v1/protocols');
  const core = (Array.isArray(table) ? table : []).find((p) => p.slug === 'wormhole');
  const evm = LANG.chains.filter((c) => c.network.startsWith('eip155:'));
  const at = evm.map((c) => ({ chain: c, address: core?.addresses?.find((a) => String(a.chain_id) === c.proof_chain)?.address })).find((x) => x.address);
  if (!at) throw new Error('no_core_contract: the coord protocol table names no Wormhole Core Contract on a chain of the register');
  const data = `0x${bytesToHex(keccak_256('getGuardianSet(uint32)')).slice(0, 8)}${index.toString(16).padStart(64, '0')}`;
  const out = await ethCall(at.chain.proof_chain, at.address, data);
  // (address[] keys, uint32 expirationTime) as one tuple: [offset to tuple][offset to keys][expiration][n][keys…]
  const base = Number(word(out, 0)) / 32; const keysAt = base + Number(word(out, base)) / 32; const n = Number(word(out, keysAt));
  const keys = Array.from({ length: n }, (_, k) => `0x${out.slice(2 + (keysAt + 1 + k) * 64 + 24, 2 + (keysAt + 2 + k) * 64)}`);
  if (!keys.length) throw new Error(`no_guardian_set: set ${index} holds no keys on ${at.chain.name}`);
  return { index, keys, expiration: Number(word(out, base + 1)), chain: at.chain.name, contract: at.address };
}

/** a Wormhole message from Wormhole's public API, by its VAA id */
export async function message(vaaId) {
  const id = parseVaaId(vaaId);
  if (!id) throw new Error('not_a_vaa_id: <emitter chain>/<emitter, 64 hex>/<sequence>');
  const { status, body } = await getJson(`${LANG.message_api}/api/v1/operations/${id.emitterChain}/${id.emitterAddress}/${id.sequence}`);
  if (status !== 200) throw new Error(`vaa_not_found: ${LANG.message_api} answered ${status}`);
  return body;
}

/** the stages Taifoon's producer lane recorded for a message, by its VAA id, and whether they fold into the superroot */
export async function tracked(vaaId) {
  const id = parseVaaId(vaaId);
  if (!id) throw new Error('not_a_vaa_id: <emitter chain>/<emitter, 64 hex>/<sequence>');
  const key = `${id.emitterChain}:${id.emitterAddress}:${id.sequence}`;
  const o = await coord(`/v1/protocol/${LANG.message_protocol}/order/${key}`);
  const stages = Object.fromEntries(Object.entries(o.stages ?? {}).map(([s, v]) => [s, { chain: v.chain, block: v.block, tx: v.tx }]));
  return { latest: o.latest ?? null, stages, in_superroot: o.check?.protocol_in_superroot === true && o.check?.verified === true,
    superroot: o.check?.superroot ?? null, read: `${COORD()}/v1/protocol/${LANG.message_protocol}/order/${key}` };
}

/**
 * a recent signed Wormhole message, old enough that the Taifoon root may already hold its source block: from each EVM chain of the
 * register in turn, the first one Taifoon's producer lane tracks; else the first one read
 */
async function recentMessage(page = 4) {
  let first = null;
  for (const c of LANG.chains.filter((x) => x.network.startsWith('eip155:'))) {
    const { body } = await getJson(`${LANG.message_api}/api/v1/operations?page=${page}&pageSize=20&sourceChain=${c.wormhole}`);
    const op = (body.operations ?? []).find((o) => o.vaa?.raw && o.sourceChain?.transaction?.txHash);
    if (!op) continue;
    first ??= op;
    if ((await tracked(op.id)).latest) return op;
  }
  if (!first) throw new Error(`no_message: ${LANG.message_api} listed no signed message from a chain of the register`);
  return first;
}

/** a source transaction's proof under the Taifoon root */
export async function proveTx(chain, tx) {
  const p = await coord(`/v1/proof/tx/${chain}/${tx}`);
  return { chain, tx, ok: p.ok ?? false, proven: p.proven === true, proof_state: p.proof_state ?? p.code ?? null, block: p.block_number ?? null,
    verifiable_block: p.verifiable_block ?? null, checks: p.checks ?? null, read: `${COORD()}/v1/proof/tx/${chain}/${tx}` };
}

/**
 * Prove a Wormhole message: its VAA read from Wormhole's public API, each Guardian signature recovered and held to the Guardian set
 * read from the Core Contract on chain, its source transaction proven under the Taifoon root where the root holds that chain, and the
 * stages Taifoon's producer lane recorded for it.
 * With no id, a recent message from the first EVM chain of the register.
 */
export async function prove(vaaId) {
  const op = vaaId ? await message(vaaId) : await recentMessage();
  if (!op.vaa?.raw) throw new Error('vaa_not_signed: the Guardians have not signed this message yet');
  const vaa = parseVaa(op.vaa.raw);
  const set = await guardianSet(vaa.guardianSetIndex);
  const sig = checkSignatures(vaa, set.keys);
  const c = chainOf(vaa.emitterChain);
  const tx = op.sourceChain?.transaction?.txHash ?? null;
  const [source, track] = await Promise.all([c && tx ? proveTx(c.proof_chain, tx) : null, tracked(op.id)]);
  return {
    id: op.id, emitter_chain: vaa.emitterChain, chain: c?.name ?? null, emitter: vaa.emitterAddress, sequence: vaa.sequence,
    guardians: { set: vaa.guardianSetIndex, read_from: `${set.contract} on ${set.chain}`, signatures: sig.signatures, valid: sig.valid, quorum: sig.quorum, of: sig.guardians, ok: sig.ok },
    source: source ?? { tx, proven: false, proof_state: c ? 'no_source_tx' : 'chain_not_in_register' },
    tracked: track,
    message: `${LANG.message_api}/api/v1/operations/${op.id}`,
  };
}

/** the EIP-712 domain of an `exact` accepts entry on an EVM network: the token's name and version as the 402 names them */
const domainOf = (accept) => ({ name: accept.extra?.name, version: accept.extra?.version, chainId: Number(accept.network.split(':')[1]), verifyingContract: accept.asset });

/**
 * exact on an EVM network: the EIP-3009 TransferWithAuthorization the payer's own wallet signs (viem `signTypedData`, ethers
 * `signTypedData`), for the amount, payee and window the 402 names. Nothing is signed or sent here.
 */
export function planExact(accept, { payer, nowS = Math.floor(Date.now() / 1000), nonce = `0x${randomBytes(32).toString('hex')}` } = {}) {
  if (accept.scheme !== 'exact' || !accept.network.startsWith('eip155:')) throw new Error(`planExact takes an exact entry on an EVM network, not ${accept.scheme} on ${accept.network}`);
  if (!/^0x[0-9a-fA-F]{40}$/.test(payer ?? '')) throw new Error('name the paying address');
  if (!accept.extra?.name || !accept.extra?.version) throw new Error('the 402 names no EIP-712 domain for its token');
  const window = Math.min(Number(accept.maxTimeoutSeconds) || MAX_WINDOW_S, MAX_WINDOW_S);
  const authorization = { from: payer, to: accept.payTo, value: String(accept.amount), validAfter: String(nowS - 60), validBefore: String(nowS + window), nonce };
  return {
    scheme: 'exact', network: accept.network, accept, authorization,
    typedData: {
      domain: domainOf(accept),
      types: { TransferWithAuthorization: [{ name: 'from', type: 'address' }, { name: 'to', type: 'address' }, { name: 'value', type: 'uint256' },
        { name: 'validAfter', type: 'uint256' }, { name: 'validBefore', type: 'uint256' }, { name: 'nonce', type: 'bytes32' }] },
      primaryType: 'TransferWithAuthorization',
      message: authorization,
    },
  };
}
/** the exact payload of a signed plan */
export const exactPayload = (plan, signature) => {
  if (!/^0x[0-9a-fA-F]{130}$/.test(signature ?? '')) throw new Error('a signature is 65 bytes: 0x and 130 hex');
  return { signature, authorization: plan.authorization };
};

/** the x402 v2 payment envelope of an accepts entry and its payload */
export const envelope = (accept, payload, resource) => ({ x402Version: 2, ...(resource ? { resource } : {}), accepted: accept, payload });
export const paymentHeader = (env) => toB64(env);

/** Send a signed payment to a read with its one input; the read settles it and answers with the work */
export async function pay(url, env, { input, value } = {}) {
  const r = request(url, input ?? { method: 'POST', in: 'body', field: null }, value);
  const res = await getJson(r.url, { ...r.init, headers: { ...r.init.headers, 'payment-signature': paymentHeader(env) } });
  const pr = res.headers.get('payment-response');
  return { status: res.status, settlement: pr ? b64json(pr) : null, body: res.body };
}
