# Configuração do panorama-agent

## Onde roda

| Precisa de | Como roda |
|---|---|
| Só o código e o grafo | Em qualquer pasta, com o `.env`. Os grupos do GitLab vão em `--group` |
| Contexto, instruções, MCPs, uma fonte sem pacotes | Numa pasta com `panorama-agent.config.json`, lido por padrão (`--config` troca) |
| Fontes que usam pacotes do npm ou os tipos do agente | Num repositório da organização com `package.json`, que tem `@panorama-graph/agent` como dependência |

O repositório de extensão é o jeito recomendado para uma organização:

- a versão do agente fica no lockfile;
- o contexto e as fontes ficam versionados;
- o `run.json` de cada execução guarda o commit desse repositório (`configRepo`), com o aviso de mudanças não commitadas. É por ele que se sabe com que contexto a análise rodou.

O exemplo está em [../exemplos/extensao/](../exemplos/extensao/).

Numa pasta sem `package.json`, uma fonte em TypeScript também funciona, desde que não importe pacotes nem o agente. Ela exporta o objeto (ou a função) direto, sem `defineSource`.

## Variáveis

Vêm do ambiente ou do `.env` da pasta onde o agente roda.

| Variável | O que é |
|---|---|
| `LLM_PROVIDER` | `openai-compatible` (padrão), `anthropic` ou `module` |
| `LLM_MODEL` | O modelo, como o provedor o nomeia (obrigatória) |
| `LLM_BASE_URL` | O endereço da API, obrigatório no `openai-compatible`: a base (`https://api.openai.com/v1`), à qual o agente acrescenta `/chat/completions`, ou a URL completa, terminada em `/chat/completions`, usada como está, com a query ([Azure](#azure-openai)) |
| `LLM_API_KEY` | A chave do provedor, quando ele pede, enviada como `Authorization: Bearer`. No `anthropic`, também serve a `ANTHROPIC_API_KEY`. Um provedor que pede outro cabeçalho, como a Azure (`api-key`), recebe a chave por `llm.headers` |
| `LLM_MODULE` | No `module`, o módulo do cliente |
| `LLM_EFFORT` | No `anthropic`, o esforço de raciocínio (`low` a `max`) |
| `LLM_CONTEXT_WINDOW` | A janela do modelo, em tokens (padrão 200000). Define quando compactar |
| `LLM_COMPACTION_MODEL` | O modelo do compactador (padrão: o mesmo) |
| `LLM_MAX_TOKENS`, `LLM_TEMPERATURE` | Tokens de saída por chamada (padrão 16000) e a temperatura, só quando o modelo a aceita |
| `GRAPH_API_URL`, `GRAPH_TOKEN` | A API do grafo (o MCP fica em `<url>/mcp`) e o token, quando a instância exige |
| `GITLAB_URL`, `GITLAB_TOKEN` | O GitLab e um token só de leitura (`read_api` e `read_repository`) |

As variáveis `LLM_*` valem sobre o bloco `llm` da configuração. Sem `GITLAB_URL` e `GITLAB_TOKEN`, os analistas seguem sem ler código: só serve para testar a configuração.

## Campos

O `panorama-agent.config.json`. Todo caminho é relativo ao próprio arquivo.

| Campo | O que é |
|---|---|
| `gitlabGroups` | Onde procurar, pelo nome, o projeto de um componente cujo repositório o grafo não informa (`--group` troca) |
| `instructions` | Instruções curtas para os analistas: convenções, onde fica a configuração, o que ignorar |
| `context` | Documentos de contexto ([extensoes.md](extensoes.md#contexto-da-organização)) |
| `llm` | O provedor de LLM (abaixo) |
| `sources` | As fontes próprias: `{ "module": "fontes/x.ts", "options": { … } }` ([extensoes.md](extensoes.md#fontes-próprias)) |
| `skills` | `paths` (padrão: `./skills`, `~/.agents/skills`, `~/.claude/skills`) e `include` (padrão: `panorama-graph-ingestao` e `panorama-graph-modelo`) |
| `mcpServers` | Os MCPs ([extensoes.md](extensoes.md#mcps)) |
| `concurrency` | Componentes analisados ao mesmo tempo (padrão 3) |
| `maxIterations` | Passos de cada analista (padrão 80) antes de ter que concluir |
| `compaction` | `triggerPercent` (75), `maxMessages` (120) e `retainRecent` (12) |
| `workdir` | Onde ficam as execuções e os snapshots de código (padrão `.panorama-agent`) |

`include` diz quais skills os analistas leem. Não acrescente esta skill nem as de carga manual e de adaptador: elas são para quem opera o agente, e não para o analista.

## Provedor de LLM

| `provider` | Para quê | Pede |
|---|---|---|
| `openai-compatible` | Qualquer API de Chat Completions: OpenAI, Azure OpenAI, OpenRouter, Ollama, vLLM, LiteLLM, o gateway da organização | `baseUrl` e `model`; `headers` para cabeçalhos próprios do gateway |
| `anthropic` | A API da Anthropic, pelo SDK oficial | `model`; `effort` opcional; a chave em `LLM_API_KEY` ou `ANTHROPIC_API_KEY` |
| `module` | Um cliente próprio (Amazon Bedrock, um gateway com protocolo próprio) | `module` e `model`; `options` vai para o módulo ([extensoes.md](extensoes.md#cliente-de-llm-próprio)) |

```json
"llm": {
  "provider": "openai-compatible",
  "baseUrl": "https://llm-gateway.example.com/v1",
  "model": "modelo-da-organizacao",
  "headers": { "x-team": "arquitetura", "authorization": "Bearer ${LLM_GATEWAY_TOKEN}" }
}
```

`${VAR}` em `llm.headers` e `llm.options` é trocado pela variável de ambiente.

Os analistas chamam muitas ferramentas em sequência. Um modelo fraco em chamadas de ferramenta erra o formato e gasta passos. O custo aparece no rastro quando o provedor o informa (o OpenRouter informa); nos demais, ficam os tokens.

Ajuste `LLM_CONTEXT_WINDOW` à janela real do modelo. Se ela for maior que a do modelo, a compactação chega tarde e a chamada falha por tamanho; se for menor, a compactação acontece cedo demais e o analista perde detalhes.

## Azure OpenAI

A Azure usa o `openai-compatible`, por um de dois endereços:

| API | `baseUrl` (ou `LLM_BASE_URL`) | `model` (ou `LLM_MODEL`) | `compactionModel` |
|---|---|---|---|
| v1 (recomendada) | `https://<recurso>.openai.azure.com/openai/v1` | O nome do deployment | O nome de outro deployment, se quiser |
| Deployments | A URL completa que o portal mostra, com o deployment e o `api-version`: `https://<recurso>.openai.azure.com/openai/deployments/<deployment>/chat/completions?api-version=2024-10-21` | O nome do deployment: a Azure usa o da URL, e o valor fica só no registro da execução (`run.json`) | Não use: o compactador chama a mesma URL, e roda no mesmo deployment |

A chave vai no cabeçalho `api-key`, e não em `LLM_API_KEY`, que manda `Authorization: Bearer` (o cabeçalho dos tokens do Entra ID):

```json
"llm": {
  "provider": "openai-compatible",
  "baseUrl": "https://<recurso>.openai.azure.com/openai/v1",
  "model": "gpt4o",
  "headers": { "api-key": "${AZURE_OPENAI_API_KEY}" }
}
```

Não ponha `/chat/completions` numa base que não seja a URL completa do provedor: o agente usa como está tudo o que termina nele, e acrescenta o caminho no resto.
