export const PLANOS = [
  { id: "essencial", nome: "Essencial", preco: 25, limite: "1 restaurante", max: 1,
    resumo: "Para um restaurante que quer deixar o papel de vez." },
  { id: "grupo", nome: "Grupo", preco: 35, limite: "Até 5 restaurantes", max: 5, destaque: true,
    resumo: "Para quem tem várias casas e quer tudo num só sítio." },
  { id: "ilimitado", nome: "Ilimitado", preco: 50, limite: "Restaurantes ilimitados", max: null,
    resumo: "Para grupos e cadeias, sem contar estabelecimentos." },
] as const;

export const INCLUIDO = [
  "Temperaturas de frio com alertas fora do limite",
  "Receção de mercadorias com decisão e lote",
  "Plano de limpeza diário e semanal",
  "Não conformidades com ação corretiva",
  "Relatório PDF e exportação para Excel",
  "PIN da equipa no tablet da cozinha",
  "Funciona sem internet e sincroniza depois",
  "Cópias de segurança diárias",
];
