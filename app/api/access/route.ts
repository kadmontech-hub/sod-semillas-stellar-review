import { NextResponse } from "next/server";
import { getSessionAddress } from "@/lib/session";
import { readEntitlement } from "@/lib/stellar";
import { requiredEnv, RESOURCE_ID } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const wallet = await getSessionAddress();
    if (!wallet) return NextResponse.json({ error: "Wallet session required." }, { status: 401 });
    const allowed = await readEntitlement(wallet);
    return NextResponse.json({
      allowed,
      wallet,
      network: "TESTNET",
      resource: RESOURCE_ID,
      contractId: requiredEnv("STELLAR_CONTRACT_ID"),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Fail closed: never unlock content when the chain cannot be queried.
    return NextResponse.json({ error: error instanceof Error ? error.message : "Chain lookup failed; access denied." }, { status: 503 });
  }
}
