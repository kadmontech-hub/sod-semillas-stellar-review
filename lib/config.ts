import { Networks } from "@stellar/stellar-sdk";

export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const NETWORK_NAME = "TESTNET";
export const RESOURCE_ID = "genesis-seed-001";
export const RESOURCE_TITLE = "Semilla de demostración — El Umbral";
export const DEMO_CONTENT =
  "Esta es una Semilla sintética de demostración. El acceso se concede únicamente cuando la wallet autenticada tiene un entitlement ACTIVE en el contrato Soroban de Stellar Testnet.";

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function assertTestnet(): void {
  if ((process.env.STELLAR_NETWORK ?? "testnet") !== "testnet") {
    throw new Error("This pilot is hard-locked to Stellar Testnet.");
  }
}
