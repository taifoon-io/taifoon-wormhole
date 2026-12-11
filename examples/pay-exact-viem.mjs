// Pay one Wormhole read with viem: read its 402, plan the EIP-3009 authorization on the network you hold USDC on, sign it with your
// own account, send it with the read's input. Run: PRIVATE_KEY=0x… NETWORK=eip155:8453 VAA=<vaa id> node examples/pay-exact-viem.mjs
// The key stays in your process; the package never sees it.
import { privateKeyToAccount } from 'viem/accounts';
import { discover, envelope, exactPayload, pay, planExact, terms } from '@taifoon/wormhole';

const account = privateKeyToAccount(process.env.PRIVATE_KEY);
const { reads, networks } = await discover();
const read = reads.find((r) => r.resource.includes('cross_chain.track')) ?? reads[0];
const t = await terms(read.resource, { method: read.method, networks });
const accept = t.accepts.find((a) => a.network === process.env.NETWORK && a.scheme === 'exact');
const plan = planExact(accept, { payer: account.address });
const signature = await account.signTypedData(plan.typedData);
const answer = await pay(read.resource, envelope(accept, exactPayload(plan, signature), t.resource), { input: t.input, value: process.env.VAA });
console.log(answer.status, answer.settlement?.transaction ?? '', JSON.stringify(answer.body).slice(0, 400));
