import { NextResponse } from "next/server";
import { getSessionAddress } from "@/lib/session";
import { readEntitlement } from "@/lib/stellar";
import { DEMO_CONTENT, RESOURCE_ID } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const wallet = await getSessionAddress();
    if (!wallet) return NextResponse.json({ error: "Wallet session required." }, { status: 401 });
    const allowed = await readEntitlement(wallet);
    if (!allowed) return NextResponse.json({ error: "No active on-chain entitlement." }, { status: 403 });
    return NextResponse.json({ resource: RESOURCE_ID, content: DEMO_CONTENT }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ error: "Chain lookup failed; content remains locked." }, { status: 503 });
  }
}
