"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EVENTO, lerFila, sincronizar } from "@/lib/fila";

/** Aviso de "sem rede" e de registos por enviar; regista o service worker e sincroniza a fila. */
export function EstadoRede({ uid, rid }: { uid: string; rid: string }) {
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [porEnviar, setPorEnviar] = useState(0);
  const [erros, setErros] = useState<string[]>([]);

  useEffect(() => {
    localStorage.setItem("haccp_utilizador", uid);
    const contar = () => setPorEnviar(lerFila().length);
    const enviar = async () => {
      const r = await sincronizar();
      contar();
      if (r.erros.length) setErros(r.erros);
      if (r.enviados) router.refresh();
    };
    const mudou = () => { setOnline(navigator.onLine); if (navigator.onLine) enviar(); };
    mudou(); contar();
    window.addEventListener("online", mudou);
    window.addEventListener("offline", mudou);
    window.addEventListener(EVENTO, contar);
    window.addEventListener("storage", contar);
    const t = setInterval(enviar, 30_000);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then(async () => {
        const sw = (await navigator.serviceWorker.ready).active;
        // Deixa as páginas de registo disponíveis sem rede, mesmo que ainda não tenham sido abertas.
        sw?.postMessage({ guardar: ["", "/temperaturas", "/rececao", "/limpezas", "/nc"].map((p) => `/r/${rid}${p}`) });
      }).catch(() => {});
    }
    return () => {
      window.removeEventListener("online", mudou);
      window.removeEventListener("offline", mudou);
      window.removeEventListener(EVENTO, contar);
      window.removeEventListener("storage", contar);
      clearInterval(t);
    };
  }, [uid, rid, router]);

  return (
    <>
      {!online && (
        <div className="alert warn" role="status">
          Sem ligação à internet. Pode continuar a registar: os registos ficam guardados neste dispositivo e são enviados quando a ligação voltar.
        </div>
      )}
      {online && porEnviar > 0 && (
        <div className="alert warn" role="status">
          {porEnviar} {porEnviar === 1 ? "registo à espera" : "registos à espera"} de envio.{" "}
          <button className="btn sm" onClick={async () => { const r = await sincronizar(); setPorEnviar(lerFila().length); if (r.erros.length) setErros(r.erros); if (r.enviados) router.refresh(); }}>Enviar agora</button>
        </div>
      )}
      {erros.length > 0 && (
        <div className="alert bad" role="alert">
          {erros.length} {erros.length === 1 ? "registo offline foi recusado" : "registos offline foram recusados"}: {erros.join("; ")}
        </div>
      )}
    </>
  );
}

/** No ecrã de entrada: apaga as páginas guardadas do utilizador anterior. */
export function LimparPaginasGuardadas() {
  useEffect(() => {
    localStorage.removeItem("haccp_utilizador");
    navigator.serviceWorker?.controller?.postMessage("limpar");
  }, []);
  return null;
}
