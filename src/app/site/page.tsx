import { ROOT_DOMAIN } from "@/lib/config";
import { PLANOS, INCLUIDO } from "./planos";
import { pedirAdesao, irParaArea } from "./actions";
import { Marca, LogoCompleto } from "@/components/marca";
import "./site.css";

type P = { searchParams: Promise<{ plano?: string; enviado?: string; erro?: string; area?: string; e?: string }> };

const ERROS: Record<string, string> = {
  "1": "Preencha nome, empresa e plano.",
  email: "O email não parece válido.",
  limite: "Recebemos vários pedidos deste endereço. Tente de novo daqui a 15 minutos.",
};

export default async function Site({ searchParams }: P) {
  const { plano, enviado, erro, area, e } = await searchParams;
  const escolhido = PLANOS.find((p) => p.id === plano)?.id ?? "grupo";
  return (
    <div className="site">
      <header className="s-top">
        <a href="/" className="s-logo"><Marca tamanho={40} /></a>
        <nav><a href="#planos">Planos</a><a href="#aderir">Aderir</a><a href="#entrar" className="s-area">Área de cliente</a></nav>
      </header>

      <section className="s-hero">
        <div>
          <h1>Os registos HACCP da cozinha, <em>sem papel.</em></h1>
          <p>Temperaturas, receção de mercadorias, limpezas e não conformidades registadas no tablet em segundos.
            Na inspeção, entrega o relatório em PDF.</p>
          <div className="s-cta">
            <a className="s-btn" href="#planos">Ver planos</a>
            <a className="s-btn s-sec" href="#aderir">Pedir adesão</a>
          </div>
        </div>
        <div className="s-hero-logo"><LogoCompleto largura={340} /></div>
      </section>

      <section id="planos" className="s-sec-bloco">
        <h2>Planos</h2>
        <p className="s-sub">Preço por mês, por empresa. Todos os planos incluem tudo; só muda o número de restaurantes.</p>
        <div className="s-planos">
          {PLANOS.map((p) => (
            <div key={p.id} className={`s-plano${"destaque" in p && p.destaque ? " s-dest" : ""}`}>
              {"destaque" in p && p.destaque && <span className="s-fita">Mais escolhido</span>}
              <h3>{p.nome}</h3>
              <div className="s-preco"><b>{p.preco} €</b><span>/mês</span></div>
              <div className="s-limite">{p.limite}</div>
              <p>{p.resumo}</p>
              <a className={`s-btn${"destaque" in p && p.destaque ? "" : " s-sec"}`} href={`/?plano=${p.id}#aderir`}>Escolher {p.nome}</a>
            </div>
          ))}
        </div>
        <p className="s-nota">Valores sem IVA. Sem fidelização: pode cancelar no fim de qualquer mês.</p>
      </section>

      <section className="s-sec-bloco">
        <h2>Incluído em todos os planos</h2>
        <ul className="s-inc">{INCLUIDO.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section id="aderir" className="s-sec-bloco">
        <h2>Pedir adesão</h2>
        {enviado ? (
          <div className="s-ok">Pedido recebido. Vamos contactá-lo em breve para criar a conta da sua empresa.</div>
        ) : (
          <form action={pedirAdesao} className="s-form">
            {erro && <div className="s-erro">{ERROS[erro] ?? ERROS["1"]}</div>}
            <fieldset className="s-escolha">
              <legend>Plano</legend>
              {PLANOS.map((p) => (
                <label key={p.id}><input type="radio" name="plano" value={p.id} defaultChecked={p.id === escolhido} required />
                  {p.nome} · {p.preco} €/mês <small>({p.limite.toLowerCase()})</small></label>
              ))}
            </fieldset>
            <label>Nome<input name="nome" required maxLength={120} autoComplete="name" /></label>
            <label>Empresa<input name="empresa" required maxLength={160} autoComplete="organization" /></label>
            <label>Email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
            <label>Telefone<input name="telefone" type="tel" maxLength={40} autoComplete="tel" /></label>
            <label>Quantos restaurantes?<input name="restaurantes" type="number" min={1} max={9999} /></label>
            <label className="s-larga">Mensagem (opcional)<textarea name="mensagem" rows={3} maxLength={2000} /></label>
            <input name="website" tabIndex={-1} autoComplete="off" className="s-armadilha" aria-hidden="true" />
            <button className="s-btn">Enviar pedido</button>
          </form>
        )}
      </section>

      <section id="entrar" className="s-sec-bloco s-entrar">
        <h2>Área de cliente</h2>
        <p className="s-sub">Já é cliente? Indique o endereço da sua empresa para entrar.</p>
        <form action={irParaArea} className="s-area-form">
          {area === "naoencontrada" && <div className="s-erro">Não encontrámos a empresa «{e}». Confirme o endereço que recebeu ao aderir.</div>}
          <div className="s-endereco">
            <input name="empresa" required placeholder="a-sua-empresa" autoComplete="organization" aria-label="Endereço da empresa" />
            <span>.{ROOT_DOMAIN}</span>
          </div>
          <button className="s-btn s-verde">Entrar</button>
        </form>
      </section>

      <footer className="s-rodape">© {new Date().getFullYear()} GestãoSST · {ROOT_DOMAIN}</footer>
    </div>
  );
}
