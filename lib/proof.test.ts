import { describe, expect, it } from "vitest";
import { Keypair } from "@stellar/stellar-sdk";
import { sep53Digest, verifySep53Signature } from "./proof";

describe("SEP-53 wallet proof", () => {
  it("accepts a signature from the claimed Stellar account", () => {
    const wallet = Keypair.random();
    const message = "SØD STELLAR WALLET PROOF v1\nnonce=unit-test";
    const signature = wallet.sign(sep53Digest(message)).toString("base64");
    expect(verifySep53Signature(wallet.publicKey(), message, signature)).toBe(true);
  });

  it("rejects a signature from another account", () => {
    const signer = Keypair.random();
    const claimed = Keypair.random();
    const message = "challenge";
    const signature = signer.sign(sep53Digest(message)).toString("base64");
    expect(verifySep53Signature(claimed.publicKey(), message, signature)).toBe(false);
  });

  it("rejects a signature for a modified challenge", () => {
    const wallet = Keypair.random();
    const signature = wallet.sign(sep53Digest("original")).toString("base64");
    expect(verifySep53Signature(wallet.publicKey(), "modified", signature)).toBe(false);
  });

  it("rejects malformed signature encodings", () => {
    const wallet = Keypair.random();
    expect(verifySep53Signature(wallet.publicKey(), "challenge", "not-a-signature")).toBe(false);
  });
});
