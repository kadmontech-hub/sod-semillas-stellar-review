import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({
    network: "TESTNET",
    contractId: process.env.STELLAR_CONTRACT_ID ?? "",
    resource: "genesis-seed-001",
  });
}
