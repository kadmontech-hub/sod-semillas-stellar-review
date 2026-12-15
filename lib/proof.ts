import { createHash } from "node:crypto";
import { StrKey } from "@stellar/stellar-sdk";
import nacl from "tweetnacl";

export function sep53Digest(message: string): Uint8Array {
  return createHash("sha256")
    .update("Stellar Signed Message:\n", "utf8")
    .update(message, "utf8")
    .digest();
}

export function verifySep53Signature(address: string, message: string, signedMessage: string): boolean {
  try {
    const signature = Buffer.from(signedMessage, "base64");
    if (signature.length !== 64 || !StrKey.isValidEd25519PublicKey(address)) return false;
    const publicKey = StrKey.decodeEd25519PublicKey(address);
    return nacl.sign.detached.verify(sep53Digest(message), new Uint8Array(signature), new Uint8Array(publicKey));
  } catch {
    return false;
  }
}
