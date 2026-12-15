import {
  Address,
  Contract,
  Horizon,
  Networks,
  rpc,
  StrKey,
  Transaction,
  TransactionBuilder,
  nativeToScVal,
} from "@stellar/stellar-sdk";
import { assertTestnet, requiredEnv, RESOURCE_ID } from "./config";

export function stellarRpc(): rpc.Server {
  assertTestnet();
  return new rpc.Server(process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org");
}

export function horizon(): Horizon.Server {
  assertTestnet();
  return new Horizon.Server(process.env.STELLAR_HORIZON_URL ?? "https://horizon-testnet.stellar.org");
}

export async function readEntitlement(wallet: string): Promise<boolean> {
  const contractId = requiredEnv("STELLAR_CONTRACT_ID");
  const result = await stellarRpc().queryContract<boolean>(contractId, "has_access", {
    seed_id: RESOURCE_ID,
    wallet,
  });
  if (result.isReadCall !== true) throw new Error("Entitlement lookup unexpectedly was not read-only.");
  return Boolean(result.result);
}

export async function prepareIssuerMutation(
  method: "grant" | "revoke",
  wallet: string,
): Promise<{ xdr: string; hash: string }> {
  const issuer = requiredEnv("STELLAR_ISSUER_PUBLIC_KEY");
  const contractId = requiredEnv("STELLAR_CONTRACT_ID");
  const account = await horizon().loadAccount(issuer);
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      contract.call(
        method,
        nativeToScVal(RESOURCE_ID, { type: "string" }),
        new Address(wallet).toScVal(),
      ),
    )
    .setTimeout(120)
    .build();
  const prepared = await stellarRpc().prepareTransaction(tx);
  return { xdr: prepared.toXdr(), hash: Buffer.from(prepared.hash().toBytes()).toString("hex") };
}

export async function submitIssuerMutation(signedXdr: string, expectedHash: string): Promise<string> {
  const issuer = requiredEnv("STELLAR_ISSUER_PUBLIC_KEY");
  const tx = TransactionBuilder.fromXdr(signedXdr, Networks.TESTNET);
  if (!(tx instanceof Transaction)) throw new Error("Fee-bump transactions are not accepted for issuer actions.");
  const envelope = tx.toEnvelope();
  if (envelope.type !== "envelopeTypeTx") throw new Error("Only standard v1 issuer transactions are accepted.");
  const source = envelope.v1.tx.sourceAccount;
  if (source.type !== "keyTypeEd25519") throw new Error("Only a direct issuer account may submit this transaction.");
  const sourceAddress = StrKey.encodeEd25519PublicKey(source.ed25519);
  if (sourceAddress !== issuer) throw new Error("Transaction source is not the configured issuer.");
  const signedHash = Buffer.from(tx.hash().toBytes()).toString("hex");
  if (signedHash !== expectedHash) throw new Error("Signed transaction differs from the prepared issuer operation.");
  const result = await stellarRpc().sendTransaction(tx);
  if (result.status === "ERROR") throw new Error("Stellar RPC rejected the transaction.");
  if (!result.hash) throw new Error("Stellar RPC did not return a transaction hash.");
  const final = await stellarRpc().pollTransaction(result.hash, { attempts: 20 });
  if (final.status !== "SUCCESS") throw new Error(`Transaction did not confirm: ${final.status}`);
  return result.hash;
}
