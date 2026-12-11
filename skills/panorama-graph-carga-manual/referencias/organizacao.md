# Organização, catálogo e infraestrutura

O que não sai do build (de quem é cada componente, em que domínio e sistema está, que banco e que broker usa em cada ambiente) vai em YAML para o `graph-seed`, um arquivo por assunto em `carga-grafo/organizacao/`. O modelo completo (tipos de nó, relações, propriedades e valores fixos) está em `GET <api>/v1/schema`: consulte-o quando um caso não estiver aqui.

## Formato

Cada item de `snapshots` é um retrato: tudo o que uma fonte afirma num escopo.

```yaml
snapshots:
  - source: service-catalog
    scope: { catalog: example }
    evidenceBase: "shop/orders-api@3f2c9e1a7b:"   # repositório@commit: de onde as evidências abaixo saíram
    nodes:
      - { key: domain:shop, name: Loja, evidence: README.md#L3 }
      - { key: system:shop/orders, name: Pedidos, evidence: README.md#L5 }
      - { key: component:orders-api, kind: service, name: orders-api, evidence: README.md#L1 }
    relations:
      - { type: PART_OF, from: system:shop/orders, to: domain:shop, evidence: README.md#L5 }
      - { type: PART_OF, from: component:orders-api, to: system:shop/orders, evidence: README.md#L5 }
      - { type: OWNED_BY, from: component:orders-api, to: group:orders-team, evidence: CODEOWNERS#L1 }
```

- **O tipo vem do prefixo da chave** (`group:` é `Group`). Os demais campos do item são propriedades; uma propriedade ou um valor fora do modelo recusa o retrato inteiro.
- **Toda afirmação tem evidência:** o `evidence` do item, o do retrato, ou o `evidenceBase` concatenado com o do item. Com fatos de repositórios diferentes no mesmo retrato, ponha o `repositório@commit:` no `evidence` de cada item, em vez do `evidenceBase`.
- **Uma relação pode apontar para um nó que ninguém declarou** (`group:orders-team` acima, `tech:postgresql`): ele aparece como referenciado. Melhor isso do que declarar um time sem evidência.

## Fontes e escopos

Use as mesmas dos adaptadores que um dia vão substituir esta carga:

| Arquivo | Fonte | Escopo | Assunto |
|---|---|---|---|
| `catalogo.yaml` | `service-catalog` | `{ catalog: <organização> }` | `Domain`, `DomainLevel`, `System`, `PART_OF`, `AT_LEVEL` (domínio no nível), `OWNED_BY`; a `criticality` dos componentes; componentes de infraestrutura (`kind: infra`); `ComponentType`, `Channel`, `ChannelType`, `OF_TYPE` e `COMPOSES` (veja [Tipos e canais](#tipos-e-canais)) |
| `diretorio.yaml` | `directory` | `{ tenant: <organização> }` | `OrgLevel`, `Group`, `AT_LEVEL`, `Person`, `PART_OF` entre grupos, `MEMBER_OF` |
| `infra-<ambiente>.yaml` | `k8s-infra` | `{ cluster: <ambiente> }` | `Environment`, `Resource` (servidores, brokers, bancos), `IN_ENVIRONMENT`, `RUNS`, `HOSTED_ON` |
| `config-<componente>.yaml` | `service-config` | `{ component: <nome>, environment: <ambiente> }` | `USES_RESOURCE` (o componente usa o banco, o broker), `HOSTED_ON` (o banco no servidor, o tópico no broker) |
| `implantacao-<namespace>.yaml` | `k8s-deployments` | `{ cluster: <ambiente>, namespace: <namespace> }` | Só as versões expostas na infraestrutura: `Api` com `version`, `PROVIDES`, `VERSION_OF` (veja abaixo) |

**Cada envio substitui o retrato anterior da mesma fonte e escopo, e o que sumiu vira `stale`.** O catálogo e o diretório são um retrato só para a organização inteira: se você já importou três repositórios e agora importa mais dois, o `catalogo.yaml` precisa ter os cinco. Antes de gerar, veja se a pasta de carga já tem os arquivos de uma rodada anterior e acrescente a eles; com o grafo no ar, `sources_status` mostra os escopos que já existem. Já o `service-config` é por componente e ambiente, e não interfere nos outros.

## Onde procurar

| Fato | Onde | Cuidado |
|---|---|---|
| Dono (`OWNED_BY`) | `CODEOWNERS` (a regra `*` ou a da raiz), `catalog-info.yaml` (`spec.owner`), `Chart.yaml` (`maintainers`), `README` ("time responsável") | Um usuário em `CODEOWNERS` não é um time. Sem time explícito, é lacuna: registre o que encontrou como pista |
| Domínio e sistema (`PART_OF`) | `catalog-info.yaml` (`spec.system`, `spec.domain`), README, a estrutura de grupos do Git (`shop/orders/...`) só se a pessoa confirmar que ela reflete o negócio | O grupo do Git é organização do repositório, nem sempre do negócio: pergunte |
| Subdomínios e níveis de domínio | `catalog-info.yaml` do tipo `Domain` (`spec.parent`), o catálogo | Subdomínio: `domain:<pai>/<filho>`, com `PART_OF` para o pai. Nível: `DomainLevel` com o nome que a organização usa e `order` (1 no topo), e `AT_LEVEL` de cada domínio. Só os níveis que a fonte nomeia |
| Criticidade | O catálogo ou o CMDB (classificação, tier) | `criticality` do componente no `catalogo.yaml`: `critical`, `high`, `medium`, `low`. Outra escala só com a correspondência dita pela pessoa |
| Tipos de componente e canais | O catálogo, ou o documento de arquitetura de referência que a pessoa confirmar como oficial | Veja [Tipos e canais](#tipos-e-canais). Sem o vocabulário da organização, não crie tipos nem canais: é lacuna |
| Times e pessoas | `catalog-info.yaml` do tipo `Group`, `CODEOWNERS` (`@org/time`), o diretório que a pessoa indicar | Pessoa só com o login da fonte (`person:<login>`), sem e-mail se ele não estiver na fonte |
| Ambientes | Pastas e arquivos por ambiente (`values-dev.yaml`, `k8s/prd/`, `application-hml.yml`) | O nome é livre (`dev`, `hml`, `prd`); o estágio (`kind`) é fixo: `development`, `test`, `staging`, `production`. Pergunte qual é qual se não for óbvio |
| Servidores, brokers e bancos | Manifestos e values do Helm do repositório (`deploy/`, `helm/`, `k8s/`), `docker-compose.yml` (só se for o ambiente de desenvolvimento de verdade, não o de teste local) | `docker-compose` de teste local não é um ambiente: não vira `env:` |
| Que banco o componente usa | Variáveis de conexão nos values ou no manifesto por ambiente (`MONGODB_URI`, `SPRING_DATASOURCE_URL`, `KAFKA_BOOTSTRAP_SERVERS`) | Do valor, só o servidor e o nome do banco: nunca usuário, senha ou a URL inteira. Evidência é o nome da variável |

## Receitas de chave

Fontes diferentes só falam do mesmo nó se usarem a mesma chave. Resumo das receitas do grafo (a referência completa é o `MODELO.md` do panorama-graph-api):

| Nó | Chave | Exemplo |
|---|---|---|
| `Component` | `component:<nome>`, o nome de serviço, único na organização | `component:orders-api` |
| `Repository` | `repo:<host>/<caminho>` | `repo:git.example.com/shop/orders-api` |
| `Api` | `api:<serviço>/http`; numa versão, `api:<serviço>/<versão>/http` | `api:orders-api/http`, `api:orders-api/v2/http` |
| `Endpoint` | `endpoint:<serviço>/<MÉTODO> <caminho>`, com os parâmetros sem nome; numa versão do código, `endpoint:<serviço>/<versão>/<MÉTODO> <caminho>` | `endpoint:orders-api/GET /orders/{}` |
| `Topic` | `topic:<endereço do canal>` | `topic:shop.orders.order-created` |
| `Technology` | `tech:<nome>` | `tech:postgresql` |
| `Dataset` | `dataset:<componente>/<nome>` | `dataset:orders-api/orders` |
| `Resource` | instância `resource:<ambiente>/<nome>`; recurso lógico `resource:<ambiente>/<instância>/<nome>` | `resource:dev/postgres`, `resource:dev/postgres/orders` |
| `Environment` | `env:<ambiente>`, o mesmo nome do primeiro segmento da chave do recurso | `env:dev` |
| `Domain`, `System`, `Group` | o identificador curto na fonte | `domain:shop`, `system:shop/orders`, `group:orders-team` |
| `OrgLevel` | o nome do nível na organização | `level:tribo`, `level:time` |
| `DomainLevel` | o nome do nível de domínio na organização | `domain-level:grupo`, `domain-level:negocio` |
| `ComponentType` | o nome do tipo na organização | `component-type:external-service`, `component-type:bff` |
| `Channel`, `ChannelType` | o nome do canal e o do tipo de canal na organização | `channel:app`, `channel-type:mobile` |
| `Person` | o login no diretório | `person:maria.silva` |

Valores fixos mais usados: `Component.kind` (`service`, `job`, `web`, `mobile`, `terminal`, `library`, `infra`), `Component.criticality` (`critical`, `high`, `medium`, `low`), `ComponentType.reach` (`external`, `domain`, `internal`), `COMPOSES.role` (`base`, `module`), `Resource.kind` (`database-server`, `broker`, `cache`, `gateway`, `ingress`, `database`, `bucket`), `Topic.kind` (`topic`, `queue`), `Environment.kind` (`development`, `test`, `staging`, `production`). `USES_RESOURCE` leva `access`: `read`, `write` ou `read-write`.

Os níveis da estrutura (diretoria, tribo, time) não são valores fixos: cada um é um nó `OrgLevel` com o nome que a organização usa, `order` (a posição de cima para baixo, número) e `team: true` nos níveis cujos grupos são times. Cada grupo aponta para o seu com `AT_LEVEL`. Só declare níveis que a fonte mostra (o diretório, o `catalog-info.yaml` do tipo `Group` com `spec.type`); sem fonte, o grupo fica sem nível, e isso é lacuna, não dedução.

## Tipos e canais

Para uma dúvida de modelagem (domínio, sistema ou componente; canal ou componente), a skill `panorama-graph-modelo` explica o critério.

O `kind` é a natureza do componente; o **tipo** é o papel que a organização dá a ele (External Service, BFF, Domain Service), com o nome que ela usa. Os tipos formam uma árvore por `PART_OF`: o padrão faz parte da camada (BFF faz parte de External Service). O `reach` vai só na camada, e os tipos de baixo o herdam: `external` (consumido de fora: canais, parceiros), `domain` (por outros domínios) ou `internal` (só no próprio domínio). Cada componente aponta com `OF_TYPE` para um tipo só, o mais específico que se conhece. Quando o build declara o tipo, o `OF_TYPE` vem dele (`opcoes.json` → `type`), e o catálogo declara só o tipo; quando só o catálogo declara, o `OF_TYPE` vai no `catalogo.yaml`.

O **canal** é por onde o usuário chega à organização (o app, o internet banking, o caixa eletrônico). Ele tem tipo (`OF_TYPE` para um `ChannelType`) e dono (`OWNED_BY`, o time que decide sobre a base). Só compõe o canal (`COMPOSES`) o que é entregue nele: a casca com `role: base`, cada funcionalidade com `role: module`. Os serviços por trás aparecem pelas dependências, e não compõem o canal. O público do canal e como uma mudança chega ao usuário não entram no grafo.

```yaml
# no catalogo.yaml, dentro do retrato de service-catalog
    nodes:
      - { key: component-type:external-service, name: External Service, reach: external, evidence: component-types/external-service }
      - { key: component-type:bff, name: BFF, evidence: component-types/bff }
      - { key: channel-type:mobile, name: Aplicativo, evidence: channel-types/mobile }
      - { key: channel:app, name: App, description: "Aplicativo dos clientes", evidence: channels/app }
    relations:
      - { type: PART_OF, from: component-type:bff, to: component-type:external-service, evidence: component-types/bff }
      - { type: OF_TYPE, from: channel:app, to: channel-type:mobile, evidence: channels/app }
      - { type: OWNED_BY, from: channel:app, to: group:app-team, evidence: channels/app }
      - { type: COMPOSES, from: component:app-shell, to: channel:app, role: base, evidence: channels/app }
      - { type: COMPOSES, from: component:catalog-module, to: channel:app, role: module, evidence: channels/app }
```

## Infraestrutura e configuração, por exemplo

```yaml
# infra-dev.yaml
snapshots:
  - source: k8s-infra
    scope: { cluster: dev }
    evidence: "shop/orders-api@3f2c9e1a7b:deploy/values-dev.yaml"
    nodes:
      - { key: env:dev, kind: development, name: dev }
      - { key: resource:dev/postgres, kind: database-server, name: postgres }
    relations:
      - { type: IN_ENVIRONMENT, from: resource:dev/postgres, to: env:dev }
      - { type: RUNS, from: resource:dev/postgres, to: tech:postgresql, version: "16" }
```

```yaml
# config-orders-api.yaml
snapshots:
  - source: service-config
    scope: { component: orders-api, environment: dev }
    evidenceBase: "shop/orders-api@3f2c9e1a7b:deploy/values-dev.yaml#"
    nodes:
      - { key: resource:dev/postgres/orders, kind: database, name: orders, evidence: env.SPRING_DATASOURCE_URL }
    relations:
      - { type: HOSTED_ON, from: resource:dev/postgres/orders, to: resource:dev/postgres, evidence: env.SPRING_DATASOURCE_URL }
      - { type: USES_RESOURCE, from: component:orders-api, to: resource:dev/postgres/orders, access: read-write, evidence: env.SPRING_DATASOURCE_URL }
```

O `k8s-infra` também é um retrato por ambiente para a organização inteira: o mesmo cuidado do catálogo vale para ele.

## Versões expostas na infraestrutura

Quando cada versão de uma API é um serviço exposto à parte (`orders-api-v2`), quem liga a versão ao componente é a implantação: o `graph-deployments` lê os Services do cluster e, para o Service com a versão no nome que seleciona os pods do componente, afirma a API daquela versão (`PROVIDES`) e que ela é a API do código implantada (`VERSION_OF`). Os endpoints ficam os do código.

Se o cluster já é lido pelo `graph-deployments` (`sources_status` mostra a fonte `k8s-deployments` com o escopo do namespace), não escreva nada: ele já afirma. Se não é, e os manifestos ou os values do Helm do repositório mostram o Service, leve só isso à carga, com a fonte e o escopo do adaptador (o primeiro envio dele substitui o arquivo):

```yaml
# implantacao-orders.yaml
snapshots:
  - source: k8s-deployments
    scope: { cluster: prd, namespace: orders }
    evidence: "shop/orders-api@3f2c9e1a7b:deploy/values-prd.yaml#service.name"
    nodes:
      - { key: api:orders-api/v2/http, kind: http, version: v2, name: orders-api-v2 }
    relations:
      - { type: PROVIDES, from: component:orders-api, to: api:orders-api/v2/http }
      - { type: VERSION_OF, from: api:orders-api/v2/http, to: api:orders-api/http }
```

O nome do cluster e do namespace são os da implantação; sem eles nos manifestos, pergunte ou registre a lacuna.

