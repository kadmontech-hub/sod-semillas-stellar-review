import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { StrKey } from "@stellar/stellar-sdk";
import { redis } from "@/lib/redis";
import { requiredEnv } from "@/lib/config";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { address } = await request.json();
    if (typeof address !== "string" || !StrKey.isValidEd25519PublicKey(address)) {
      return NextResponse.json({ error: "Invalid Stellar public key." }, { status: 400 });
    }
    const origin = new URL(requiredEnv("APP_ORIGIN")).origin;
    const requestOrigin = request.headers.get("origin");
    if (!requestOrigin || new URL(requestOrigin).origin !== origin) {
      return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
    }
    const challengeId = randomBytes(24).toString("base64url");
    const nonce = randomBytes(32).toString("hex");
    const expiresAt = Math.floor(Date.now() / 1000) + Number(process.env.CHALLENGE_TTL_SECONDS ?? 300);
    const message = [
      "SØD STELLAR WALLET PROOF v1",
      `origin=${origin}`,
      "network=TESTNET",
      `address=${address}`,
      `nonce=${nonce}`,
      `expires_at=${expiresAt}`,
      `challenge_id=${challengeId}`,
    ].join("\n");
    const stored = await redis().set(`challenge:${challengeId}`, { address, message, expiresAt }, {
      ex: Number(process.env.CHALLENGE_TTL_SECONDS ?? 300),
      nx: true,
    });
    if (stored !== "OK") return NextResponse.json({ error: "Could not reserve challenge." }, { status: 503 });
    return NextResponse.json({ challengeId, message, expiresAt });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Challenge unavailable." }, { status: 500 });
  }
}
