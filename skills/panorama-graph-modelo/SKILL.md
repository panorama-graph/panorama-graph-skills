---
name: panorama-graph-modelo
description: Explica os conceitos do modelo do panorama-graph e ajuda a decidir como representar a organização no grafo, ou seja, que nó ou relação usar para cada coisa. Exemplos de decisão são domínio, sistema ou componente; natureza (kind) ou tipo da organização (ComponentType); canal ou componente; time e níveis da estrutura; API, endpoint, tópico e versões; recurso, banco e dataset; tecnologia ou biblioteca. Diz também o que é fixo, o que a organização define e o que não cabe no modelo. Use quando alguém pergunta "como represento X no grafo?", quando vai desenhar o catálogo, a estrutura ou os tipos da organização, quando mapeia uma fonte para um adaptador ou uma carga, ou quando quer revisar se a modelagem atual responde às perguntas que importam. Não carrega nada: para carregar, use as skills panorama-graph-ingestao, panorama-graph-carga-manual ou panorama-graph-adaptador.
---

# O modelo do panorama-graph

O grafo guarda **fatos** sobre a organização e a arquitetura: nós (um componente, um time, um banco) e relações entre eles (o componente é do time, consome a API, lê a tabela). Cada fato é afirmado por uma fonte, com evidência. O modelo diz que nós e relações existem, entre que pares e com que propriedades. Ele é **fechado**: o que não está nele não entra.

Esta skill ajuda a pensar a modelagem: o que é cada conceito, quando usar um ou outro, e como ver se a modelagem responde às perguntas da organização. Ela não carrega nada.

## O modelo é do produto

A skill traz, em [produto/](produto/), os documentos do panorama-graph na versão instalada. O `install.sh` os baixa do repositório do produto.

| Arquivo | O que tem |
|---|---|
| [produto/MODELO.md](produto/MODELO.md) | A referência: os tipos de nó e de relação, os pares válidos, as propriedades, os valores fixos, as receitas de chave, a estrutura organizacional, os níveis de domínio, os tipos e os canais, as versões de APIs e tópicos, de onde vem cada fato, a tabela "Quando algo não cabe no modelo" e o que mudou em cada versão |
| [produto/ADAPTADOR.md](produto/ADAPTADOR.md) | Um retrato de exemplo para cada relação, com as regras dela |
| [produto/PROVENIENCIA.md](produto/PROVENIENCIA.md) | Fonte, escopo, estado (`observed`, `inferred`, `confirmed`) e evidência de cada afirmação |

Responda sempre pela versão instalada, e cite a seção do `MODELO.md`. Se `produto/` não existir, a skill foi copiada sem o instalador. Peça à pessoa para rodar o `install.sh`, ou leia `api/MODELO.md` em `https://github.com/panorama-graph/panorama-graph`. Com o grafo no ar, `GET /v1/schema` dá o modelo da instância. Se a versão (`modelVersion`) for diferente da do `MODELO.md`, avise.

## As camadas

| Camada | Nós | Responde |
|---|---|---|
| Pessoas e times | `Group`, `OrgLevel`, `Person` | Quem são os times, como se organizam, quem está em cada um e quem lidera |
| Negócio | `Domain`, `DomainLevel`, `System` | Em que área do negócio cada coisa está e que capacidade ela entrega |
| Software | `Component`, `ComponentType`, `Repository`, `Technology`, `Library` | O que se implanta, qual o papel de cada coisa na arquitetura, onde está o código, com que é feito e de que depende |
| Canais | `Channel`, `ChannelType` | Por onde o usuário chega e que componentes cada canal entrega |
| Interfaces | `Api`, `Endpoint`, `Topic`, `Contract` | Quem oferece o quê, quem chama quem, quem publica e quem assina, e o contrato de cada interface |
| Dados | `Dataset` | Que tabelas e coleções existem, quem as define, quem lê e quem escreve |
| Infraestrutura | `Environment`, `Resource` | Onde as coisas rodam, em que versão, que bancos, brokers e gateways existem e quem os usa |

O que liga as camadas são as relações: `OWNED_BY` (de quem é), `PART_OF` (onde está), `OF_TYPE` (de que tipo é), `PROVIDES` e `CONSUMES` (que interface oferece e consome), `DEPLOYED_IN` (onde roda). A tabela completa, com os pares, está no [MODELO.md](produto/MODELO.md#relações).

## Princípios

1. **Uma coisa, um nó, uma chave.** A chave segue a receita do tipo, e é ela que faz duas fontes falarem da mesma coisa. Duas chaves para a mesma coisa viram dois nós (resolve-se com apelido ou mescla, sem recarregar).
2. **O que pode divergir é relação.** Dono, versão, stack e sistema são relações, para que duas fontes que discordam apareçam lado a lado. Nas propriedades do nó ficam só o nome, a descrição e o subtipo.
3. **O vocabulário da organização é nó, não valor fixo.** Os níveis da estrutura, os de domínio, os tipos de componente e os tipos de canal têm o nome que a organização usa. Fixos são só os valores com que o produto decide alguma coisa: a natureza do componente (`kind`), o estágio do ambiente, o alcance de um tipo.
4. **O modelo é fechado.** Um conceito sem lugar não vai para `description` nem para `name`. Ou ele já tem lugar (veja "Quando algo não cabe no modelo" no [MODELO.md](produto/MODELO.md#quando-algo-não-cabe-no-modelo)), ou o modelo muda numa versão nova do produto.
5. **Só fatos que uma fonte afirma.** Opinião, plano e documentação (o público de um canal, um ADR, um SLA) não são fatos do grafo: ficam na documentação.

## Como responder

**Uma pergunta pontual** ("como represento um BFF?", "uma fila é tópico?"):
- responda com o nó, as relações e as propriedades;
- dê um exemplo com chaves no formato da receita;
- diga a seção do `MODELO.md` que sustenta a resposta.

As decisões mais comuns estão em [referencias/decisoes.md](referencias/decisoes.md).

**Desenhar a modelagem de uma organização** (o catálogo, a estrutura, os tipos):
1. **O vocabulário.** Pergunte como a organização chama os níveis da estrutura, os de domínio, os tipos de componente e os canais, e quais fontes os definem (o diretório, o catálogo, a arquitetura de referência).
2. **As perguntas.** Pergunte o que as pessoas querem saber pelo grafo. Para cada pergunta, [referencias/perguntas.md](referencias/perguntas.md) diz que fatos ela exige e que consulta a responde. Um fato que nenhuma pergunta usa pode ficar para depois.
3. **O mapa.** Monte o mapa de modelagem, um conceito da organização por linha. O formato está em [exemplos/mapa-de-modelagem.md](exemplos/mapa-de-modelagem.md).
4. **As lacunas.** O que não cabe no modelo, e o que cabe mas nenhuma fonte afirma. Uma lacuna é dita, e não preenchida com um valor padrão.

**Revisar a modelagem de um grafo no ar** (as ferramentas MCP ou as consultas da API):
- `architecture_overview` e `components_list` mostram componentes sem dono, sem sistema ou sem tipo;
- `component_types` mostra a árvore de tipos e o alcance;
- `domain_map` mostra a árvore de domínios;
- `org_structure` mostra os grupos sem nível;
- `fact_divergences` mostra onde as fontes discordam;
- `nodes_find` acha duplicados: a mesma coisa com duas chaves.

Diga o que falta e qual fonte deveria afirmar, sem propor carga manual para esconder a lacuna.

## Saída

- **Pergunta pontual:** a resposta, com o exemplo e a seção do `MODELO.md`.
- **Desenho:** o mapa de modelagem (conceito da organização, nó ou relação, chave de exemplo, o sistema da organização que afirma) e a lista de lacunas, para a pessoa revisar antes de qualquer carga ou adaptador.
