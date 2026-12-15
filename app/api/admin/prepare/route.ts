import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionAddress, issuerAddress } from "@/lib/session";
import { prepareIssuerMutation } from "@/lib/stellar";
import { StrKey } from "@stellar/stellar-sdk";
import { requiredEnv } from "@/lib/config";
import { redis } from "@/lib/redis";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).origin !== new URL(requiredEnv("APP_ORIGIN")).origin) {
      return NextResponse.json({ error: "Origin mismatch." }, { status: 403 });
    }
    const sessionAddress = await getSessionAddress();
    if (!sessionAddress || sessionAddress !== issuerAddress()) {
      return NextResponse.json({ error: "Issuer session required." }, { status: 403 });
    }
    const { method, wallet } = await request.json();
    if (method !== "grant" && method !== "revoke") return NextResponse.json({ error: "Unsupported issuer action." }, { status: 400 });
    if (typeof wallet !== "string" || !StrKey.isValidEd25519PublicKey(wallet)) return NextResponse.json({ error: "Invalid target wallet." }, { status: 400 });
    const prepared = await prepareIssuerMutation(method, wallet);
    const pendingId = randomBytes(24).toString("base64url");
    const stored = await redis().set(`issuer-tx:${pendingId}`, {
      hash: prepared.hash,
      issuer: sessionAddress,
      method,
      wallet,
    }, { ex: 120, nx: true });
    if (stored !== "OK") return NextResponse.json({ error: "Could not reserve prepared transaction." }, { status: 503 });
    return NextResponse.json({ xdr: prepared.xdr, pendingId });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not prepare issuer transaction." }, { status: 500 });
  }
}
