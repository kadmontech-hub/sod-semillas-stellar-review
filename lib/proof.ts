import { createHash } from "node:crypto";
import { Keypair } from "@stellar/stellar-sdk";

export function sep53Digest(message: string): Buffer {
  return createHash("sha256")
    .update("Stellar Signed Message:\n", "utf8")
    .update(message, "utf8")
    .digest();
}

export function verifySep53Signature(address: string, message: string, signedMessage: string): boolean {
  try {
    const signature = Buffer.from(signedMessage, "base64");
    if (signature.length !== 64) return false;
    return Keypair.fromPublicKey(address).verify(sep53Digest(message), signature);
  } catch {
    return false;
  }
}
