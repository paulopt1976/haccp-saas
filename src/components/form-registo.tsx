"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { juntar } from "@/lib/fila";

/**
 * Formulário de registo que continua a funcionar sem rede: se o envio falhar
 * por falta de ligação, o registo fica guardado no dispositivo e é enviado depois.
 */
export function FormRegisto({ acao, rid, tipo, className, style, children }: {
  acao: (f: FormData) => Promise<void>; rid: string; tipo: "temperatura" | "rececao" | "limpeza" | "nc";
  className?: string; style?: React.CSSProperties; children: React.ReactNode;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendente, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const offline = () => {
      juntar(rid, tipo, fd);
      form.reset();
      setMsg({ ok: true, t: "Sem ligação: registo guardado neste dispositivo. É enviado automaticamente quando a rede voltar." });
    };
    if (!navigator.onLine) return offline();
    start(async () => {
      try {
        await acao(fd);
        form.reset();
        setMsg(null);
        router.refresh();
      } catch (err) {
        if (!navigator.onLine || err instanceof TypeError) offline();
        else setMsg({ ok: false, t: "Não foi possível guardar. Verifique os dados e tente de novo." });
      }
    });
  }

  return (
    <>
      <form onSubmit={onSubmit} className={className} style={style} aria-busy={pendente}>
        {children}
      </form>
      {msg && <div className={`alert ${msg.ok ? "ok" : "bad"}`} role="status">{msg.t}</div>}
    </>
  );
}
