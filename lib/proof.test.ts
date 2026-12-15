import { describe, expect, it } from "vitest";
import { StrKey } from "@stellar/stellar-sdk";
import nacl from "tweetnacl";
import { sep53Digest, verifySep53Signature } from "./proof";

describe("SEP-53 wallet proof", () => {
  it("accepts a signature from the claimed Stellar account", () => {
    const wallet = nacl.sign.keyPair();
    const address = StrKey.encodeEd25519PublicKey(wallet.publicKey);
    const message = "SØD STELLAR WALLET PROOF v1\nnonce=unit-test";
    const signature = Buffer.from(nacl.sign.detached(sep53Digest(message), wallet.secretKey)).toString("base64");
    expect(verifySep53Signature(address, message, signature)).toBe(true);
  });

  it("rejects a signature from another account", () => {
    const signer = nacl.sign.keyPair();
    const claimed = nacl.sign.keyPair();
    const address = StrKey.encodeEd25519PublicKey(claimed.publicKey);
    const signature = Buffer.from(nacl.sign.detached(sep53Digest("challenge"), signer.secretKey)).toString("base64");
    expect(verifySep53Signature(address, "challenge", signature)).toBe(false);
  });

  it("rejects a signature for a modified challenge", () => {
    const wallet = nacl.sign.keyPair();
    const address = StrKey.encodeEd25519PublicKey(wallet.publicKey);
    const signature = Buffer.from(nacl.sign.detached(sep53Digest("original"), wallet.secretKey)).toString("base64");
    expect(verifySep53Signature(address, "modified", signature)).toBe(false);
  });

  it("rejects malformed signature encodings", () => {
    const wallet = nacl.sign.keyPair();
    const address = StrKey.encodeEd25519PublicKey(wallet.publicKey);
    expect(verifySep53Signature(address, "challenge", "not-a-signature")).toBe(false);
  });
});
