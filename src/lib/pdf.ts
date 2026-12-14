import "server-only";
import PDFDocument from "pdfkit";
import { TIPOS, NOMES, dados, type Periodo, type Tabela } from "./relatorios";
import { fmt } from "./dates";
import path from "node:path";
import fs from "node:fs";

// Larguras relativas das colunas de cada tabela.
const PESOS: Record<string, number[]> = {
  temperaturas: [1.3, 1.6, 1.1, 1, 0.9, 1, 1.2, 1.8],
  rececoes: [1.2, 1.3, 1.3, 0.9, 0.8, 0.8, 0.9, 0.9, 0.9, 0.8, 1.4, 1.1],
  limpezas: [1.2, 2.2, 0.9, 1.8, 0.8, 1.2],
  "nao-conformidades": [1.1, 1, 2.2, 1.8, 1.5, 0.7, 1, 1, 1.1],
};

const COR = "#142f4d"; // azul-marinho do logótipo
const CINZA = "#666";

export async function relatorioPDF(o: { cliente: string; restaurante: string; periodo: Periodo; rid: string }) {
  const tabelas: [string, Tabela][] = [];
  for (const t of TIPOS) tabelas.push([t, await dados(o.rid, t, o.periodo)]);

  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36, bufferPages: true,
    info: { Title: `Relatório HACCP ${o.restaurante} ${o.periodo.de} a ${o.periodo.ate}` } });
  const partes: Buffer[] = [];
  doc.on("data", (c: Buffer) => partes.push(c));
  const fim = new Promise<Buffer>((ok) => doc.on("end", () => ok(Buffer.concat(partes))));

  const L = doc.page.margins.left, W = doc.page.width - L - doc.page.margins.right;
  const baixo = () => doc.page.height - doc.page.margins.bottom - 14;

  // Capa / resumo
  const logo = path.join(process.cwd(), "public", "logo.png");
  if (fs.existsSync(logo)) doc.image(logo, L + W - 110, 30, { width: 110 });
  doc.fillColor(COR).font("Helvetica-Bold").fontSize(20).text("Relatório de autocontrolo HACCP", L, 40);
  doc.moveDown(0.3).fillColor("#000").font("Helvetica").fontSize(12)
    .text(`${o.cliente} · ${o.restaurante}`)
    .text(`Período: ${o.periodo.de.split("-").reverse().join("/")} a ${o.periodo.ate.split("-").reverse().join("/")}`)
    .fillColor(CINZA).fontSize(9).text(`Gerado em ${fmt(new Date())}`);
  doc.moveDown(1);

  const [, temp] = tabelas[0], [, rec] = tabelas[1], [, limp] = tabelas[2], [, nc] = tabelas[3];
  const conta = (t: Tabela, col: number, v: string) => t.linhas.filter((l) => l[col] === v).length;
  const resumo: [string, string][] = [
    ["Registos de temperatura", `${temp.linhas.length} (${conta(temp, 5, "Não conforme")} fora dos limites)`],
    ["Receções de mercadorias", `${rec.linhas.length} (${conta(rec, 9, "rejeitado")} rejeitadas)`],
    ["Limpezas registadas", `${limp.linhas.length} (${conta(limp, 4, "Não feita")} não feitas)`],
    ["Não conformidades", `${nc.linhas.length} (${conta(nc, 5, "Aberta")} ainda abertas)`],
  ];
  doc.fillColor("#000").font("Helvetica-Bold").fontSize(13).text("Resumo", L);
  doc.moveDown(0.3).fontSize(10);
  for (const [k, v] of resumo) {
    const y = doc.y;
    doc.font("Helvetica").text(k, L, y, { width: 200 });
    doc.font("Helvetica-Bold").text(v, L + 210, y);
  }

  for (const [tipo, t] of tabelas) {
    doc.addPage();
    doc.fillColor(COR).font("Helvetica-Bold").fontSize(14).text(NOMES[tipo as keyof typeof NOMES], L, doc.page.margins.top);
    doc.moveDown(0.4);
    if (!t.linhas.length) {
      doc.fillColor(CINZA).font("Helvetica").fontSize(10).text("Sem registos neste período.");
      continue;
    }
    const pesos = PESOS[tipo], soma = pesos.reduce((a, b) => a + b, 0);
    const larg = pesos.map((p) => (p / soma) * W);
    const pad = 3;
    const linha = (cel: (string | number)[], cab: boolean, zebra: boolean) => {
      doc.font(cab ? "Helvetica-Bold" : "Helvetica").fontSize(8);
      const txt = cel.map((c) => (typeof c === "number" ? String(c).replace(".", ",") : c));
      const h = Math.max(...txt.map((c, i) => doc.heightOfString(c || " ", { width: larg[i] - pad * 2 }))) + pad * 2;
      if (doc.y + h > baixo()) { doc.addPage(); doc.y = doc.page.margins.top; if (!cab) linha(t.colunas, true, false); }
      doc.font(cab ? "Helvetica-Bold" : "Helvetica").fontSize(8); // o cabeçalho repetido muda a fonte
      const y = doc.y;
      if (cab) doc.rect(L, y, W, h).fill(COR);
      else if (zebra) doc.rect(L, y, W, h).fill("#eef3f6");
      const mau = !cab && txt.some((c) => c === "Não conforme" || c === "rejeitado" || c === "Não feita" || c === "Aberta");
      let x = L;
      txt.forEach((c, i) => {
        doc.fillColor(cab ? "#fff" : mau && /^(Não conforme|rejeitado|Não feita|Aberta)$/.test(c) ? "#b42318" : "#000")
          .text(c, x + pad, y + pad, { width: larg[i] - pad * 2 });
        x += larg[i];
      });
      doc.x = L; doc.y = y + h;
    };
    linha(t.colunas, true, false);
    t.linhas.forEach((l, i) => linha(l, false, i % 2 === 1));
  }

  // Rodapé com numeração
  const n = doc.bufferedPageRange().count;
  for (let i = 0; i < n; i++) {
    doc.switchToPage(i);
    const mb = doc.page.margins.bottom;
    doc.page.margins.bottom = 0; // escrever no rodapé sem criar páginas novas
    const y = doc.page.height - mb + 10;
    doc.fillColor(CINZA).font("Helvetica").fontSize(8)
      .text(`${o.restaurante} · ${o.periodo.de} a ${o.periodo.ate}`, L, y, { width: W / 2, lineBreak: false })
      .text(`Página ${i + 1} de ${n}`, L + W / 2, y, { width: W / 2, align: "right", lineBreak: false });
    doc.page.margins.bottom = mb;
  }
  doc.end();
  return fim;
}
