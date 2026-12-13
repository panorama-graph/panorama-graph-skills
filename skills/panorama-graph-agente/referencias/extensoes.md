# Estender o panorama-agent

O agente é genérico: nenhum código dele conhece uma organização. O que a organização sabe entra por cinco pontos, todos declarados no `panorama-agent.config.json`: `instructions`, `context`, `sources`, `mcpServers` e `llm`. Nenhum deles muda o código do agente.

Antes de escrever uma extensão, veja o que falhou na revisão de uma execução ([execucao.md](execucao.md#revisar)). Uma extensão sem um erro ou uma lacuna que ela resolve só pesa no prompt.

| O que falta | Ponto | Pesa em toda chamada? |
|---|---|---|
| Uma regra curta | `instructions` | Sim |
| Como ler o código da organização | `context` com `load: always` | Sim |
| Uma referência longa, ou que vale para parte dos componentes | `context` com `load: on-demand` | Só o título e a descrição |
| Dados de um sistema da organização | Fonte própria (`sources`) | O contexto da fonte, sim; os dados, só quando consultados |
| Um sistema com servidor MCP | `mcpServers` | As instruções do servidor e a lista de ferramentas |
| Um provedor de LLM sem protocolo suportado | `llm.provider: module` | Não |

## O repositório de extensão

Uma organização mantém as extensões num repositório próprio, um projeto Node comum:

```
panorama-agent-extension/
├─ package.json                 "@panorama-graph/agent" e os pacotes das fontes
├─ pnpm-lock.yaml               a versão do agente fica aqui
├─ pnpm-workspace.yaml          allowBuilds: esbuild (o tsx carrega as fontes em TypeScript)
├─ panorama-agent.config.json
├─ .env.example                 os nomes das variáveis, sem valores
├─ contexto/
└─ fontes/
```

```sh
pnpm install
pnpm exec panorama-agent check
pnpm exec panorama-agent analyze --component checkout-api
```

O exemplo completo está em [../exemplos/extensao/](../exemplos/extensao/). O `.env`, com os segredos, fica fora do git.

## Contexto da organização

O contexto é o que só quem é de dentro sabe e que muda a leitura do código:

- o framework corporativo: como ele declara um cliente HTTP, um tópico, o nome do componente;
- as bibliotecas que são plataforma, e não dependência de negócio;
- as siglas dos sistemas legados;
- as regras de um tipo de repositório.

```json
"context": [
  { "path": "contexto/framework-corporativo.md" },
  { "path": "contexto/referencias", "load": "on-demand" },
  { "path": "contexto/frontends.md", "load": "on-demand", "description": "Como ler os microfrontends" }
]
```

- **`path`** é um arquivo ou uma pasta (todos os `.md` dela), relativo à configuração.
- **`load: "always"`** (o padrão) põe o documento inteiro no prompt. O `check` avisa quando o total passa de 40 mil caracteres.
- **`load: "on-demand"`** mostra ao analista só o título e a descrição. Ele lê o documento com `context_read` quando o assunto aparece. A `description` é obrigatória, porque é por ela que o analista decide ler: diga **quando** ler, e não só o que tem.
- O cabeçalho YAML do arquivo pode dar `title`, `description` e `load`. O que a configuração diz vale sobre ele. Sem `title`, vale o primeiro título do documento.

### Como escrever

- **Diga onde o fato está no código e em que relação ele vira.** Por exemplo: "um cliente HTTP é uma interface com `@LojaClient(service = ...)`: o alvo é o `service`, e cada método anotado é um endpoint (`CALLS`)".
- **Diga o que fazer quando não resolve.** Por exemplo: "`service` com placeholder sem valor no `application.yml` é lacuna".
- **Diga o que não contar.** Por exemplo: "as bibliotecas `com.example.loja.base:*` são o framework: dependência, nunca componente consumido".
- **Nunca afirme um fato do grafo.** "O checkout é do time de Pagamentos" não é contexto: é um fato, e vem de uma fonte com evidência.
- **Nunca mande deduzir.** "Se não achar, use o nome do repositório" faz o analista inventar.
- **Não repita a skill de ingestão.** O que vale para qualquer organização (como ler um `pom.xml`, um `package.json`) já está nela.

## Fontes próprias

Uma fonte dá ao analista dados que não estão no código nem no grafo: um catálogo de serviços, uma CMDB, uma planilha, um export do APM, o registro de filas. Ela entrega:

- **os dados**, por consultas com argumentos, que o analista chama com `source_query`;
- **o contexto**, obrigatório, que diz como processar esses dados.

```ts
import { defineSource } from "@panorama-graph/agent/sources";

export default defineSource((options) => ({
  name: "registro-de-filas",                    // minúsculas, dígitos e hífen
  description: "Uma linha: o que a fonte é",
  context: "Como processar os dados (veja abaixo)",
  async init(ctx) { /* abrir conexão, ler arquivo: uma vez por execução */ },
  async close() { /* no fim da execução */ },
  queries: {
    filas_do_servico: {                         // minúsculas, dígitos e _
      description: "O que a consulta devolve e quando usá-la",
      parameters: { type: "object", properties: { service: { type: "string" } }, required: ["service"] },
      run: async ({ service }, ctx) => ({
        data: { /* JSON */ },
        evidence: "https://filas.example.com/services/...",   // onde o analista aponta a evidência
        context: "Opcional: o que vale para este resultado",
      }),
    },
  },
}));
```

Na configuração: `{ "module": "fontes/registro-de-filas.ts", "options": { … } }`.

### O `ctx` de cada chamada

| Campo | O que é |
|---|---|
| `component` | O componente em análise, ou `null` |
| `options` | As `options` da configuração, como estão no arquivo: aqui `${VAR}` não é trocado |
| `dir` | A pasta da configuração. Resolva por ela os caminhos das `options`, e não pela pasta onde o agente roda |
| `env` | As variáveis de ambiente: os segredos da fonte vêm daqui, pelo nome (ponha o nome da variável nas `options`, e não o valor) |
| `signal` | Cancelamento da execução |
| `log(msg)` | Uma linha no log da execução |

`run` pode devolver só os dados, em vez de `{ data, evidence, context }`. Um erro lançado volta ao analista com a mensagem: escreva-a para ele ("o serviço x não está no registro"), e não um stack trace.

### O contexto da fonte

O contexto vai inteiro para o prompt de todos os analistas. Escreva-o para quem nunca viu a fonte:

1. **O que a fonte é:** quem a mantém, de onde vem e o quanto está em dia (um export semanal, um registro que os times atualizam).
2. **O que cada campo significa,** com os valores possíveis.
3. **Que fatos ela sustenta, e em que assunto da skill de ingestão cada um entra.** Por exemplo: "`produtor` é o serviço que publica: `PUBLISHES` do componente para o tópico, no assunto `eventos`". Não diga com que fonte: a fonte e o escopo são do programa (`agent-code-analysis` e o componente em análise).
4. **O que não deduzir.** Por exemplo: "a ausência de um consumidor não quer dizer que ninguém consome"; "um serviço que não casa com o grafo é lacuna, nunca um componente novo".
5. **Como montar a evidência:** a URL do registro que a consulta devolve em `evidence`.

Quando o código também mostra o fato, o analista prefere a linha do código como evidência. Diga isso no contexto.

### O que uma fonte não é

- **Não é um adaptador.** O analista propõe só no escopo do próprio componente. Um fato que deve aparecer com a fonte que o mantém, ou que cobre a organização inteira, vai para um adaptador dessa fonte (skill `panorama-graph-adaptador`). Exemplos: os donos de todos os serviços, os ambientes, as rotas.
- **Não escreve.** Nenhuma consulta altera o sistema de origem.
- **Não guarda segredo no código.** Tokens vêm de `ctx.env`, e URLs com credencial nunca vão em `evidence`.

### Testar uma fonte

1. `panorama-agent check` carrega a fonte, roda `init` e lista as consultas.
2. Chame as consultas sem LLM, num teste do repositório de extensão: importe o módulo, monte um `ctx` e confira os dados e a evidência.
3. Analise um componente que a fonte cobre e leia, no `trace.jsonl`, as chamadas a `source_query` e o que o analista propôs com elas.

## MCPs

O MCP do grafo entra sempre, com o nome `panorama`. Os demais vêm de `mcpServers`, por HTTP ou por stdio:

```json
"mcpServers": {
  "wiki": { "url": "https://wiki-mcp.example.com/mcp", "headers": { "authorization": "Bearer ${WIKI_MCP_TOKEN}" } },
  "cluster": { "command": "kubernetes-mcp", "args": ["--read-only"], "env": { "KUBECONFIG": "${KUBECONFIG}" }, "tools": ["pods_list", "resources_get"] }
}
```

- Cada servidor tem `url` (com `headers`) ou `command` (com `args` e `env`), nunca os dois.
- Cada ferramenta aparece para o analista como `<servidor>__<ferramenta>`, e as instruções do servidor vão para o prompt.
- Sem `tools`, só as ferramentas que o servidor marca como de leitura (`readOnlyHint`) são liberadas. O `check` lista as bloqueadas.
- `tools` libera pelo nome. Liste só ferramentas de leitura: o agente lê fontes, e não as altera.
- `${VAR}` é trocado pela variável de ambiente.
- Um `panorama` na configuração substitui o padrão, por exemplo para restringir as ferramentas do grafo.

Prefira uma fonte própria a um MCP quando os dados precisam de contexto para virar fato. As instruções de um MCP genérico não dizem ao analista que fatos do grafo ele sustenta.

## Cliente de LLM próprio

Para um provedor sem API de Chat Completions nem da Anthropic (Amazon Bedrock, um gateway com protocolo próprio), use `provider: "module"`:

```json
"llm": { "provider": "module", "module": "llm/bedrock.ts", "model": "modelo-no-provedor", "options": { "region": "us-east-1" } }
```

O módulo exporta como `default` um `ChatClient`, ou uma função que recebe as `options` e o devolve:

```ts
import type { ChatClient, ChatInput, ChatResult } from "@panorama-graph/agent/llm";

export default function (options: { region: string }): ChatClient {
  return {
    async call(input: ChatInput): Promise<ChatResult> {
      // input.model, input.messages e input.tools vêm no formato de Chat Completions
      // (mensagens system, user, assistant com tool_calls, tool com tool_call_id).
      return {
        content: "",                // o texto da resposta
        toolCalls: [],              // [{ id, name, arguments }], com arguments em JSON (texto)
        finishReason: "stop",
        promptTokens: 0,
        completionTokens: 0,
        costUsd: null,              // nulo quando o provedor não informa
      };
    },
  };
}
```

- Converta as mensagens e as ferramentas para o protocolo do provedor, e a resposta de volta.
- Devolva os tokens que o provedor informa: é por eles que a compactação calibra a janela.
- Repita as falhas transitórias (429, 5xx) dentro do cliente.
- Não leia variáveis de outro provedor nem fixe parâmetros que só ele aceita: o que for configurável vem de `options`, que aceita `${VAR}`.
