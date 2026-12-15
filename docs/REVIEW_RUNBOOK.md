# Reviewer Runbook

## Local verification

1. Clone the repository and checkout the recorded commit.
2. Confirm Rust and Stellar CLI versions.
3. Run contract tests:

```bash
cargo test --manifest-path contracts/entitlement/Cargo.toml
```

4. Build the Soroban contract:

```bash
stellar contract build --manifest-path contracts/entitlement/Cargo.toml
```

5. Record tool versions, commit SHA, test output, and Wasm SHA-256.

## Testnet deployment (not yet performed)

Do not deploy until the Testnet protocol compatibility, wallet custody, RPC endpoint, and deployment checklist are approved. Use a dedicated test-only issuer key held outside the repository and CI logs. Never reuse SØD or personal production wallets.

After deployment, record:
- network: Stellar Testnet;
- contract ID;
- deployment transaction hash and explorer URL;
- issuer public key (public address only);
- Wasm hash and source commit SHA.

## Demonstration sequence

1. Query `genesis-seed-001` for an ungranted wallet → denied.
2. Issuer grants access to the demo wallet → record transaction.
3. Re-query contract and open sample content → allowed.
4. Issuer revokes access → record transaction.
5. Re-query and refresh the page → denied.
6. Attempt replay of a consumed wallet challenge → rejected.

## Evidence integrity

Keep original command output and explorer URLs. Do not label a local mock or unit test as a Testnet transaction. Do not label a deployment as an end-to-end validated flow until the browser, wallet signature, contract query, and access decision have all been exercised.
