# Reviewer Runbook — SØD Semillas Access

## 1. Prerequisites

- Node.js 22+
- Rust toolchain and Stellar CLI v30+
- Freighter wallet switched to Stellar Testnet
- Dedicated Testnet issuer wallet (never use a personal/production wallet)
- Dedicated Upstash Redis instance
- Deployed Testnet contract ID

## 2. Configure

Copy `.env.example` to `.env.local` and configure:
- `STELLAR_NETWORK=testnet`
- `STELLAR_RPC_URL=https://soroban-testnet.stellar.org`
- `STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org`
- `STELLAR_CONTRACT_ID`
- `STELLAR_ISSUER_PUBLIC_KEY`
- `NEXT_PUBLIC_ISSUER_PUBLIC_KEY` (same public key)
- `APP_ORIGIN=http://localhost:3000`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Never add the issuer secret seed to the repository or application environment. The issuer signs transactions interactively in Freighter.

## 3. Reproduce from a clean checkout

```bash
git clone https://github.com/kadmontech-hub/sod-semillas-stellar-review.git
cd sod-semillas-stellar-review
git checkout feat/stellar-pilot-foundation
npm install
npm run typecheck
npm test
npm run build
cargo test --manifest-path contracts/entitlement/Cargo.toml
stellar contract build --manifest-path contracts/entitlement/Cargo.toml
npm run dev
```

## 4. End-to-end demonstration

1. Connect an ungranted Testnet wallet and sign the displayed SEP-53 challenge.
2. Confirm access is denied and protected content is not returned by `/api/content`.
3. Connect the issuer wallet in Freighter.
4. Use the issuer console to grant `genesis-seed-001` to the reviewer wallet. Approve the transaction in Freighter.
5. Reconnect/revalidate as the reviewer wallet. Confirm the content endpoint serves the sample after an on-chain ACTIVE query.
6. Use the issuer console to revoke the reviewer wallet's access. Approve the transaction.
7. Revalidate the reviewer wallet. Confirm access denied and content endpoint returns 403.
8. Replay a previously consumed challenge. Confirm 401.
9. Attempt access during an RPC failure. Confirm fail-closed behavior.

## 5. Evidence to capture

- Repository commit SHA and green CI run URL.
- Soroban contract ID, deployment transaction hash and explorer link.
- Issuer public key (never its secret).
- Grant and revoke transaction hashes and explorer links.
- Browser video of wallet proof → deny → grant → allow → revoke → deny.
- Clean-checkout command output and Wasm SHA-256 checksum.

Do not represent a local unit test as a Testnet transaction. Do not claim a production deployment. All steps must be reproduced on Stellar Testnet.
