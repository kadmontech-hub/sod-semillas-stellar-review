# SØD Semillas Access — Stellar Testnet Pilot

**Isolated technical pilot.** This repository is independent from SØD Production and Staging.

## Scope

- Stellar Testnet only (hard-locked in application configuration).
- Synthetic resource: `genesis-seed-001` / “El Umbral”.
- Soroban contract with issuer-only grant/revoke and public read.
- Freighter wallet authentication using a one-time, origin/network/address-bound challenge and SEP-53 signature verification.
- Opaque HttpOnly server session and atomic one-time challenge consumption using Upstash Redis.
- Web gate queries the actual Soroban contract and fails closed on RPC errors.
- Issuer console signs grant/revoke transactions in Freighter; no private keys are stored by the app.
- No SØD production/staging connection, no real Genesis Semilla, no NFT, no payments, no Mainnet.

## Repository

- `contracts/entitlement`: Soroban Rust contract and unit tests.
- `app/`: Next.js web pilot and API routes.
- `lib/`: wallet session, Redis, Stellar RPC and transaction helpers.
- `docs/TECHNICAL_SPEC.md`: product/security specification and acceptance criteria.
- `docs/REVIEW_RUNBOOK.md`: reviewer steps.
- `docs/DEPLOYMENT_AND_SECURITY.md`: isolated deployment requirements.

## Local setup

1. Install Node.js 22+, Rust, and Stellar CLI v30+.
2. Copy `.env.example` to `.env.local`.
3. Create a dedicated Upstash Redis database for this pilot and set its REST URL/token.
4. Generate a dedicated test-only issuer wallet. Set its public key in both `STELLAR_ISSUER_PUBLIC_KEY` and `NEXT_PUBLIC_ISSUER_PUBLIC_KEY`. Never store its secret seed in the repo.
5. Deploy the Soroban contract to Testnet using the issuer public key as constructor argument; set the resulting contract ID.
6. Set `APP_ORIGIN=http://localhost:3000`.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
cargo test --manifest-path contracts/entitlement/Cargo.toml
stellar contract build --manifest-path contracts/entitlement/Cargo.toml
```

## Required reviewer proof

- Wallet connects on Testnet and signs the fresh challenge.
- A consumed challenge cannot be replayed.
- Access is denied before grant, allowed after grant, and denied after revoke.
- The decision is read from Soroban RPC, not from client state.
- A different wallet/resource pair remains isolated.
- RPC failure, invalid signature, wrong network and expired session fail closed.
- Reviewer can reproduce the flow from a clean checkout.

## Current status

Contract unit tests passed on the initial implementation commit. The expanded contract authorization tests and web CI are now part of the branch. A passing CI run, Testnet deployment, live wallet end-to-end flow, and reviewer video remain required before declaring the pilot complete.

See [technical specification](docs/TECHNICAL_SPEC.md), [review runbook](docs/REVIEW_RUNBOOK.md), and [deployment/security guide](docs/DEPLOYMENT_AND_SECURITY.md).
