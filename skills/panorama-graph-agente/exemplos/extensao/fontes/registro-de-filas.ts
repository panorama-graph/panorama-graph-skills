import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineSource } from "@panorama-graph/agent/sources";

/**
 * Fonte própria de exemplo: o export do registro de filas da Loja, onde cada time declara os tópicos e as filas que
 * os serviços dele publicam e consomem. Os dados sozinhos não dizem ao analista que "fila" é `kind: queue`, que o
 * nome já traz a versão nem que uma fila desativada não vale: isso vai no contexto.
 *
 * Opções: `file` (o export, relativo ao arquivo de configuração) e `baseUrl` (o registro, para a evidência).
 */

export interface Fila {
  nome: string;
  tipo: "topico" | "fila";
  versao: string | null;
  produtores: string[];
  consumidores: string[];
  situacao: "ativa" | "desativada";
}

export interface Registro {
  exportedAt: string;
  filas: Fila[];
}

export const CONTEXTO = `O export do registro de filas da Loja: cada time declara ali os tópicos e as filas do broker que os serviços dele publicam e consomem. O export é diário; uma declaração pode estar atrasada em relação ao código.

Campos de cada fila:
- nome: o nome lógico do canal, sem o prefixo do ambiente, já com a versão quando houver (pedidos.pedido-cancelado.v2). É o endereço da chave: topic:<nome>.
- tipo: topico (cada assinante recebe todas as mensagens) é Topic com kind topic; fila (cada mensagem vai para um consumidor só) é Topic com kind queue.
- versao: a versão que está no nome, ou null. Vai em version no Topic.
- produtores e consumidores: os serviços, pelo nome do componente no grafo.
- situacao: ativa ou desativada. Uma fila desativada não sustenta nenhum fato.

Fatos que esta fonte sustenta, para o componente em análise: PUBLISHES do componente para o tópico, quando ele está em produtores, e SUBSCRIBES, quando está em consumidores, no assunto eventos, junto com o que você viu no código. Proponha-os só quando o código também mostrar a publicação ou o consumo (a anotação do framework, o cliente do broker): o registro confirma o nome e a versão, e o código é a evidência. Uma declaração sem nada no código é lacuna ("declarado no registro, não encontrado no código"), e não fato.

Não deduza: a lista vazia de consumidores não quer dizer que ninguém consome, só que ninguém declarou; um serviço da lista que não é o componente em análise não é fato deste retrato; um nome que não casa com o grafo é lacuna, nunca um componente novo.

Evidência: a linha do código que publica ou consome. Use a URL que a consulta devolve em evidence só para o nome e a versão do tópico, quando o código usa uma constante sem o valor.`;

export function filasDoServico(registro: Registro, service: string): Fila[] {
  return registro.filas.filter((f) => f.situacao === "ativa" && (f.produtores.includes(service) || f.consumidores.includes(service)));
}

export default defineSource((options) => {
  const baseUrl = String(options.baseUrl ?? "https://filas.example.com").replace(/\/+$/, "");
  let registro: Registro | null = null;

  return {
    name: "registro-de-filas",
    description: "Registro de filas da Loja: os tópicos e as filas que cada serviço declara publicar e consumir",
    context: CONTEXTO,
    async init(ctx) {
      // O caminho das options é relativo à configuração (ctx.dir), e não à pasta onde o agente roda.
      const file = resolve(ctx.dir, String(options.file ?? "fontes/dados/filas.json"));
      registro = JSON.parse(await readFile(file, "utf8")) as Registro;
      ctx.log(`registro-de-filas: ${registro.filas.length} filas, export de ${registro.exportedAt}`);
    },
    queries: {
      filas_do_servico: {
        description: "Os tópicos e as filas ativos que um serviço declara publicar ou consumir. Use o nome do componente em análise.",
        parameters: { type: "object", properties: { service: { type: "string" } }, required: ["service"] },
        run: async ({ service }: { service: string }) => {
          if (!registro) throw new Error("O registro de filas não foi carregado");
          const filas = filasDoServico(registro, service);
          return {
            data: { exportedAt: registro.exportedAt, filas },
            evidence: `${baseUrl}/servicos/${encodeURIComponent(service)}`,
            context: filas.length ? undefined : `Nenhuma fila ativa declarada para ${service}: isso não prova que ele não publica nem consome.`,
          };
        },
      },
    },
  };
});
