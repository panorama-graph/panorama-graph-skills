# Decisões de modelagem

As escolhas que mais aparecem, cada uma com o critério e um exemplo. As chaves seguem as receitas do [MODELO.md](../produto/MODELO.md#receitas-de-chave). Os exemplos usam uma loja fictícia.

## Domínio, sistema ou componente

| Conceito | O que é | Critério | Exemplo |
|---|---|---|---|
| `Component` | O que se implanta: um serviço, um job, um site, um app, uma biblioteca publicada | Tem build e ciclo de implantação próprios? | `component:orders-api` |
| `System` | Um conjunto de componentes que entregam uma capacidade, e que mudam juntos | Faz sentido falar dele como um produto, com vários componentes? | `system:shop/orders` (Pedidos) |
| `Domain` | Uma área do negócio, mais estável que os sistemas | Agrupa sistemas por assunto de negócio, com dono de negócio? | `domain:shop` (Loja) |

- **O caminho é fixo:** componente `PART_OF` sistema, sistema `PART_OF` domínio. Um componente não vai direto para um domínio. Sem sistema, ele fica sem domínio, e isso é uma lacuna do catálogo.
- **Subdomínio** é `Domain PART_OF Domain` (`domain:shop/payments` em `domain:shop`). O nome de cada nível (grupo de domínio, domínio de negócio) é um `DomainLevel` com o nome da organização, ligado por `AT_LEVEL`. Veja [Níveis de domínio](../produto/MODELO.md#níveis-de-domínio).
- **Repositório não é componente.** Um repositório com dois implantáveis são dois componentes, com `HOSTED_IN` para o mesmo `Repository`. Um repositório só de testes ou de documentação não é componente.
- **O nome do componente é único na organização**, e é o nome com que os clientes o conhecem (o nome de serviço). Dois times com `notification-service` precisam de nomes diferentes.

## Natureza, tipo e criticidade do componente

| Pergunta | No modelo | Quem afirma |
|---|---|---|
| O que ele é, pelo que roda | `kind`: `service`, `job`, `web`, `mobile`, `terminal`, `library` ou `infra` | O build |
| Que papel a organização dá a ele (BFF, proxy de fornecedor, serviço de domínio) | `OF_TYPE` para um `ComponentType` com o nome da organização | O catálogo, ou o build quando o projeto declara |
| Quanto ele importa | `criticality`: `critical`, `high`, `medium` ou `low` | Uma fonte só: o catálogo |

- **Um BFF é `kind: service` com `OF_TYPE` para o tipo BFF.** `bff` e `frontend` não são mais `kind` (desde a versão 13 do modelo).
- **Os tipos formam uma árvore** por `PART_OF`: o padrão faz parte da camada (`component-type:bff` em `component-type:external-service`). O componente aponta para um tipo só, o mais específico, e faz parte também dos tipos acima dele.
- **O alcance (`reach`)** diz quem pode consumir os componentes do tipo: `external` (canais, parceiros), `domain` (outros domínios) ou `internal` (só o próprio domínio). Ele vai só na camada, e os tipos de baixo o herdam.
- **Sem tipos, nada se perde:** o `kind` continua dizendo o que é cada componente. Não crie tipos que a organização não usa.
- **Componente de infraestrutura** (o Postgres mantido como produto por um time de plataforma) é `kind: infra`, no catálogo. Cada instância dele num ambiente é um `Resource` com `INSTANCE_OF` para o componente.

## Canal ou componente

| Conceito | O que é | Exemplo |
|---|---|---|
| `Channel` | Por onde o usuário chega à organização: o app, o internet banking, o caixa eletrônico, a URA | `channel:app` |
| `ChannelType` | O tipo de canal, com o nome da organização | `channel-type:mobile` |
| `Component` com `COMPOSES` | O software entregue no canal: a casca (`role: base`) e cada funcionalidade que entra nela (`role: module`) | `component:app-shell` (base), `component:catalog-module` (módulo) |

- **O canal não é o software.** O app da loja é o canal `channel:app`. O código do app é o componente `component:app-shell` (`kind: mobile`), que é a base dele.
- **Só compõe o canal o que é entregue nele.** O BFF e os serviços por trás não compõem: aparecem pelas dependências (`CONSUMES`, `CALLS`), e o `channel_get` os mostra.
- **O dono do canal** (`OWNED_BY`) decide sobre a base. Cada módulo continua com o dono dele.
- **O público do canal e como uma mudança chega a ele** não são fatos do grafo.
- **Não confunda com o "canal" de eventos:** o endereço no broker é um `Topic`.

## Times, níveis e pessoas

| Conceito | No modelo |
|---|---|
| Time, tribo, diretoria, chapter | `Group`, aninhado com `PART_OF`, com `AT_LEVEL` para o `OrgLevel` com o nome que a organização usa |
| O nível em que os grupos são times | `OrgLevel` com `team: true` |
| A posição do nível | `order` do `OrgLevel` (1 no topo) |
| Pessoa | `Person`, pelo login no diretório, com `MEMBER_OF` (`role`, `lead`) para o grupo |

- **Dono é sempre um grupo.** `OWNED_BY` vai para `Group`, nunca para `Person`. Uma pessoa no `CODEOWNERS` não é um time: o dono fica em aberto, como lacuna.
- **A hierarquia é a do `PART_OF`**, e não a do `order`. Um time pode ficar direto sob a diretoria.
- Veja [Estrutura organizacional](../produto/MODELO.md#estrutura-organizacional).

## APIs, endpoints, tópicos e versões

| Conceito | No modelo |
|---|---|
| A interface HTTP que um componente oferece | `Api` (`kind: http`), `PROVIDES` do componente |
| Cada operação dela | `Endpoint` (`MÉTODO /caminho`), `HAS_ENDPOINT` da API |
| Um componente que usa a API de outro | `CONSUMES` para a API e `CALLS` para cada endpoint chamado |
| Um evento | `Topic`, com `PUBLISHES` e `SUBSCRIBES`. Uma fila é `Topic` com `kind: queue` |
| A especificação | `Contract` (`openapi`, `asyncapi`, `pact`, `schema`), `SPECIFIED_BY` da API ou do tópico |

- **Duas versões que convivem são dois nós.** A v1 e a v2 de uma API são `api:orders-api/v1/http` e `api:orders-api/v2/http`, e quem consome uma versão aponta para o nó dela.
- **A versão da interface não é a release.** `1.4.0` é a versão implantada (`DEPLOYED_IN`). A versão da interface é só a maior (`v1`, `v2`).
- **Versão na infraestrutura** (o serviço exposto `orders-api-v2`): o código não sabe dela, e quem lê a implantação afirma `VERSION_OF` para a API do código. Veja [Versões de APIs e tópicos](../produto/MODELO.md#versões-de-apis-e-tópicos).
- **Um gateway não é a API.** API gateway, ingress e service mesh são `Resource` (`kind: gateway` ou `ingress`) com `ROUTES` para o componente.

## Infraestrutura e dados

| Conceito | No modelo | Exemplo |
|---|---|---|
| Ambiente | `Environment`, com o nome da organização e o estágio fixo (`development`, `test`, `staging`, `production`) | `env:hml` com `kind: staging` |
| Servidor de banco, broker, cache, gateway | `Resource` de instância, no ambiente (`IN_ENVIRONMENT`), com `RUNS` para a tecnologia e a versão | `resource:dev/postgres` |
| Banco, bucket | `Resource` lógico, com `HOSTED_ON` na instância | `resource:dev/postgres/orders` |
| O componente usa um motor de banco, broker ou cache, pelo que o código diz (sem ambiente) | `USES_TECHNOLOGY` para a tecnologia (`access`) | `tech:mongodb` |
| O componente usa o banco ou o broker de um ambiente | `USES_RESOURCE` (`access`: `read`, `write`, `read-write`) | — |
| Tabela, coleção, visão | `Dataset`, pelo componente que a mapeia, com `OWNS_DATA`, `READS` e `WRITES` | `dataset:orders-api/orders` |
| O tópico num broker | `HOSTED_ON` do `Topic` para o `Resource` do broker | — |

- **O código diz o motor, e o ambiente diz a instância.** Quem lê o código sabe que o componente usa um MongoDB, mas não qual servidor de cada ambiente: afirma `USES_TECHNOLOGY` para `tech:mongodb`. Quem lê o ambiente afirma o `USES_RESOURCE` para a instância, e ela `RUNS` a mesma tecnologia. "Quem usa o MongoDB" junta os dois caminhos (`components_list` com `technology`), e funciona com qualquer um deles sozinho.
- **Banco e dataset são coisas diferentes.** O banco (`Resource`) é onde os dados estão, por ambiente. O dataset é a estrutura que o código mapeia, igual em todos os ambientes.
- **O que roda em cada ambiente** é `DEPLOYED_IN` do componente para o ambiente, com a versão e o commit.

## Tecnologia ou biblioteca

| Conceito | No modelo | Exemplo |
|---|---|---|
| Linguagem, runtime, framework da stack, motor de banco ou broker | `Technology`, com `BUILT_WITH` (`version`) da stack do componente, `USES_TECHNOLOGY` do motor que ele usa ou `RUNS` da instância | `tech:spring-boot`, `tech:postgresql` |
| Pacote de dependência | `Library` (as coordenadas, sem versão), com `DEPENDS_ON` (a versão vai na relação) | `lib:maven/com.example:orders-client` |
| Pacote que o build de um componente publica | `PRODUCES` do componente para a `Library` | O framework interno que gera `lib:npm/@example/ui` |

A stack é o que o projeto usa de fato. Uma biblioteca que chega como dependência de outra é `DEPENDS_ON` transitivo, e não stack.

## Propriedade ou relação

Antes de propor uma propriedade nova num nó, pergunte se duas fontes poderiam afirmar valores diferentes para ela. Se sim, ela é relação no modelo (como o dono, a versão e o sistema), para a divergência aparecer em vez de uma fonte sobrescrever a outra. Uma propriedade nova é mudança de versão do modelo, no produto: veja o fim de "Quando algo não cabe no modelo" no [MODELO.md](../produto/MODELO.md#quando-algo-não-cabe-no-modelo).
