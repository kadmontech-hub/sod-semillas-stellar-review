"use client";

import { useEffect, useState } from "react";
import { getNetworkDetails, requestAccess, signMessage, signTransaction } from "@stellar/freighter-api";
import { Networks } from "@stellar/stellar-sdk";

type Access = { allowed: boolean; wallet: string; network: string; resource: string; contractId: string };
const short = (value: string) => value ? value.slice(0, 8) + "…" + value.slice(-6) : "";

export default function Home() {
  const [wallet, setWallet] = useState("");
  const [access, setAccess] = useState<Access | null>(null);
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("Conectá una wallet Stellar en Testnet para comenzar.");
  const [busy, setBusy] = useState(false);
  const [contractId, setContractId] = useState("");
  const isAdmin = Boolean(wallet && process.env.NEXT_PUBLIC_ISSUER_PUBLIC_KEY && wallet === process.env.NEXT_PUBLIC_ISSUER_PUBLIC_KEY);

  async function connect() {
    setBusy(true);
    try {
      const result = await requestAccess();
      if (result.error || !result.address) throw new Error(result.error?.message ?? "Wallet access was not granted.");
      const net = await getNetworkDetails();
      if (net.error || net.networkPassphrase !== Networks.TESTNET) throw new Error("Cambiá Freighter a Stellar Testnet antes de continuar.");
      setWallet(result.address);
      setStatus("Wallet conectada. Verificando control criptográfico de la cuenta…");
      const challengeRes = await fetch("/api/auth/challenge", { method: "POST", headers: {"content-type":"application/json"}, body: JSON.stringify({ address: result.address }) });
      const challenge = await challengeRes.json();
      if (!challengeRes.ok) throw new Error(challenge.error ?? "No se pudo crear el challenge.");
      const signed = await signMessage(challenge.message, { address: result.address, networkPassphrase: Networks.TESTNET });
      if (signed.error || !signed.signedMessage) throw new Error(signed.error?.message ?? "La wallet no firmó el challenge.");
      const verifyRes = await fetch("/api/auth/verify", { method: "POST", headers: {"content-type":"application/json"}, body: JSON.stringify({ address: result.address, challengeId: challenge.challengeId, signedMessage: signed.signedMessage }) });
      const verified = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verified.error ?? "Firma no válida.");
      setStatus("Wallet autenticada. Consultando entitlement en Stellar Testnet…");
      await refreshAccess();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Error de conexión.");
    } finally { setBusy(false); }
  }

  async function refreshAccess() {
    setContent("");
    const response = await fetch("/api/access", { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "No se pudo consultar el contrato.");
    setAccess(body);
    setContractId(body.contractId);
    if (body.allowed) {
      const contentResponse = await fetch("/api/content", { cache: "no-store" });
      const protectedContent = await contentResponse.json();
      if (!contentResponse.ok) throw new Error(protectedContent.error ?? "No se pudo servir el contenido protegido.");
      setContent(protectedContent.content);
      setStatus("ACCESS GRANTED — entitlement ACTIVE on-chain.");
    } else {
      setStatus("ACCESS DENIED — no active entitlement on-chain.");
    }
  }

  async function mutate(method: "grant" | "revoke") {
    setBusy(true);
    try {
      const network = await getNetworkDetails();
      if (network.error || network.networkPassphrase !== Networks.TESTNET) throw new Error("Issuer wallet must remain on Stellar Testnet.");
      const walletAddress = window.prompt("Wallet Stellar G... a modificar:");
      if (!walletAddress) return;
      const preparedRes = await fetch("/api/admin/prepare", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ method, wallet:walletAddress }) });
      const prepared = await preparedRes.json();
      if (!preparedRes.ok) throw new Error(prepared.error ?? "No se pudo preparar la operación.");
      const signed = await signTransaction(prepared.xdr, { networkPassphrase: Networks.TESTNET, address: wallet });
      if (signed.error || !signed.signedTxXdr) throw new Error(signed.error?.message ?? "Firma administrativa rechazada.");
      const submittedRes = await fetch("/api/admin/submit", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ signedXdr:signed.signedTxXdr, pendingId:prepared.pendingId }) });
      const submitted = await submittedRes.json();
      if (!submittedRes.ok) throw new Error(submitted.error ?? "No se pudo enviar la transacción.");
      setStatus(`${method.toUpperCase()} confirmado. TX: ${submitted.hash}`);
      await refreshAccess();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Error de operación."); }
    finally { setBusy(false); }
  }

  async function disconnect() {
    await fetch("/api/auth/logout", { method:"POST" });
    setWallet(""); setAccess(null); setContent(""); setStatus("Sesión cerrada.");
  }

  useEffect(() => { fetch("/api/config").then(r=>r.json()).then(v=>setContractId(v.contractId ?? "")); }, []);

  return <main className="shell">
    <header className="top"><div className="mark">SØD</div><div className="tag">STELLAR TESTNET · ISOLATED PILOT</div></header>
    <section className="hero"><div className="eyebrow">// WALLET-BOUND ENTITLEMENT PROOF</div><h1>Una Semilla.<br/>Un permiso verificable.</h1><p>Demostración aislada de acceso a una Semilla sintética. La wallet acredita el control de la cuenta y Soroban determina el permiso. Ninguna conexión con SØD Production o Staging.</p></section>
    <section className="grid">
      <article className="panel"><h2>01 / Wallet authentication</h2><p className="muted">Firmá un challenge único, limitado a esta aplicación y a Stellar Testnet. La clave privada permanece dentro de tu wallet.</p>
        {wallet ? <div className="address">{wallet}</div> : <div className="status">WALLET NOT CONNECTED</div>}
        <div className="actions">{!wallet ? <button className="button" disabled={busy} onClick={connect}>{busy?"CONECTANDO…":"CONECTAR FREIGHTER"}</button> : <><button className="button secondary" disabled={busy} onClick={()=>refreshAccess()}>REVALIDAR ACCESO</button><button className="button secondary" onClick={disconnect}>DESCONECTAR</button></>}</div>
        <div className={`status ${access?.allowed?"good":access?"bad":""}`}>{status}</div>
      </article>
      <article className="panel seed"><div><div className="symbol">Ø</div><div className="eyebrow">SAMPLE RESOURCE · {access?.resource ?? "genesis-seed-001"}</div><h3>El Umbral</h3><p className="muted">Semilla sintética de demostración. No representa una Genesis Semilla real, un NFT ni un derecho de propiedad.</p></div>
        {content ? <div className="status good">CONTENT UNLOCKED<br/><br/>{content}</div> : <div className="status bad">CONTENT LOCKED<br/><br/>El contenido sólo se sirve después de una consulta positiva al contrato Soroban.</div>}
      </article>
    </section>
    {isAdmin && <section className="panel" style={{marginTop:16}}><h2>02 / Issuer console</h2><p className="muted">Operaciones firmadas por la wallet issuer configurada. Cada cambio se envía a Stellar Testnet y requiere confirmación en Freighter.</p><div className="actions"><button className="button" disabled={busy} onClick={()=>mutate("grant")}>GRANT ACCESS</button><button className="button danger" disabled={busy} onClick={()=>mutate("revoke")}>REVOKE ACCESS</button></div></section>}
    <footer className="footer"><span>NETWORK: STELLAR TESTNET</span><span>CONTRACT: {short(contractId)}</span><span>NO MAINNET · NO REAL ASSETS · NO PROD DATA</span></footer>
  </main>;
}
