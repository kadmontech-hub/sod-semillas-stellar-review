import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SØD Semillas — Stellar Testnet Pilot",
  description: "Isolated wallet-bound access demonstration on Stellar Testnet.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
