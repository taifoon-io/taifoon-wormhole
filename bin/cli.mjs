#!/usr/bin/env node
// taifoon-wormhole: Taifoon's Wormhole reads from a terminal. Reads and unsigned plans by default; `pay` sends only a payment the payer
// signed with its own wallet. Nothing here holds a key. Every word it prints comes from src/words.json.
import { readFileSync } from 'node:fs';
import { discover, envelope, exactPayload, pay, planExact, prove, routes, terms, termsAll } from '../src/index.mjs';

const W = JSON.parse(readFileSync(new URL('../src/words.json', import.meta.url), 'utf8'));
const BOOL = ['json'];
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const has = (name) => argv.includes(`--${name}`);
const pos = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !BOOL.includes(argv[i - 1].slice(2))));
const isUrl = (v) => /^https?:\/\//.test(v ?? '');
const fill = (tpl, vars = {}) => tpl.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const refuse = (key, vars) => { throw new Error(fill(W.refusal[key], vars)); };

/** the read a command works on: the URL given, else the first Wormhole read of the discovery document */
async function readOf(url) {
  const d = await discover();
  const r = url ? d.reads.find((x) => x.resource === url) ?? { resource: url, method: flag('method') ?? 'POST' } : d.reads[0];
  if (!r) refuse('no_read');
  return { read: r, networks: d.networks };
}

/** each verb answers { out, last, refused? }: the JSON a script reads, the one line a person shares, and exit 2 when a check did not hold */
const verbs = {
  async discover() {
    const d = await discover();
    return { out: { reads: d.reads, networks: d.networks }, last: fill(W.last.discover, { reads: d.reads.length, networks: d.networks.length, url: d.url }) };
  },
  async terms() {
    if (!isUrl(pos[1])) {
      const t = await termsAll();
      const full = t.reads.filter((r) => !r.missing.length).length;
      return { out: t, last: fill(W.last.terms_all, { reads: t.reads.length, full, url: t.url }) };
    }
    const { read, networks } = await readOf(pos[1]);
    const t = await terms(read.resource, { method: read.method, networks });
    const vars = { price: read.price_usd ?? '—', offered: t.networks.length, missing: t.missing.join(', '), url: read.resource };
    return { out: { read: read.resource, status: t.status, x402Version: t.x402Version, input: t.input, accepts: t.accepts, missing: t.missing },
      last: fill(t.missing.length ? W.last.terms_short : W.last.terms_one, vars) };
  },
  async routes() {
    const r = await routes();
    return { out: r, last: fill(W.last.routes, { paths: r.paths, url: r.read }) };
  },
  async prove() {
    const p = await prove(pos[1]);
    const vars = { id: p.id, valid: p.guardians.valid, of: p.guardians.of, quorum: p.guardians.quorum, state: p.source.proof_state, url: p.source.read ?? p.message,
      tracked: p.tracked.latest ? fill(W.last.prove_tracked, { stage: p.tracked.latest }) : '' };
    const last = !p.guardians.ok ? W.last.prove_bad : p.source.proven ? W.last.prove : W.last.prove_not;
    return { out: p, refused: !p.guardians.ok || !p.source.proven, last: fill(last, vars) };
  },
  async plan() {
    const [, network, payer, url] = pos;
    const { read, networks } = await readOf(url);
    if (!network) refuse('no_network', { networks: networks.map((n) => n.network).join(', ') });
    if (!payer) refuse('no_payer');
    const t = await terms(read.resource, { method: read.method, networks });
    const accept = t.accepts.find((a) => a.network === network && a.scheme === 'exact');
    if (!accept) refuse('no_accept', { network, status: t.status });
    return { out: { read: read.resource, input: t.input, ...planExact(accept, { payer }) }, last: fill(W.last.plan, { read: read.resource }) };
  },
  async pay() {
    const url = isUrl(pos[1]) ? pos[1] : undefined;
    const value = pos[url ? 2 : 1];
    const { read, networks } = await readOf(url);
    const t = await terms(read.resource, { method: read.method, networks });
    if (!value) refuse('no_value', { field: t.input.field, example: t.input.example });
    let env;
    if (flag('payment')) env = JSON.parse(readFileSync(flag('payment'), 'utf8'));
    else if (flag('plan') && flag('signature')) {
      const plan = JSON.parse(readFileSync(flag('plan'), 'utf8'));
      env = envelope(plan.accept, exactPayload(plan, flag('signature')), t.resource);
    } else refuse('no_signed');
    const p = await pay(read.resource, env, { input: t.input, value });
    const tx = p.settlement?.transaction;
    return { out: { read: read.resource, ...p }, refused: !tx, last: tx ? fill(W.last.pay_ok, { network: p.settlement.network ?? env.accepted?.network, tx }) : fill(W.last.pay_refused, { status: p.status }) };
  },
};

const help = [W.usage, ...Object.entries(W.verbs).map(([v, what]) => `  ${v.padEnd(44)} ${what}`), `  ${W.json}`].join('\n');

const cmd = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'demo';
// `mcp` owns stdout for JSON-RPC: it prints nothing else
if (cmd === 'mcp') { const { serve } = await import('../src/mcp.mjs'); await serve(); process.exit(0); }
if (cmd === 'help' || has('help')) { console.log(help); process.exit(0); }
if (cmd !== 'demo' && !verbs[cmd]) { console.log(help); process.exit(1); }
const json = has('json');
const names = cmd === 'demo' ? ['discover', 'terms', 'prove'] : [cmd];
const all = {};
for (const name of names) {
  try {
    const { out, last, refused } = await verbs[name]();
    if (refused) process.exitCode = 2;
    if (json) all[name] = out;
    else console.log(`# ${name}\n${JSON.stringify(out, null, 2)}\n${last}`);
  } catch (e) {
    process.exitCode = 1;
    if (json) all[name] = { ok: false, error: e.message };
    else console.log(`# ${name}\n${fill(W.last.failed, { verb: name, reason: e.message })}`);
  }
}
if (json) console.log(JSON.stringify(names.length === 1 ? all[names[0]] : all, null, 2));
