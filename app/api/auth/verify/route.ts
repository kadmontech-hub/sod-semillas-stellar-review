import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";
import { createSession } from "@/lib/session";
import { verifySep53Signature } from "@/lib/proof";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { address, challengeId, signedMessage } = await request.json();
    if (typeof address !== "string" || typeof challengeId !== "string" || typeof signedMessage !== "string") {
      return NextResponse.json({ error: "Malformed proof." }, { status: 400 });
    }
    // GETDEL is atomic: concurrent replays cannot consume the same challenge twice.
    const challenge = await redis().getdel<{ address: string; message: string; expiresAt: number }>(`challenge:${challengeId}`);
    if (!challenge || challenge.address !== address || challenge.expiresAt < Math.floor(Date.now() / 1000)) {
      return NextResponse.json({ error: "Challenge expired, unknown, or already consumed." }, { status: 401 });
    }
    if (!verifySep53Signature(address, challenge.message, signedMessage)) {
      return NextResponse.json({ error: "Wallet signature verification failed." }, { status: 401 });
    }
    await createSession(address);
    return NextResponse.json({ authenticated: true, address });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Verification unavailable." }, { status: 500 });
  }
}
