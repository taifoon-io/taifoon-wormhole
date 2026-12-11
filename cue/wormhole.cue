// The shape of coord-lang/wormhole.json, the coord language rows src/ reads. The values come only from that file (scripts/vendor.mjs
// writes it); this schema refuses a copy that lost a field or changed its form.
//   cue vet -c cue/wormhole.cue coord-lang/wormhole.json
generated_from:   string & !=""
message_api:      =~"^https://[^/]+$"
routes_protocol:  =~"^[a-z0-9_]+$"
message_protocol: =~"^[a-z0-9_]+$"
chains: [...{
	network:     =~"^(eip155:[1-9][0-9]*|solana:[1-9A-HJ-NP-Za-km-z]+)$"
	name:        string & !=""
	wormhole:    int & >0 & <65536
	proof_chain: =~"^([1-9][0-9]*|solana)$"
}] & [_, ...]
