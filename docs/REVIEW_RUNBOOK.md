# Reviewer Runbook — SØD Semillas Access

## 1. Prerequisites

- Node.js 22+
- Rust toolchain and Stellar CLI v30+
- Freighter wallet switched to Stellar Testnet
- Dedicated Testnet issuer wallet (never use a personal/production wallet)
- Dedicated Upstash Redis instance
- Deployed Testnet contract ID

## 2. Create a dedicated Testnet issuer

On the operator's own machine (not in GitHub or ChatGPT), generate and fund a dedicated test identity:

```bash
stellar keys generate sod-issuer --network testnet --fund
stellar keys address sod-issuer
```

The CLI stores the secret locally in its own key store. Do not export it, paste it into chat, commit it, or add it to GitHub/Vercel. Import the same test-only identity into Freighter using its local secure wallet flow if the browser issuer console will be used.

## 3. Build and deploy the contract

From the repository root:

```bash
rustup target add wasm32v1-none
stellar contract build --manifest-path contracts/entitlement/Cargo.toml
ISSUER_PUBLIC_KEY="$(stellar keys address sod-issuer)"
CONTRACT_ID="$(stellar contract deploy \
  --wasm target/wasm32v1-none/release/sod_entitlement.wasm \
  --source-account sod-issuer \
  --network testnet \
  --alias sod-entitlement \
  -- \
  --admin "$ISSUER_PUBLIC_KEY")"
printf 'Issuer: %s\nContract: %s\n' "$ISSUER_PUBLIC_KEY" "$CONTRACT_ID"
```

Deployment creates a new contract instance on Testnet and incurs Testnet fees only. Record the returned contract ID and deployment transaction details. Never substitute Mainnet.

## 4. Configure

Copy `.env.example` to `.env.local` and configure:
- `STELLAR_NETWORK=testnet`
- `STELLAR_RPC_URL=https://soroban-testnet.stellar.org`
- `STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org`
- `STELLAR_CONTRACT_ID` (the returned `C...` contract ID)
- `STELLAR_ISSUER_PUBLIC_KEY`
- `NEXT_PUBLIC_ISSUER_PUBLIC_KEY` (same public key)
- `APP_ORIGIN=http://localhost:3000`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Never add the issuer secret seed to the repository or application environment. The issuer signs transactions interactively in Freighter.

## 5. Reproduce from a clean checkout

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

## 6. End-to-end demonstration

1. Connect an ungranted Testnet wallet and sign the displayed SEP-53 challenge.
2. Confirm access is denied and protected content is not returned by `/api/content`.
3. Connect the issuer wallet in Freighter.
4. Use the issuer console to grant `genesis-seed-001` to the reviewer wallet. Approve the transaction in Freighter.
5. Reconnect/revalidate as the reviewer wallet. Confirm the content endpoint serves the sample after an on-chain ACTIVE query.
6. Use the issuer console to revoke the reviewer wallet's access. Approve the transaction.
7. Revalidate the reviewer wallet. Confirm access denied and content endpoint returns 403.
8. Replay a previously consumed challenge. Confirm 401.
9. Attempt access during an RPC failure. Confirm fail-closed behavior.

## 7. Evidence to capture

- Repository commit SHA and green CI run URL.
- Soroban contract ID, deployment transaction hash and explorer link.
- Issuer public key (never its secret).
- Grant and revoke transaction hashes and explorer links.
- Browser video of wallet proof → deny → grant → allow → revoke → deny.
- Clean-checkout command output and Wasm SHA-256 checksum.

Do not represent a local unit test as a Testnet transaction. Do not claim a production deployment. All steps must be reproduced on Stellar Testnet.
