# Desenho do adaptador

Antes do código, decida três coisas: se precisa mesmo de um adaptador novo, a fonte e o escopo, e o mapeamento da fonte para o modelo. Escreva as três no README do adaptador e mostre à pessoa.

## Precisa de um adaptador novo?

| A fonte é | Caminho |
|---|---|
| O build de um componente (o que ele oferece, chama, publica, guarda, usa) | **Não escreva um adaptador.** Gere no build os artefatos que o `graph-publish` já traduz: OpenAPI, AsyncAPI, CycloneDX, Pact e os formatos pequenos do produto (manifesto, clientes HTTP, acesso a dados), com os schemas em `schemas/` do [panorama-graph-adapters](https://github.com/panorama-graph/panorama-graph-adapters/tree/main/schemas). Publique pelo `graph-publish` no pipeline ou envie ao `graph-receiver`. O "adaptador" é a geração dos artefatos na ferramenta de build (um plugin Maven, um script do `package.json`), como o plugin Gradle faz |
| O cluster (o que roda em cada ambiente) | O `graph-deployments` já lê. Escreva só o que ele não cobre (a infraestrutura, as rotas, a configuração de cada serviço) |
| Uma fonte da organização (diretório, catálogo, CMDB, nuvem, API gateway, registro de contratos) | Adaptador novo, nesta skill |
| Uma carga de uma vez, sem manter atualizada | Não é adaptador: use a skill `panorama-graph-ingestao`, ou o `graph-seed` com YAML |

## Fonte

O nome da fonte é o sistema que viu o fato. Ele aparece nas consultas ao lado de cada afirmação, e é ele que a curadoria e o `sources_status` mostram.

- Um nome por sistema, estável, em minúsculas com hífen (`directory`, `service-catalog`, `cmdb`, `aws-inventory`).
- Para os assuntos que a organização de exemplo já usa, prefira os nomes dela: `directory`, `service-catalog`, `service-config`, `k8s-infra` e `k8s-routes` (veja a tabela abaixo). Uma carga manual que tenha usado o mesmo nome e escopo é substituída pelo primeiro envio do adaptador, sem limpeza.
- Os pares fonte e escopo dos adaptadores do produto já têm dono: `build-manifest`, `sbom`, `dependency-usage`, `openapi`, `asyncapi`, `http-clients`, `data-access` e `pact` no escopo `{ component }`, e `k8s-deployments` em `{ cluster, namespace }`. Um adaptador próprio que use um deles troca os retratos com o do produto a cada envio.
- Duas fontes que afirmam a mesma coisa (o dono de um componente no catálogo e no CMDB) ficam lado a lado no grafo, e a divergência aparece. Não junte as duas num adaptador só para "resolver" a divergência.

| Fonte | Escopo | Assunto |
|---|---|---|
| `directory` | `{ tenant }` | `OrgLevel`, `Group`, `Person`, `AT_LEVEL`, `PART_OF` entre grupos, `MEMBER_OF` |
| `service-catalog` | `{ catalog }` | `Domain`, `DomainLevel`, `System`, `PART_OF`, `AT_LEVEL`, `OWNED_BY`, a `criticality` dos componentes, componentes de infraestrutura (`kind: infra`), `ComponentType`, `Channel`, `ChannelType`, `OF_TYPE`, `COMPOSES` |
| `service-config` | `{ component, environment }` | `USES_RESOURCE`, `HOSTED_ON` do banco no servidor e do tópico no broker |
| `k8s-infra` | `{ cluster }`, ou `{ cluster, namespace }` numa leitura por namespace | `Environment`, `Resource`, `IN_ENVIRONMENT`, `RUNS`, `HOSTED_ON`, `INSTANCE_OF` |
| `k8s-routes` | `{ cluster, namespace }` | `ROUTES`, `REACHES_VIA` |

## Escopo

O escopo é o recorte que um retrato cobre por inteiro. Cada envio substitui o retrato anterior da mesma fonte e escopo, e só dele. Escolha pelo que a fonte lê de uma vez:

| A leitura | O escopo | Cuidado |
|---|---|---|
| Tudo de uma vez (o diretório inteiro, o catálogo inteiro) | Fixo: `{ tenant: <organização> }` | Se uma página da leitura falhar, não envie: o que faltou viraria `stale` |
| Por parte (cada namespace, cada conta da nuvem, cada componente) | Uma chave por parte: `{ cluster, namespace }`, `{ account }` | Uma parte que some precisa de um retrato vazio, ou os fatos dela continuam valendo. O adaptador precisa saber quais partes existiam: pelo `sources_status`, ou por uma lista que ele mantém |
| Duas cópias da mesma fonte (dois clusters lendo o mesmo namespace, duas branches) | Nunca o mesmo escopo | Uma trocaria o retrato da outra a cada envio. Ponha o que as diferencia no escopo |

Os valores do escopo vêm da configuração (`TENANT`, `CLUSTER`), e não do código.

**Retrato congelado** (com `commit` no escopo) é só de quem vê o commit rodando, como o `graph-deployments`. Um adaptador de organização nunca congela.

## Mapeamento

Para cada registro da fonte, preencha uma linha:

| Registro na fonte | Nó ou relação | Chave | Propriedades | Evidência | Quando fica de fora |
|---|---|---|---|---|---|
| Um usuário | `Person` | `person:<login>` | `name`, `email` | `users/<login>` | Sem login |
| O grupo do usuário | `MEMBER_OF` | `person:<login>` → `group:<id>` | `role`, `lead` | `users/<login>` | Grupo que não está na leitura |

Ao preencher (a skill `panorama-graph-modelo` explica o critério de cada escolha: domínio, sistema ou componente, natureza ou tipo, canal ou componente):
- **O modelo decide.** Tipos, pares e propriedades válidos estão no [MODELO.md](../produto/MODELO.md). Um conceito da fonte sem lugar no modelo (incidentes, custos, SLAs, tickets) não entra, nem num `description`. A seção "Quando algo não cabe no modelo" diz onde cada conceito comum já tem lugar.
- **Chaves pelas receitas** do [ADAPTADOR.md](../produto/ADAPTADOR.md#receitas-de-chave). O identificador vem da fonte e precisa ser o mesmo que as outras fontes usam para o mesmo nó: o nome de serviço do componente, o login da pessoa, o identificador curto do time. Se a fonte usa outro (um ID numérico, um e-mail no lugar do login), diga como chega ao identificador comum, ou o nó sai duplicado.
- **Valores fixos** (`Component.kind`, `Resource.kind`, `Environment.kind`, `ComponentType.reach`) vêm de uma tabela de correspondência explícita, do valor da fonte para o do modelo. Valor sem correspondência fica de fora, com aviso. Nunca um padrão silencioso.
- **Natureza e tipo.** O `kind` do componente é a natureza (`service`, `job`, `web`, `mobile`, `terminal`, `library`, `infra`). O papel que a organização dá a ele (BFF, serviço de domínio) é um `ComponentType` com o nome dela, ligado por `OF_TYPE`. Um BFF é `kind: service` com `OF_TYPE` para o tipo BFF. Nunca mande `bff` nem `frontend`, nomes antigos.
- **Vocabulário da organização.** Os níveis da estrutura (`OrgLevel`), os de domínio (`DomainLevel`), os tipos de componente e os de canal são nós com o nome que a organização usa, declarados pela fonte que os define (o diretório, o catálogo). O adaptador não fixa esses nomes no código.
- **Evidência** aponta para o registro na fonte, de forma que uma pessoa o encontre: o caminho na API da fonte, o arquivo e a linha do export, o objeto no cluster. O `evidenceBase` do retrato guarda o começo comum (a URL da fonte).

## O que fica de fora

Liste no README do adaptador, para quem lê o grafo saber que a ausência é do adaptador e não da organização:
- os registros da fonte que o adaptador ignora, e por quê;
- os conceitos sem lugar no modelo;
- o que a fonte não resolve (o dono que não é um time, o campo opcional que vem vazio).
