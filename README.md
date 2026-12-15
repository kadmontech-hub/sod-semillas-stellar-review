# SØD Semillas Access — Stellar Testnet Pilot

**Status: implementation foundation in progress.** This repository is isolated from SØD production and staging. It contains a Soroban entitlement contract and the technical specification for a wallet-bound access proof.

## Pilot boundary

- Network: Stellar Testnet only.
- Sample resource: `genesis-seed-001` (synthetic demo content; not a real Genesis Semilla, NFT, token, or customer record).
- Contract purpose: issuer-controlled grant/revoke and public entitlement lookup.
- Access model: wallet address + resource ID; no custody, asset issuance, payment, or transfer.
- Issuer: one administrator address fixed at contract initialization. Only that address may grant or revoke.
- Production SØD systems: not connected.

## Repository layout

- `contracts/entitlement`: Soroban Rust contract and unit tests.
- `docs/TECHNICAL_SPEC.md`: scope, policy, state model, security and acceptance criteria.
- `docs/REVIEW_RUNBOOK.md`: reproducible local/Testnet review checklist.
- `.github/workflows/contract-ci.yml`: contract test and build workflow.

## Local contract verification

Requirements: Rust toolchain compatible with the pinned Soroban SDK, and Stellar CLI for Wasm builds.

```bash
cargo test --manifest-path contracts/entitlement/Cargo.toml
stellar contract build --manifest-path contracts/entitlement/Cargo.toml
```

The build command and SDK major must be compatible with the target network protocol. Confirm the live Testnet protocol version before deployment.

## Current limitations

Wallet challenge issuance/verification, the browser pilot, Testnet deployment, and reviewer evidence are not complete merely because this foundation exists. They remain explicit acceptance gates. Never place secret seeds, private keys, or production credentials in this repository.

See [Technical Specification](docs/TECHNICAL_SPEC.md) and [Review Runbook](docs/REVIEW_RUNBOOK.md).
