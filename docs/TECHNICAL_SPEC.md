# Technical Specification — SØD Semillas Access

Version: 1.2  
Environment: isolated Stellar Testnet pilot  
Owner: Ezequiel Genovesi (CTO)

## 1. Goal and non-goals

Demonstrate a verifiable, wallet-bound entitlement to access one synthetic Semilla resource. A user proves control of a Stellar signing key, the application queries Soroban, and the sample resource is served only when the chain state is active.

**In scope:** issuer authorization, grant/revoke, entitlement lookup, SEP-53 wallet challenge with replay protection, web access gate, reproducible reviewer evidence.

**Out of scope:** SØD Production/Staging integration, real Genesis Semillas, NFT/token issuance, payments, transfers, user profiling, private content, and Mainnet.

## 2. Sample resource

- ID: `genesis-seed-001`
- Display name: `Semilla de demostración — El Umbral`
- Content: synthetic public demo text only.
- Resource is an application-level gated document, not an on-chain token or ownership claim.

## 3. Issuer policy

- The contract initializer receives one Stellar account address as `admin`.
- That address is the sole issuer/administrator for the pilot.
- `grant(seed_id, wallet)` and `revoke(seed_id, wallet)` require authorization from the configured admin address.
- The issuer cannot be changed after initialization in v1.
- No public self-grant, delegated issuer, multisig, recovery, expiry, or upgrade mechanism in v1.
- A grant is idempotent; revoke of an unknown entitlement leaves it inactive.
- The chain is authoritative for entitlement state. The web app must fail closed if RPC lookup fails.

## 4. Entitlement state model

Logical states:
- `UNGRANTED`: no persistent record; access denied.
- `ACTIVE`: persistent record is true; access allowed.
- `REVOKED`: persistent record is false; access denied.

Transitions:
- `UNGRANTED → ACTIVE`: issuer grant.
- `ACTIVE → ACTIVE`: repeated issuer grant (idempotent).
- `ACTIVE → REVOKED`: issuer revoke.
- `REVOKED → ACTIVE`: issuer grant.
- Any non-issuer mutation: rejected by Soroban authorization.

The contract stores a boolean under the composite key (resource ID, wallet address). Querying a missing key returns false. Persistent entitlement entries and the contract instance/code TTL are renewed toward the network maximum when accessed or mutated; this prevents an active pilot entitlement from silently expiring during ordinary use. Ledger TTL remains network-governed and must be monitored for any long-lived production design.

## 5. Wallet proof and replay protection

The implemented wallet proof uses Stellar SEP-53 (Sign and Verify Messages), not SEP-10. SEP-53 standardizes the prefix `Stellar Signed Message:\n`, SHA-256 hashing, and Ed25519 signature verification. The server verifies the signature against the claimed Stellar public key; it never trusts the browser-supplied address alone.

Challenge requirements and implementation:
- cryptographically random 256-bit nonce;
- binds exact application origin, `TESTNET`, wallet public key, expiry, and unique challenge ID;
- one-time challenge ID stored in dedicated Redis with expiry (default 300 seconds);
- server-side atomic `GETDEL` consumes challenge before signature acceptance, preventing replay/concurrent reuse;
- reject expired, unknown, consumed, wrong-origin, malformed, or mismatched-wallet proofs;
- challenge endpoint requires exact `Origin` match against `APP_ORIGIN`;
- signature verification follows SEP-53: SHA-256(prefix + UTF-8 message), then Ed25519 verify;
- successful proof creates a random opaque server-side session in Redis and an HttpOnly, SameSite=Strict cookie.

**Important limitation:** SEP-53 proves possession of the signing key corresponding to the address. It does not establish that the signer alone controls an account's full multisig threshold. The pilot is a single-key demonstration; multisig threshold verification is out of scope and must be added before any use case requiring full account-control assurance.

## 6. Web access decision

1. User connects Freighter and the client checks that the wallet reports the Testnet passphrase.
2. Server issues a one-time SEP-53 challenge.
3. Wallet signs the human-readable challenge.
4. Server verifies signature, origin, network binding, expiry and one-time consumption.
5. Server returns a short-lived session bound to the verified public key.
6. Server queries the contract's `has_access(seed_id, wallet)` on Stellar Testnet.
7. The protected content endpoint repeats the on-chain query and serves the synthetic sample only when active.
8. RPC errors, unknown contract IDs, wrong network, or invalid sessions deny access.

The browser must not decide entitlement state. The contract query is authoritative. Content responses are private and non-cacheable.

## 7. Security controls

- No private keys or secret seeds in source, logs, screenshots, CI artifacts, or browser storage.
- Admin actions require a live session for the configured issuer and wallet-signed transactions.
- Admin routes enforce same-origin requests.
- Prepared issuer operations are stored as one-time pending records; submission requires the signed transaction hash to match the exact prepared transaction and issuer source.
- Read calls use the Testnet RPC endpoint and Testnet passphrase.
- Validate Stellar public key format.
- Store challenge consumption atomically; prevent replay under concurrent requests.
- Use HTTPS for any deployed demo.
- Sanitize error responses; do not leak challenge internals or server configuration.
- Fail closed on RPC, signature, session, and configuration errors.
- Test unauthorized issuer operations and cross-wallet isolation.

## 8. Acceptance criteria

### Contract
- [ ] Only configured issuer can grant/revoke.
- [ ] Unknown wallet/resource returns false.
- [ ] Grant changes state to active.
- [ ] Repeated grant is idempotent.
- [ ] Revoke changes state to revoked.
- [ ] Revoke is idempotent.
- [ ] A different wallet/resource pair remains isolated.
- [ ] Unauthorized grant/revoke rejected.
- [ ] Storage TTL renewals are exercised by unit/integration tests.
- [ ] Unit tests pass; Wasm builds reproducibly.

### Wallet proof
- [ ] Fresh nonce is unpredictable and expires.
- [ ] Valid SEP-53 wallet signature verifies server-side.
- [ ] Wrong key/signature is rejected.
- [ ] Replayed challenge is rejected, including concurrent submissions.
- [ ] Wrong origin/network and expired challenge are rejected.
- [ ] No private key enters the app.

### Web pilot
- [ ] Active wallet receives protected sample content.
- [ ] Ungranted/revoked wallet is denied.
- [ ] RPC outage and wrong network fail closed.
- [ ] UI displays network, wallet address, contract ID and decision evidence.
- [ ] Issuer can grant/revoke using a wallet-signed Testnet transaction.

### Reviewer package
- [ ] Pinned commit SHA and clean-checkout instructions.
- [ ] Test logs and Wasm checksum.
- [ ] Testnet contract ID and explorer links for deployment/grant/revoke.
- [ ] Video showing grant → allow → revoke → deny.
- [ ] Independent reviewer can reproduce the flow.

## 9. Decisions required before hosted Testnet review

- Dedicated test issuer wallet generated and funded on Testnet.
- Contract deployed to Testnet with that issuer as constructor admin.
- Dedicated Upstash Redis instance configured.
- Isolated preview hosting target and exact APP_ORIGIN configured.
- Verify current Testnet protocol/CLI compatibility in CI.
- Final synthetic demo content and visual approval.
