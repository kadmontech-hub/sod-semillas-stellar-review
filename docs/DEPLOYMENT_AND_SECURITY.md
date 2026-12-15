# Deployment & Security — Isolated Testnet Pilot

## Required environment

Configure these values only in the isolated preview deployment. Never reuse SØD production/staging credentials.

- `STELLAR_NETWORK=testnet` (the code rejects any other value)
- `STELLAR_RPC_URL=https://soroban-testnet.stellar.org`
- `STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org`
- `STELLAR_CONTRACT_ID`: deployed Soroban contract ID
- `STELLAR_ISSUER_PUBLIC_KEY`: public G... key for dedicated test-only issuer wallet
- `NEXT_PUBLIC_ISSUER_PUBLIC_KEY`: same public address, exposed only to render the issuer console; never a secret
- `APP_ORIGIN`: exact origin of the local or hosted preview
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`: dedicated Redis database for challenge/session state
- `CHALLENGE_TTL_SECONDS=300`
- `SESSION_TTL_SECONDS=3600`

Do not add private seeds to Vercel, GitHub, browser code, or this repository. The issuer wallet signs transactions interactively in Freighter. Use a dedicated test-only wallet.

## Security model

- Wallet authentication uses a random 256-bit challenge, address/origin/network binding, expiry, SEP-53 message signature verification, and atomic Redis GETDEL consumption.
- Sessions are random opaque tokens stored server-side in Redis and sent only in HttpOnly, SameSite=Strict cookies.
- Access is fail-closed: an RPC/configuration error never unlocks the sample.
- Issuer operations require a live session whose public key exactly matches the configured issuer; the signed transaction source is checked again before submission.
- The browser never decides whether access is active.
- The sample content is synthetic. No SØD production or staging systems are called.

## Before hosting

1. Provision a dedicated Redis instance and test issuer wallet.
2. Set the required environment variables on a separate preview project.
3. Deploy only to a preview URL after confirming no production project/domain is linked.
4. Verify wallet network is Testnet.
5. Confirm challenge replay, invalid signature, expired challenge, unauthorized issuer, RPC outage, grant, revoke, and independent-wallet isolation tests.
6. Record deployment ID, commit SHA, contract ID, and transaction hashes.

## Not performed by repository commits

A repository commit does not deploy a contract or web app. No Testnet contract ID, issuer key, Redis instance, hosted URL, or transaction hash is claimed by this change.
