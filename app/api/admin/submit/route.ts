import { NextResponse } from "next/server";
import { getSessionAddress, issuerAddress } from "@/lib/session";
import { submitIssuerMutation } from "@/lib/stellar";
import { requiredEnv } from "@/lib/config";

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
    const { signedXdr } = await request.json();
    if (typeof signedXdr !== "string" || signedXdr.length > 100_000) {
      return NextResponse.json({ error: "Invalid signed transaction." }, { status: 400 });
    }
    const hash = await submitIssuerMutation(signedXdr);
    return NextResponse.json({ hash });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Transaction submission failed." }, { status: 502 });
  }
}
