---
name: panorama-graph-adaptador
description: Implementa um adaptador do panorama-graph, um programa que lê uma fonte da organização (diretório de pessoas, catálogo de serviços, CMDB, inventário da nuvem, um build que não é Gradle, um registro de contratos) e publica os fatos dela no grafo a cada execução, pela ingestão da API (POST /v1/ingest). Em TypeScript, com o SDK @panorama-graph/sdk; em outra linguagem, direto pelo REST. Ajuda a escolher a fonte e o escopo, mapear a fonte para os nós, relações e chaves do modelo, escrever a tradução como função pura, tratar as respostas da API, testar contra uma instância local e colocar o adaptador para rodar. Use quando alguém quer manter um assunto do grafo atualizado a partir de uma fonte que nenhum adaptador do produto lê. Para uma carga avulsa, sem programa, use a skill panorama-graph-ingestao.
---

# Adaptador do panorama-graph

Um adaptador lê uma fonte e publica o que ela afirma, um **retrato** por fonte e escopo. Cada execução manda o retrato inteiro, e não um delta: o que a fonte deixou de afirmar vira `stale` sozinho. Por isso o adaptador é simples. Ele não guarda estado, não compara com o grafo e não apaga nada.

```
fonte ──ler──▶ dados da fonte ──traduzir (função pura)──▶ retrato ──POST /v1/ingest──▶ grafo
```

## O contrato é do produto

A skill traz, em [produto/](produto/), os documentos do panorama-graph na versão instalada. O `install.sh` os baixa do repositório do produto. Leia-os em vez de supor: o modelo muda por versão.

| Arquivo | O que tem | Quando ler |
|---|---|---|
| [produto/ADAPTADOR.md](produto/ADAPTADOR.md) | O ciclo de uma carga, a forma do retrato, as respostas da API, fonte e escopo, as receitas de chave e um retrato de exemplo para cada relação | Sempre, antes de desenhar o adaptador |
| [produto/MODELO.md](produto/MODELO.md) | Os tipos de nó e de relação, os pares válidos, as propriedades, os valores fixos, o que é configuração da organização e onde cada conceito comum entra ("Quando algo não cabe no modelo") | Ao mapear a fonte para o modelo |
| [produto/PROVENIENCIA.md](produto/PROVENIENCIA.md) | Fonte, escopo, estado e evidência de cada afirmação | Ao decidir `state` e evidência |
| [produto/SDK.md](produto/SDK.md) | O SDK em TypeScript: cliente, receitas de chave, erros, autenticação e versões | Adaptador em TypeScript |
| [produto/key-recipes.json](produto/key-recipes.json) | Os casos das receitas de chave, que todo produtor precisa reproduzir | Adaptador sem o SDK: é o teste das chaves |

Se `produto/` não existir, a skill foi copiada sem o instalador. Peça à pessoa para rodar o `install.sh` do repositório das skills, ou leia os documentos em `https://github.com/panorama-graph/panorama-graph` (`api/` e `sdks/`).

## Regras

1. **Fonte só de leitura.** O adaptador lê a fonte com a menor permissão que existir. Nunca escreve nela.
2. **Nada inventado.** O adaptador publica o que a fonte afirma, com evidência que aponta para o registro dela. O que a fonte não resolve (uma linha sem identificador, um dono que não é time) fica de fora e vira aviso na saída. Nunca completa um campo com um valor padrão, uma dedução ou o nome do repositório.
3. **Genérico.** Nenhum nome de organização, cluster, tenant ou URL no código: tudo é configuração (variáveis de ambiente ou argumentos). O teste usa dados de exemplo (`example.com`).
4. **Uma fonte e um escopo por retrato, sempre os mesmos.** O nome da fonte aparece nas consultas ao lado de cada fato. Trocar o nome é começar outra fonte. Um par fonte e escopo que já tem dono (os adaptadores do produto) não é reusado. Veja [referencias/desenho.md](referencias/desenho.md).
5. **Retrato completo.** Tudo o que a fonte afirma no escopo vai em cada envio. Uma leitura parcial (paginação que falhou, um tempo esgotado) não é enviada: o que faltou viraria `stale`.
6. **Chaves pelas receitas.** É a chave que faz duas fontes falarem do mesmo nó. Com o SDK, use as funções de chave dele. Sem ele, reproduza as receitas e passe nos casos de `key-recipes.json`.
7. **O modelo confere antes do envio.** O adaptador compara a versão do modelo da API com a dele e para com erro se forem diferentes. Nada é enviado.
8. **Segredos fora do retrato e do log.** Token da API e credenciais da fonte vêm do ambiente. Do que a fonte devolve, só vai ao retrato o que o modelo tem: nunca senha, connection string ou o JSON inteiro num `description`.
9. **Confirmação antes de gravar numa instância que não é de teste.** Durante o desenvolvimento, use `dryRun` ou uma instância local. O primeiro envio real é decisão da pessoa.

## Entradas

Pergunte o que faltar:
- **A fonte:** o sistema, como ele é lido (API, export, CLI, arquivo no repositório) e com que acesso.
- **O assunto:** que perguntas o grafo deve responder com ela. Mapeie para os nós e relações pelo [MODELO.md](produto/MODELO.md). O que o modelo não tem não entra (veja "Quando algo não cabe no modelo").
- **A linguagem:** TypeScript usa o SDK ([referencias/sdk.md](referencias/sdk.md)). Outra linguagem usa o REST ([referencias/rest.md](referencias/rest.md)). Escolha a linguagem da fonte: um adaptador que lê um build Maven vive bem como plugin Maven.
- **Onde roda:** agendado (cron, job do CI, CronJob no cluster) ou disparado por um evento da fonte (o fim de um build, um webhook).
- **A instância do grafo:** a URL para testar (local ou de homologação) e se ela exige token.

## Fases

### 1. Desenho

Siga [referencias/desenho.md](referencias/desenho.md). Saem dela:
- a fonte e o escopo;
- a tabela de mapeamento da fonte para o modelo (cada registro da fonte, o nó ou a relação, a chave, as propriedades e a evidência);
- o que fica de fora, e por quê.

Mostre o desenho à pessoa antes de escrever código. É ali que se corrige um escopo errado, que custaria `stale` em massa depois.

### 2. Tradução

Escreva a tradução como uma **função pura**: recebe os dados lidos da fonte, o escopo e o `observedAt`, e devolve o retrato e os avisos. Sem rede, sem relógio, sem variável de ambiente. Assim o teste confere o retrato inteiro, e a leitura da fonte fica separada.

- Um nó por chave e uma relação por tipo e pontas. Repetição recusa o retrato inteiro: deduplique na tradução e avise.
- Propriedades só as do tipo no modelo, com os valores fixos dele. Valor vazio fica de fora, em vez de virar texto vazio.
- Um nó só precisa estar em `nodes` quando a fonte afirma alguma propriedade dele. Para só ligar, basta a chave na relação.
- Evidência em cada fato: o identificador do registro na fonte (`users/maria.silva`, `grupos.csv#L3`), com o `evidenceBase` do retrato (a URL da fonte) quando houver.
- `state` é `observed` para o que o programa lê de uma fonte determinística. Um adaptador que usa um modelo de IA para decidir fatos manda `inferred`.

O exemplo em [exemplos/adaptador-diretorio/](exemplos/adaptador-diretorio/) é um adaptador completo e pequeno, em TypeScript com o SDK: lê um export do diretório em CSV e publica os níveis, os grupos e as pessoas.

### 3. Envio

O ciclo, igual em qualquer linguagem:
1. conferir o modelo (`assertModel()` no SDK, `GET /v1/schema` no REST);
2. ler a fonte inteira do escopo, e parar se a leitura falhou;
3. traduzir;
4. enviar (com `dryRun` quando pedido);
5. tratar a resposta pelo `code`, e não pela mensagem.

| Resposta | O adaptador |
|---|---|
| Gravado | Imprime as contagens (`created`, `updated`, `unchanged`, `stale`, `referenced`) e sai com `0` |
| `outdated_snapshot` (`409`) | Não é erro: a API já tem um retrato mais novo do escopo. Sai com `0` |
| `invalid_snapshot` (`422`), `invalid_request` (`400`) | Erro do adaptador. Imprime `details.errors` e sai com `2`. Não tenta de novo |
| `unauthorized` (`401`), `forbidden` (`403`) | Token ausente, inválido ou sem permissão para a fonte. Sai com `1` |
| `5xx`, falha de rede | Tenta de novo o mesmo retrato, com espera crescente. A carga é idempotente |

Os detalhes de cada linguagem estão em [referencias/sdk.md](referencias/sdk.md) e [referencias/rest.md](referencias/rest.md).

### 4. Testes

Siga [referencias/testes.md](referencias/testes.md):
- a tradução com dados de exemplo;
- as chaves contra `key-recipes.json`;
- o retrato contra o modelo, por dry-run numa instância local;
- a segunda carga só com `unchanged`;
- o fim de um escopo.

### 5. Operação

- **Configuração:** URL da API em `GRAPH_API_URL` e token em `GRAPH_TOKEN`, como nos adaptadores do produto. O resto (tenant, cluster, credenciais da fonte) também por ambiente.
- **Saída:** `0` publicado (ou retrato mais antigo), `1` erro de uso, de leitura ou de modelo, `2` retrato recusado. O agendador alerta em `1` e `2`.
- **`--dry-run`:** confere na API e imprime as contagens e as mudanças, sem gravar. É o primeiro passo em cada ambiente novo.
- **Token:** uma chave de API da instância (`pgk_…`) restrita às fontes do adaptador, ou o OIDC do CI quando a instância confia nele. Nunca o token de uma pessoa.
- **Frequência:** a da mudança da fonte. Um diretório muda por dia, um build a cada commit. Enviar o mesmo retrato de novo é barato (só `unchanged`), mas não ajuda.
- **Fim de um escopo:** uma parte que deixou de existir (um namespace removido, um tenant desativado) recebe um retrato vazio. Um componente que saiu de todas as fontes é aposentado com `POST /v1/scopes/retire` (veja o [ADAPTADOR.md](produto/ADAPTADOR.md#o-ciclo-de-uma-carga)).
- **Versão do modelo:** quando a API sobe de versão, o adaptador para com erro até ser atualizado (o SDK novo, ou as listas de valores fixos no REST). Isso é de propósito.

## Saída

- O código do adaptador, com a tradução separada da leitura e do envio.
- Os testes e os dados de exemplo.
- Um README do adaptador com: o que lê e com que permissão, a fonte e o escopo, a tabela de mapeamento, o que fica de fora, a configuração e as saídas.
- O resultado do dry-run contra a instância de teste, mostrado à pessoa.
