Pin: api-standardize e6b0dbab5599689d965bc18a71be67c809d99d0f + honk 3ae980fed extension

SHA-256: d5f8d25cd027c86e721ad0efad5215beaf3d50e56def1adb8a5dde7720f51758

openapi.yaml combines api-standardize `source/openapi.yaml` at commit
e6b0dbab5599689d965bc18a71be67c809d99d0f with the unchanged
`ConfigSource.read_only_reason` extension from Glassyiris/honk `feat/native-api`,
commit 3ae980fed, `crates/honk-core/tests/fixtures/native_api_openapi.yaml`.
Only the authoritative stream_transport schema and node-list example additions were
applied to the previous vendored fixture, plus the group config detour option
(node/group/direct chain front, added with the editable group detour feature). The hash above identifies this local bundle,
not a new honk fixture commit or the contract shipped in doona beta.17.
The bundle also adds MaskedHttpUrl, the type of a check_url read back with listener
secrets masked; honk's fixture mirrors it byte for byte.
The negative cache coverage and entry kind were dropped to match honk removing
its negative cache.
The bundle drops the `pattern` of ProviderCreate.name ahead of the matching
api-standardize and honk changes: a subscription tag may be any text the
configuration can quote, and names outside [A-Za-z0-9_.-] are written quoted.
The geodata auto_update `cron` schedule mirrors the fixture of daeuniverse/honk
pull request 484 and is not yet in api-standardize; the bundle keeps `cron`
optional, as with verify_checksum, because older engines omit it, and leaves out its
`default`, which would make the generated type require it.

Regenerate src/api/types.ts with `pnpm gen:api`.
