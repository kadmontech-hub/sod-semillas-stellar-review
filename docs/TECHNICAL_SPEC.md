# Technical Specification — SØD Semillas Access

Version: 1.0-draft  
Environment: isolated Stellar Testnet pilot  
Owner: Ezequiel Genovesi (CTO)

## 1. Goal and non-goals

Demonstrate a verifiable, wallet-bound entitlement to access one synthetic Semilla resource. A user proves control of a Stellar account, the application queries Soroban, and the sample resource is served only when the chain state is active.

**In scope:** issuer authorization, grant/revoke, entitlement lookup, wallet challenge with replay protection, web access gate, reproducible reviewer evidence.

**Out of scope:** SØD Production/Staging integration, real Genesis Semillas, NFT/token issuance, payments, transfers, user profiling, private content, and mainnet.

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

The contract stores a boolean under the composite key (resource ID, wallet address). Querying a missing key returns false.

## 5. Wallet proof and replay protection

The web tier must bind a wallet address to a fresh server challenge before querying access. Use Stellar's supported wallet signing method and verify the signature server-side against the exact challenge bytes and claimed public key.

Challenge requirements:
- cryptographically random nonce (minimum 256 bits);
- binds application origin, network identifier, wallet public key, issued-at and expiry;
- one-time challenge ID;
- short expiry (target 5 minutes);
- server-side atomic consume: a challenge may be accepted only once;
- reject expired, unknown, consumed, wrong-origin, wrong-network, malformed, or mismatched-wallet proofs;
- do not accept a public address returned by the browser as proof by itself.

Implementation must use a durable atomic one-time store in any deployed environment. A process-local map is acceptable only for local development and must be disabled in production. Prefer a standards-compliant Stellar Web Authentication flow (SEP-10) where compatible with the selected wallet and deployment model; document any deviation before review. Never invent signature verification or accept a client-side boolean as proof.

## 6. Web access decision

1. User connects a Stellar wallet on Testnet.
2. Server issues a one-time challenge.
3. Wallet signs the challenge using a supported Stellar signing method.
4. Server verifies signature, origin, network, expiry and one-time consumption.
5. Server returns a short-lived session bound to the verified public key.
6. Server queries the contract's `has_access(seed_id, wallet)` on Stellar Testnet.
7. Only an active chain result serves the synthetic sample content.
8. RPC errors, unknown contract IDs, wrong network, or invalid sessions deny access.

The browser must not decide entitlement state. The contract query is authoritative.

## 7. Security controls

- No private keys or secret seeds in source, logs, screenshots, CI artifacts, or browser storage.
- Admin actions require wallet authorization and must be visually distinct from user access.
- Read calls use a pinned Testnet RPC endpoint; verify network passphrase.
- Validate Stellar public key format and resource ID length.
- Rate-limit challenge creation and verification.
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
- [ ] Unit tests pass; Wasm builds reproducibly.

### Wallet proof
- [ ] Fresh nonce is unpredictable and expires.
- [ ] Valid wallet signature verifies server-side.
- [ ] Wrong key/signature is rejected.
- [ ] Replayed challenge is rejected, including concurrent submissions.
- [ ] Wrong origin/network and expired challenge are rejected.
- [ ] No private key enters the app.

### Web pilot
- [ ] Active wallet sees sample resource.
- [ ] Ungranted/revoked wallet is denied.
- [ ] RPC outage and wrong network fail closed.
- [ ] UI displays network, wallet short address, contract ID and decision evidence.

### Reviewer package
- [ ] Pinned commit SHA and clean-checkout instructions.
- [ ] Test logs and build artifact checksum.
- [ ] Testnet contract ID and explorer links for deployment/grant/revoke.
- [ ] Video showing grant → allow → revoke → deny.
- [ ] Independent reviewer can reproduce the flow.

## 9. Decisions requiring explicit review before Testnet deployment

- Exact Testnet protocol/SDK/CLI compatibility.
- Admin wallet generation and custody (test-only wallet).
- RPC provider and rate limits.
- Durable challenge/session store for hosted demo.
- Hosting target and any associated cost.
- Final content and brand approval for the demo Semilla.
