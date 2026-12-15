import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redis } from "./redis";
import { requiredEnv } from "./config";

const COOKIE = "sod_stellar_session";
const sessionTtl = () => Number(process.env.SESSION_TTL_SECONDS ?? 3600);

export async function createSession(address: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  await redis().set(`session:${token}`, { address, createdAt: Date.now() }, { ex: sessionTtl() });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: sessionTtl(),
  });
}

export async function getSessionAddress(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const record = await redis().get<{ address: string }>(`session:${token}`);
  return record?.address ?? null;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await redis().del(`session:${token}`);
  jar.delete(COOKIE);
}

export function issuerAddress(): string {
  return requiredEnv("STELLAR_ISSUER_PUBLIC_KEY");
}
