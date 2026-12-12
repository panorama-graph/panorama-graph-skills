# O que pode ser importado

Esta skill importa o que **um componente** diz de si: quem ele é, em que é feito, o que oferece, quem ele chama, que eventos e dados usa e que infraestrutura (banco, broker, cache) ele usa. Cada assunto abaixo é uma pergunta sobre o componente, com os nós e as relações do modelo que guardam a resposta e o escopo do retrato. Os tipos, as propriedades e os pares válidos estão em [../produto/MODELO.md](../produto/MODELO.md).

Os assuntos são conceitos, e não ferramentas. Cada organização organiza os componentes de um jeito: onde procurar está em [descoberta.md](descoberta.md), sempre como exemplo. O que vale é a evidência que você achar no componente.

## A fonte é quem importa

O grafo recebe fatos de muitas fontes: os programas da organização, os adaptadores, um agente que lê código, esta skill. Cada uma afirma o que viu, e o grafo guarda as afirmações lado a lado. Duas fontes podem afirmar a mesma coisa; quando discordam, as duas aparecem.

Por isso a `source` de um retrato é **quem fez a importação**: o processo que leu e montou os fatos. Ela não é o assunto nem o sistema de onde o dado veio originalmente. Quem importa declara o nome da sua fonte e usa sempre o mesmo, para que cada rodada substitua a anterior. Combine o nome com a pessoa antes de montar os retratos ([SKILL.md](../SKILL.md#entradas)). De onde cada fato foi lido fica na evidência.

O retrato de uma fonte num escopo é completo: o envio seguinte da mesma fonte, no mesmo escopo, o substitui, e o que ficou de fora vira `stale`. Todos os assuntos que a carga leu num escopo vão juntos num retrato só ([retratos.md](retratos.md#um-retrato-por-escopo)).

## Os assuntos

O escopo é sempre `{ component: <nome> }`: nada do que o código diz depende do ambiente.

| Assunto | O que obter | Nós e relações | Escopo |
|---|---|---|---|
| `identidade` | O nome do componente, o repositório do código, a natureza (`kind`: serviço, job, web, biblioteca...), a versão do artefato, o tipo que o projeto declara e o pacote que ele publica para outros usarem | `Component` (`name`, `kind`), `Repository`, `HOSTED_IN`, `OF_TYPE` quando o projeto declara o tipo, `Library` e `PRODUCES` (`version`) quando ele publica um pacote | `{ component }` |
| `stack` | Em que ele é feito: a linguagem, o runtime, a ferramenta de build e o framework da aplicação, com a versão. Os pacotes que ele usa para uma tarefa (clientes, drivers, utilitários) são `dependencias` | `Technology`, `BUILT_WITH` (`version`) | `{ component }` |
| `dependencias` | As dependências que ele declara, com a versão. As que chegam por outras (transitivas), só quando um inventário completo já existir | `Library`, `DEPENDS_ON` (`version`, `scope`, `direct`, `declared`, `resolved`, `via`) | `{ component }` |
| `api` | As APIs que ele expõe, as operações de cada uma e, quando houver, o contrato | `Api` (`kind`, `version`), `Endpoint`, `PROVIDES`, `HAS_ENDPOINT`; com um documento de contrato, `Contract` e `SPECIFIED_BY` | `{ component }` |
| `chamadas` | As APIs que ele chama, de quem são, e cada operação que ele usa | `CONSUMES` (a API do outro), `CALLS` (cada operação) | `{ component }` |
| `eventos` | Os tópicos e as filas em que ele publica e que ele consome | `Topic` (`kind`, `version`), `PUBLISHES`, `SUBSCRIBES`; com um documento de contrato, `Contract` e `SPECIFIED_BY` | `{ component }` |
| `dados` | As tabelas, coleções e outros conjuntos de dados que ele define, lê e escreve | `Dataset` (`kind`, `store`), `OWNS_DATA`, `READS`, `WRITES` | `{ component }` |
| `contratos` | Os contratos em que ele é consumidor: o que ele declara esperar da API de outro, quando a organização registra isso | `Contract`, `CONSUMES`, `CALLS`, `SPECIFIED_BY` | `{ component }` |
| `infraestrutura` | Os bancos, brokers, caches e armazenamentos que ele usa, pelo motor (PostgreSQL, MongoDB, Kafka, Redis) e com o tipo de acesso, sem dizer qual instância de cada ambiente | `Technology`, `USES_TECHNOLOGY` (`access`) | `{ component }` |

Para os contratos, o `kind` é um dos valores fixos do modelo. Um formato de contrato que não corresponde a nenhum vai para as lacunas, com o nome do formato.

**Linha principal.** Os fatos de um componente lidos do código são os da linha principal: o commit lido, que deve ser o do branch padrão. O retrato leva `revision` (o componente, o commit e a versão), sem `commit` no escopo ([retratos.md](retratos.md#campos)). Nunca monte um retrato congelado, com `commit` no escopo: ele é de quem vê o commit rodando.

## O que fica com outras fontes

O grafo também guarda a organização e os ambientes: times e pessoas, donos, domínios e sistemas, o catálogo e os tipos de componente, os ambientes e os servidores, as rotas, o que roda em cada ambiente e a instância que cada componente usa nele (o servidor de banco de produção, com `USES_RESOURCE`). Esses fatos não são de um componente: quem os afirma é quem lê o registro deles (o diretório de pessoas, o catálogo, o ambiente de execução, o pipeline), por um adaptador ou por outra carga. Esta skill não os descobre.

Se a pessoa pedir um desses assuntos, explique que ele vem de outra fonte e aponte o caminho: a skill `panorama-graph-adaptador`, para quem quer manter a fonte publicando no grafo. Um fato desses que o componente mostra não vira lacuna: um dono que só aparece num arquivo do repositório, por exemplo, fica de fora.

## Natureza e tipo

Para uma dúvida de modelagem (domínio, sistema ou componente; canal ou componente; como representar um conceito da organização), a skill `panorama-graph-modelo` explica o critério.

O `kind` do componente é a natureza dele, que o código mostra: `service`, `job`, `web`, `mobile`, `terminal`, `library` ou `infra`. O papel que a organização dá a ele (BFF, proxy de fornecedor, serviço de domínio) é o tipo, um `ComponentType` do vocabulário da organização. Um BFF é `kind: service` com `OF_TYPE` para o tipo BFF. Os nomes antigos `bff` e `frontend` ainda são aceitos e convertidos (`service` e `web`), mas o papel se perde: não os use.

## O que não cabe no modelo

O modelo é fechado. Não há lugar, por exemplo, para:
- incidentes, SLAs e custos;
- tickets, ADRs e documentação;
- habilidades das pessoas;
- métricas de uso.

Não force nada disso em `description` ou em `name`: o grafo perderia a confiança de que cada campo diz o que diz. Explique à pessoa que o assunto não é importável hoje. A seção "Quando algo não cabe no modelo" do [MODELO.md](../produto/MODELO.md#quando-algo-não-cabe-no-modelo) mostra onde cada conceito comum já tem lugar e como o modelo muda, numa versão nova da API.
