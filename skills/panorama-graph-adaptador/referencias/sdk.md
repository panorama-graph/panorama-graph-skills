# Adaptador em TypeScript, com o SDK

O `@panorama-graph/sdk` traz o cliente REST, as receitas de chave e os tipos gerados do contrato da API (o modelo e o retrato). A referência completa está em [../produto/SDK.md](../produto/SDK.md). Aqui está o que um adaptador usa.

## Versão

Cada versão do SDK é de uma versão do modelo (`MODEL_VERSION`). Instale a versão do modelo da instância que vai receber os retratos:

```sh
curl -s "$GRAPH_API_URL/v1/schema" | jq .modelVersion   # o modelo da instância
npm view @panorama-graph/sdk version                     # a última versão publicada
npm install @panorama-graph/sdk@^<versão>
```

`assertModel()` recusa uma API em outro modelo. Quando a instância sobe de modelo, o adaptador para com erro até subir o SDK e revisar a tradução (valores renomeados ou tirados, propriedades novas). A seção "Versões" do [MODELO.md](../produto/MODELO.md) diz o que mudou em cada versão.

## Estrutura

```
src/
  ler.ts        # lê a fonte: rede, arquivos, credenciais. Devolve os dados crus, ou falha por inteiro
  traduzir.ts   # função pura: dados crus, escopo, observedAt → { snapshot, warnings }
  main.ts       # configuração do ambiente, assertModel, ingest, códigos de saída
test/
  traduzir.test.ts
fixtures/       # dados de exemplo da fonte, neutros
```

O [exemplo](../exemplos/adaptador-diretorio/) segue essa estrutura, com a leitura de CSV em `csv.ts`.

## Receitas de chave

Monte toda chave com as funções do SDK, nunca com texto:

| Nó | Função |
|---|---|
| `Component`, `Repository` | `componentKey(nome)`, `repositoryKey(host, caminho)` |
| `Api`, `Endpoint` | `httpApiKey(serviço, versão?)`, `endpointKey(serviço, método, caminho, versão?)` |
| `Topic`, `Contract`, `Dataset` | `topicKey(endereço)`, `contractKey(tipo, id)`, `datasetKey(componente, nome)` |
| `Technology`, `Library` | `technologyKey(nome)`, `libraryKey(tipo, namespace, nome)` |
| `Resource`, `Environment` | `resourceKey(ambiente, ...nomes)`, `environmentKey(nome)` |
| `Domain`, `System`, `Group`, `Person` | `domainKey(id)`, `systemKey(id)`, `groupKey(id)`, `personKey(login)` |
| `OrgLevel`, `DomainLevel` | `levelKey(id)`, `domainLevelKey(id)` |
| `ComponentType`, `Channel`, `ChannelType` | `componentTypeKey(id)`, `channelKey(id)`, `channelTypeKey(id)` |

Versões de API e tópico: `normalizeInterfaceVersion`, `pathVersion`, `splitServiceVersion` e `topicVersion`. Para saber o tipo de uma chave: `nodeTypeFromKey`.

## O retrato

O tipo `Snapshot` é o corpo do `POST /v1/ingest`. A tradução devolve um `Snapshot`, e o compilador confere a forma. O modelo em si (os tipos de nó, as propriedades de cada um, os valores fixos e os pares de cada relação) está em `NODE_TYPES` e `RELATION_TYPES`. Use-os para a tabela de correspondência dos valores fixos, em vez de copiar a lista:

```ts
import { NODE_TYPES } from "@panorama-graph/sdk";

const KINDS = new Set(NODE_TYPES.Component.props.kind.enum); // service, job, web, mobile, terminal, library, infra
```

Assim, um valor que o modelo tirar quebra o teste do adaptador, e não a carga em produção.

## Envio

```ts
import { PanoramaGraphClient, PanoramaGraphError } from "@panorama-graph/sdk";

const graph = new PanoramaGraphClient({ baseUrl: process.env.GRAPH_API_URL!, token: process.env.GRAPH_TOKEN });
await graph.assertModel();                                  // antes de ler a fonte: se falhar, nada foi feito
const { snapshot, warnings } = traduzir(await ler(config), config.tenant, new Date().toISOString());
const result = await graph.ingest(snapshot, { dryRun });    // dryRun: confere e conta, sem gravar
console.log(result.counts);                                 // e result.changes, no dry-run, para mostrar à pessoa
```

Todo erro da API é um `PanoramaGraphError`, com `code`, `status` e `details`. Decida pelo `code`:

| `code` | O adaptador |
|---|---|
| `outdated_snapshot` | Não é erro. Sai com `0` |
| `invalid_snapshot` | Imprime `details.errors` (todos os problemas de uma vez) e sai com `2` |
| `unauthorized`, `forbidden` | Sai com `1`, dizendo qual variável definir |
| `unreachable`, ou `status` de 500 em diante | Tenta de novo o mesmo retrato, algumas vezes, com espera crescente. Depois, sai com `1` |
| `conflict` vindo de `assertModel()` | Modelo diferente: sai com `1`, com as duas versões (`details`) |

## Autenticação

`token` no construtor vai como `Authorization: Bearer`. Numa instância anônima, sem token de ingestão, não passe nada: um token que a instância não reconhece é recusado. Para um adaptador que fica no ar e precisa renovar o token (client credentials), obtenha o token no provedor e crie o cliente com ele a cada execução.
