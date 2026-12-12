# Perguntas, fatos e consultas

Uma modelagem serve para responder perguntas. Para cada pergunta comum, a tabela dá os fatos que ela exige, a consulta que a responde (a ferramenta MCP, ou `POST /v1/queries/<nome>` na API) e a fonte que costuma afirmar os fatos. Sem os fatos, a consulta responde vazio, e o `coverage` da resposta diz que nenhuma fonte os publica.

| Pergunta | Fatos | Consulta | Fonte |
|---|---|---|---|
| Como é a arquitetura? O que está em volta de X? | `Component`, `PART_OF`, `OWNED_BY`, `PROVIDES`, `CONSUMES`, `PUBLISHES`, `SUBSCRIBES` | `architecture_overview` | Catálogo e build |
| Quais componentes o time X tem? Quais são do domínio Y? | `OWNED_BY`, `PART_OF` (componente, sistema, domínio) | `components_list` | Catálogo |
| De quem é X? Onde está o código, com que é feito? | `OWNED_BY`, `HOSTED_IN`, `BUILT_WITH` | `component_get` | Catálogo e build |
| Quais são os BFFs? Quem é External Service? | `ComponentType`, `PART_OF` entre tipos, `OF_TYPE` | `component_types`, `components_list` com o tipo | Catálogo (ou o build que declara o tipo) |
| O que compõe o app? Do que ele depende? | `Channel`, `COMPOSES`, e as dependências dos componentes dele | `channel_get` | Catálogo e build |
| Como os domínios se dividem e dependem uns dos outros? | `Domain`, `PART_OF` entre domínios, `AT_LEVEL`, as dependências entre componentes | `domain_map` | Catálogo e build |
| Quem são os times, quem está em cada um, quem lidera? | `Group`, `OrgLevel`, `AT_LEVEL`, `MEMBER_OF` | `org_structure`, `people_list` | Diretório |
| Quem consome a API de X? Quem chama o endpoint Y? | `CONSUMES`, `CALLS` | `api_consumers` | Build (clientes HTTP, pacts) |
| Do que X depende? Quem depende de X? | `CONSUMES`, `CALLS`, `SUBSCRIBES` e o `PUBLISHES` do outro lado | `component_dependencies` | Build |
| Qual é o contrato da API ou do endpoint? | `Contract`, `SPECIFIED_BY`, `Endpoint.contract` | `contract_get` | Build (OpenAPI) |
| Quem publica e quem assina o evento? | `Topic`, `PUBLISHES`, `SUBSCRIBES`, `HOSTED_ON` | `topic_get` | Build (AsyncAPI) e configuração |
| Quem lê ou escreve a tabela? | `Dataset`, `OWNS_DATA`, `READS`, `WRITES` | `dataset_get` | Build (acesso a dados) |
| Quem usa a biblioteca L, e em que versão? | `Library`, `DEPENDS_ON`, `PRODUCES` | `library_usage`, `component_libraries` | Build (SBOM) |
| O que roda em produção, e em que versão? O que mudou entre o código e a produção? | `Environment`, `DEPLOYED_IN` (`version`, `commit`) | `component_get` com `environment`, `component_compare` | Cluster |
| Por onde passa a requisição para o host H? | `ROUTES`, `REACHES_VIA` | `route_get` | Infraestrutura (rotas) |
| Que bancos e brokers existem, e quem os usa? | `Resource`, `IN_ENVIRONMENT`, `HOSTED_ON`, `USES_RESOURCE`, `RUNS`, e `USES_TECHNOLOGY` (o motor que o código usa, sem ambiente) | `components_list` com `technology` (quem usa o MongoDB), `architecture_overview`, `node_get` | Infraestrutura e configuração |
| Onde as fontes discordam? | Duas fontes sobre a mesma relação | `fact_divergences` | — |
| De onde vêm os fatos, e quando foram atualizados? | As cargas | `sources_status`, `load_get` | — |

## O que o grafo não responde

Nenhuma modelagem responde, porque não são fatos do modelo:
- incidentes, SLAs, custos e métricas de uso;
- tickets, ADRs e documentação;
- habilidades das pessoas;
- o público de um canal e como uma mudança chega a ele.

Quando a pergunta é dessas, diga onde a resposta costuma estar (a documentação, a ferramenta de observabilidade, o gestor de tickets), e não force o conceito no grafo.
