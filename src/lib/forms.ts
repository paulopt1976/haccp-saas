/** Leitura segura de campos de formulário. */
export function txt(f: FormData, k: string, max = 300) {
  const v = String(f.get(k) ?? "").trim();
  return v.slice(0, max);
}
export function obrigatorio(f: FormData, k: string, max = 300) {
  const v = txt(f, k, max);
  if (!v) throw new Error(`Campo obrigatório: ${k}`);
  return v;
}
export function num(f: FormData, k: string) {
  const v = txt(f, k).replace(",", ".");
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`Número inválido: ${k}`);
  return n;
}
export function dataISO(f: FormData, k: string) {
  const v = txt(f, k);
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error(`Data inválida: ${k}`);
  return v;
}
