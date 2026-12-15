import { NextResponse } from "next/server";
import { getSessionAddress, issuerAddress } from "@/lib/session";
import { submitIssuerMutation } from "@/lib/stellar";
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
    const { signedXdr, pendingId } = await request.json();
    if (typeof signedXdr !== "string" || signedXdr.length > 100_000 || typeof pendingId !== "string") {
      return NextResponse.json({ error: "Invalid signed transaction." }, { status: 400 });
    }
    // Consume the prepared operation atomically. Only its exact unsigned tx hash can be submitted.
    const pending = await redis().getdel<{ hash: string; issuer: string }>(`issuer-tx:${pendingId}`);
    if (!pending || pending.issuer !== sessionAddress) {
      return NextResponse.json({ error: "Prepared operation expired, unknown, or already consumed." }, { status: 401 });
    }
    const hash = await submitIssuerMutation(signedXdr, pending.hash);
    return NextResponse.json({ hash });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Transaction submission failed." }, { status: 502 });
  }
}
