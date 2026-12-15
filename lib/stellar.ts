import {
  Address,
  Contract,
  Horizon,
  Networks,
  rpc,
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
  const server = stellarRpc();
  const result = await server.queryContract<boolean>(contractId, "has_access", {
    seed_id: RESOURCE_ID,
    wallet,
  });
  if (result.isReadCall !== true) throw new Error("Entitlement lookup unexpectedly was not read-only.");
  return Boolean(result.result);
}

export async function prepareIssuerMutation(
  method: "grant" | "revoke",
  wallet: string,
): Promise<string> {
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
  return prepared.toXDR();
}

export async function submitIssuerMutation(signedXdr: string): Promise<string> {
  const issuer = requiredEnv("STELLAR_ISSUER_PUBLIC_KEY");
  const tx = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
  if (tx.source !== issuer) throw new Error("Transaction source is not the configured issuer.");
  const result = await stellarRpc().sendTransaction(tx);
  if (result.status === "ERROR") throw new Error("Stellar RPC rejected the transaction.");
  if (!result.hash) throw new Error("Stellar RPC did not return a transaction hash.");
  const final = await stellarRpc().pollTransaction(result.hash, { attempts: 20 });
  if (final.status !== "SUCCESS") throw new Error(`Transaction did not confirm: ${final.status}`);
  return result.hash;
}
