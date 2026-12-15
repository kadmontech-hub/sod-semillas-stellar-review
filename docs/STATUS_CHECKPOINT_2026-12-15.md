# SØD × Stellar — CTO Checkpoint

Date: 2026-12-15  
Owner: Ezequiel Genovesi (CTO)  
Branch: `feat/stellar-pilot-foundation`  
Current branch HEAD at checkpoint creation: `4df015e32513369a0a41941394fcdcaec99c2d0d`  
Pull request: [#1 — feat: isolated Stellar Semillas Testnet pilot](https://github.com/kadmontech-hub/sod-semillas-stellar-review/pull/1) — Draft, not merged.

## Scope / safety boundary

- Pilot is isolated from SØD Production and Staging.
- Stellar Testnet only. No Mainnet.
- Sample resource is synthetic: `genesis-seed-001` / “El Umbral”.
- No real Genesis Semilla, NFT, token issuance, payment, or production data.
- No private keys, secret seeds, Redis tokens, or application secrets committed.
- No deployment or merge performed.

## Implemented in branch

- Soroban entitlement contract: single immutable issuer, issuer-only grant/revoke, public lookup, events, TTL renewal.
- Contract tests: grant/revoke, idempotency, resource/wallet isolation, unauthorized mutation rejection.
- Next.js 16.5.1 / React 19.3.1 web pilot.
- Freighter wallet integration using SEP-53 challenge signatures.
- Random 256-bit challenge, origin/network/address binding, 5-minute expiry, atomic Redis GETDEL replay protection.
- Opaque server-side Redis session and HttpOnly/SameSite=Strict cookie.
- Fail-closed Soroban RPC entitlement lookup.
- Protected sample content endpoint repeats the on-chain check and disables caching.
- Issuer console prepares grant/revoke transactions, requires Freighter signature, and binds submission to a one-time prepared transaction hash.
- CI for Rust contract tests/Wasm build and web audit/typecheck/unit tests/production build.
- Technical spec, reviewer runbook, deployment/security guide.

## Verification evidence

- Web CI on commit `eabdfaa583f4625cfac85a7b1e5c63ed0310786b`: full dependency audit, TypeScript typecheck, SEP-53 unit tests, and Next production build all passed.
- Production dependency audit reported zero vulnerabilities on that run; later full dependency audit on the current contract-TTL code is in progress.
- Rust contract tests and Soroban Wasm build have not yet been confirmed green for the expanded authorization/TTL test suite. Current run: GitHub Actions workflow run [49567405277](https://github.com/kadmontech-hub/sod-semillas-stellar-review/actions/runs/49567405277), still in progress at checkpoint.
- No Testnet contract ID, deployment transaction, grant/revoke transaction, hosted preview URL, or browser E2E evidence exists yet.

## External prerequisites still required

1. Dedicated test-only issuer wallet generated/funded by the operator (secret remains in local wallet/CLI secure store).
2. Dedicated Upstash Redis instance and credentials.
3. Build and deploy contract to Testnet; record contract ID and deployment transaction.
4. Configure isolated preview/local environment variables and APP_ORIGIN.
5. Run Freighter E2E: deny → grant → allow → revoke → deny; capture transaction hashes and video.
6. Reproduce from clean checkout and finish reviewer evidence package.

## Next gate

Do not merge the draft PR or call the pilot complete until:
- Rust tests and Wasm build pass on the latest branch HEAD.
- Web CI passes on latest branch HEAD.
- A dedicated Testnet issuer and Redis are configured.
- Live Testnet wallet + Soroban end-to-end sequence is verified.
- Reviewer evidence package is captured.

## Decision record

- Implementer/owner: CTO (Ezequiel).
- Architecture: isolated pilot.
- Authentication: SEP-53 single-key proof; this does not prove a Stellar multisig threshold.
- Issuer model: one immutable admin in v1.
- Deployment: Testnet only, pending dedicated wallet and operator configuration.
