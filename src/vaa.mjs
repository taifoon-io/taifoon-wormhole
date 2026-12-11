// A Wormhole VAA (version 1), read and checked offline: its header, its Guardian signatures and its body. The signatures are recovered
// over the body's double keccak256 and held to the Guardian set the caller passes (read from the Core Contract on chain, see
// guardianSet in index.mjs). Nothing here trusts an explorer's word: a VAA is valid when a quorum of that set signed its body.
import { secp256k1 } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';
import { bytesToHex } from '@noble/hashes/utils';

const hex = (b) => `0x${bytesToHex(b)}`;
const u16 = (b, i) => (b[i] << 8) | b[i + 1];
const u32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const u64 = (b, i) => (BigInt(u32(b, i)) << 32n) + BigInt(u32(b, i + 4));

/** the quorum of a Guardian set of n keys: more than two thirds (Wormhole's Messages.sol quorum()) */
export const quorum = (n) => Math.floor((n * 2) / 3) + 1;

/** a VAA id as Wormhole writes it: `<emitter chain>/<emitter address, 64 hex>/<sequence>` */
export function parseVaaId(id) {
  const m = /^(\d{1,5})\/([0-9a-fA-F]{64})\/(\d{1,20})$/.exec(String(id ?? '').trim());
  if (!m) return null;
  return { emitterChain: Number(m[1]), emitterAddress: m[2].toLowerCase(), sequence: m[3] };
}

/** the parts of a version 1 VAA: header, signatures, body and the body's digest */
export function parseVaa(bytes) {
  const b = typeof bytes === 'string' ? Uint8Array.from(Buffer.from(bytes, 'base64')) : bytes;
  if (b.length < 6 || b[0] !== 1) throw new Error('vaa_not_version_1');
  const n = b[5]; const sigEnd = 6 + n * 66;
  if (b.length < sigEnd + 51) throw new Error('vaa_too_short');
  const signatures = Array.from({ length: n }, (_, k) => {
    const o = 6 + k * 66;
    return { guardian: b[o], r: b.slice(o + 1, o + 33), s: b.slice(o + 33, o + 65), v: b[o + 65] };
  });
  const body = b.slice(sigEnd);
  return {
    version: 1, guardianSetIndex: u32(b, 1), signatures, body,
    digest: keccak_256(keccak_256(body)),
    timestamp: u32(body, 0), nonce: u32(body, 4), emitterChain: u16(body, 8), emitterAddress: bytesToHex(body.slice(10, 42)),
    sequence: u64(body, 42).toString(), consistencyLevel: body[50], payload: body.slice(51),
  };
}

/** the Ethereum address of the key that made one signature over a digest */
function signer(sig, digest) {
  const pub = secp256k1.Signature.fromCompact(new Uint8Array([...sig.r, ...sig.s])).addRecoveryBit(sig.v).recoverPublicKey(digest).toRawBytes(false);
  return hex(keccak_256(pub.slice(1)).slice(12));
}

/**
 * Every signature of a VAA held to a Guardian set: each must be by the key at its guardian index, indices strictly rising, and the
 * valid ones must reach the set's quorum. Returns the count, the quorum and, per signature, whether it holds.
 */
export function checkSignatures(vaa, keys) {
  const set = keys.map((k) => k.toLowerCase());
  let last = -1;
  const each = vaa.signatures.map((sig) => {
    const rising = sig.guardian > last; last = sig.guardian;
    let by = null; try { by = signer(sig, vaa.digest); } catch { by = null; } // a malformed signature recovers no key: it counts as not valid
    return { guardian: sig.guardian, valid: rising && by !== null && by === set[sig.guardian] };
  });
  const valid = each.filter((s) => s.valid).length;
  return { signatures: each.length, valid, quorum: quorum(set.length), guardians: set.length, ok: valid >= quorum(set.length) && valid === each.length };
}
