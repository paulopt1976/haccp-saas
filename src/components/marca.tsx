import Image from "next/image";

/** Logótipo GestãoSST: símbolo + nome, para cabeçalhos. */
export function Marca({ sub, tamanho = 32 }: { sub?: string; tamanho?: number }) {
  return (
    <span className="marca">
      <Image src="/logo-simbolo.png" alt="" width={Math.round(tamanho * 0.87)} height={tamanho} priority unoptimized />
      <span className="marca-nome" style={{ fontSize: tamanho * 0.62 }}>gestao<b>sst</b></span>
      {sub && <span className="marca-sub">{sub}</span>}
    </span>
  );
}

/** Logótipo completo (com "SST & HACCP"), para ecrãs de entrada. */
export function LogoCompleto({ largura = 200 }: { largura?: number }) {
  return <Image src="/logo.png" alt="GestãoSST · SST & HACCP" width={largura} height={Math.round(largura * 554 / 640)} priority unoptimized className="logo-completo" />;
}
