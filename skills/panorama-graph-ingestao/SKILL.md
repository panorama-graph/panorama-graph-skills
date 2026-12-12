---
name: panorama-graph-ingestao
description: Carrega no panorama-graph o que um componente diz de si, pela ingestão nativa da API (POST /v1/ingest), lendo o repositório dele sem modificar nada. Identidade, stack, dependências declaradas, APIs oferecidas e chamadas, eventos, dados, contratos de consumidor e a infraestrutura que ele usa (o motor do banco, do broker e do cache). Conhece o modelo do grafo e explica o que pode ser importado de um componente. Descobre cada fato com evidência, monta os retratos (fonte, escopo, nós e relações), confere por dry-run e envia só com confirmação. Use quando alguém quer levar um componente ao grafo sem um adaptador pronto, ou saber o que dá para importar dele.
---

# Ingestão no panorama-graph

O grafo guarda fatos: nós (componente, API, time, banco) e relações entre eles. Cada fato é afirmado por uma **fonte**, num **escopo**, com **evidência**. Esta skill lê **um componente** (o repositório dele) e monta o que ele diz de si no formato da API, um retrato por escopo, com a fonte de quem importa. Depois envia os retratos ao `POST /v1/ingest`. Para outro componente, rode de novo.

A organização e os ambientes (times, donos, catálogo, servidores, rotas, o que roda em cada ambiente e a instância que o componente usa em cada um) ficam com outras fontes ([referencias/o-que-importar.md](referencias/o-que-importar.md#o-que-fica-com-outras-fontes)).

A skill depende só da API do produto. Não usa adaptador, plugin nem receptor.

O grafo recebe fatos de muitas fontes, e esta carga é uma delas. A fonte dos retratos é quem fez a importação, com um nome que a pessoa escolhe. Se um adaptador ou outra carga já afirma o mesmo fato, as afirmações ficam lado a lado, cada uma com a sua fonte, e as divergências aparecem.

## O modelo

A skill traz, em [produto/](produto/), os documentos do panorama-graph na versão instalada. O `install.sh` os baixa do repositório do produto.

| Arquivo | O que tem | Quando ler |
|---|---|---|
| [produto/MODELO.md](produto/MODELO.md) | Os tipos de nó e de relação, os pares válidos, as propriedades, os valores fixos, as receitas de chave, as versões de APIs e tópicos, e o que fazer quando algo não cabe | Sempre, antes de montar o primeiro retrato |
| [produto/ADAPTADOR.md](produto/ADAPTADOR.md) | O retrato campo a campo, fonte e escopo, as respostas da API e um exemplo de carga para cada relação | Ao montar cada retrato, e em toda dúvida sobre uma relação |
| [produto/PROVENIENCIA.md](produto/PROVENIENCIA.md) | Como o grafo trata afirmações, `stale` e conflitos | Para explicar à pessoa o que a carga muda |
| [produto/key-recipes.json](produto/key-recipes.json) | Os casos de teste das receitas de chave (entrada → chave) | Para conferir uma chave em caso de dúvida |

**Na execução, quem manda é a instância.** O `GET <api>/v1/schema` descreve o modelo que ela aceita, com as propriedades, os valores e os pares de cada relação. Compare o `modelVersion` com a versão no topo da tabela do `produto/MODELO.md` ("Modelo versão N"). Se forem diferentes, siga o `/v1/schema` e avise a pessoa que a skill está em outra versão (`./install.sh` de novo atualiza).

## Regras

1. **O componente é só de leitura.** Nenhum comando escreve, commita, instala ou roda algo no repositório. Só valem leituras: ler arquivos e consultar o git. Rodar o build ou uma ferramenta no projeto só com a permissão da pessoa, e com a saída fora do repositório.
2. **Nada sem evidência.** Cada fato aponta onde foi visto: `repo@commit:caminho#L42`, ou o arquivo que a pessoa deu. Sem evidência, o fato fica de fora e vai para o `LACUNAS.md`.
3. **Nada inventado.** Não deduza dono pelo nome do repositório, tipo do componente (BFF, serviço de domínio) pelo nome ou pelo código, versão por convenção nem tópico pelo nome da classe. Placeholder sem valor (`${...}`), caminho montado em execução e tipo genérico sem resolução são lacunas, com o trecho.
4. **A fonte é quem importa.** Todos os retratos da carga levam a mesma `source`: o nome que identifica quem fez a importação, combinado com a pessoa ([Entradas](#entradas)). Não use o nome de um assunto nem o de uma fonte de outro produtor: o envio substituiria o retrato dele. O escopo é o do assunto ([referencias/o-que-importar.md](referencias/o-que-importar.md)), e todos os assuntos de um escopo vão num retrato só.
5. **O estado é de quem decidiu o fato.** Se uma ferramenta determinística gerou os fatos (um inventário de dependências gerado por uma ferramenta, convertido por script, sem escolha do agente), o retrato é `observed`. Se o agente leu o código ou a configuração e ele mesmo decidiu o relacionamento (um cliente HTTP, um tópico, um dono), o retrato é `inferred`, e só uma pessoa confirma. O estado vale para o retrato inteiro: com um fato decidido pelo agente, o retrato todo é `inferred`. Na dúvida, `inferred`.
6. **As chaves pelas receitas** do modelo. Com o grafo no ar, procure antes se o nó já existe e reaproveite a chave dele (fase 4).
7. **Sem segredos.** Nenhuma senha, token ou string de conexão completa entra num retrato. De um banco, só o servidor e o nome; de uma URL de repositório, nada antes do host.
8. **Retrato completo.** Cada envio substitui o retrato anterior da mesma fonte e escopo, e o que ficou de fora vira `stale`. Um `stale` que ninguém esperava no dry-run quer dizer que falta algo no retrato.
9. **Nada é gravado sem confirmação.** Mostre o dry-run e as lacunas, e só envie quando a pessoa disser que pode.

## Entradas

Pergunte só o que não estiver claro:

- **A API.** O padrão é `http://localhost:3200` (`GRAPH_API_URL`). O token vai em `GRAPH_TOKEN` quando a instância exige: veja a fase 1.
- **O componente.** O caminho do repositório (ou da pasta dele, num monorepo).
- **O que importar.** Os assuntos do componente, ou "tudo o que der".
- **O nome da fonte.** Quem está importando, como a pessoa quer ver no grafo (ex.: `levantamento-arquitetura`): minúsculas, dígitos e hífen. É o mesmo em todas as rodadas, para que cada uma substitua a anterior. Se o `sources_status` já tem esse nome com outro `producer`, escolha outro.
- **Onde gravar a carga.** O padrão é `./carga-grafo`, fora dos repositórios lidos.

## Saída

```
carga-grafo/
  retratos/<fonte>--<escopo>.json   # um retrato por escopo, o corpo do POST /v1/ingest
  DESCOBERTA.md                     # cada fato com a evidência
  LACUNAS.md                        # o que precisa de uma pessoa para confirmar
```

Um retrato só existe se houver de onde tirá-lo. Um retrato vazio diz ao grafo que, naquele escopo, a fonte não vê mais nada. Um retrato ausente diz que a fonte não foi lida. Um exemplo completo, que passa no dry-run, está em [exemplos/carga-grafo/](exemplos/carga-grafo/).

## Fases

### 1. Conhecer a instância

- `GET <api>/v1/schema`: o modelo e a versão (veja [O modelo](#o-modelo)).
- `GET <api>/v1/auth/me`:
  - `mode: anonymous` é uma instância sem login;
  - `mode: sso` exige token em tudo;
  - mesmo no modo anônimo, a escrita pode exigir o token de ingestão.
  
  O dry-run da fase 6 dá `401` se faltar o token. Peça o token à pessoa e use-o só pela variável `GRAPH_TOKEN`, sem gravá-lo em arquivo.
- `sources_status` (`POST <api>/v1/queries/sources_status`, ou a ferramenta do MCP `panorama-graph`): as fontes e escopos que já existem, de quem são (`producer`) e de quando é a última carga. Ele mostra se esta fonte já carregou antes (a carga nova substitui a anterior, escopo a escopo) e que outras fontes já falam dos mesmos componentes.

### 2. Combinar o que importar

Olhe a raiz do componente (o build, a configuração, os arquivos de implantação que ele versiona) e cruze com os assuntos em [referencias/o-que-importar.md](referencias/o-que-importar.md). Mostre à pessoa uma tabela com assunto, escopo, de onde virá e o que falta, e combine o nome da fonte. Se ela pedir algo da organização ou dos ambientes, ou algo que não cabe no modelo, explique de onde isso vem.

### 3. Descobrir

Siga [referencias/descoberta.md](referencias/descoberta.md): o que ler, como descobrir a stack do componente e o que não depende dela. O que depende da stack (build, bibliotecas, API, chamadas, eventos, dados) está no arquivo dela, em [referencias/descoberta/](referencias/descoberta/): leia só o da stack do componente.

Anote cada fato no `DESCOBERTA.md`, com a evidência. Anote também o commit lido e se há mudanças não commitadas. A evidência é do commit, então avise quando houver mudanças fora dele.

Sempre que achar a versão de uma API, de uma operação ou de um tópico, em qualquer padrão, leve-a à carga. O grafo guarda um nó por versão ([produto/MODELO.md](produto/MODELO.md#versões-de-apis-e-tópicos)).

### 4. Reaproveitar o que o grafo já tem

Antes de fechar as chaves, com o grafo no ar:

- **`nodes_find`** (`{ "text": "<nome>" }`) para o componente, cada serviço que ele chama, cada tópico e cada tecnologia (o framework da stack, o motor do banco e do broker). Se o nó já existe com outra chave, use a existente.
- **`api_consumers`** (`{ "target": "api:<serviço>/http" }`). Se algum consumidor chama a API por outro nome de serviço, um dos lados está errado. Registre no `LACUNAS.md` e não renomeie o consumidor.
- **`nodes_find`** (`{ "text": "<serviço>", "types": ["Api", "Topic"] }`): as versões que o grafo já conhece. Se os consumidores chamam uma versão que o provedor não tem, procure de novo no provedor. Se não achar, registre a lacuna.

### 5. Montar os retratos

Siga [referencias/retratos.md](referencias/retratos.md): um arquivo por escopo, com o `observedAt`, a evidência, as chaves e as propriedades do modelo. Para cada relação, confira os pares e o exemplo em [produto/ADAPTADOR.md](produto/ADAPTADOR.md#relações-uma-a-uma).

### 6. Conferir

```sh
<skill>/scripts/enviar.sh --dry-run carga-grafo
```

A API confere cada retrato como numa carga de verdade e não grava nada. Antes, o script confere se a API tem o dry-run. Uma versão antiga ignoraria o parâmetro e gravaria, então nesse caso o script para sem enviar nada, e a API precisa ser atualizada. O dry-run devolve, por retrato, quantos nós e relações seriam criados, alterados, mantidos e tirados (`stale`), e a lista do que mudaria: o script mostra cada fato alterado (`~`, com o valor de antes) e cada um que viraria `stale` (`-`). Trate assim:

- **`422 invalid_snapshot`:** `details.errors` diz o fato e o motivo (propriedade, valor ou par fora do modelo, ou fato sem evidência). Corrija o retrato ou leve o fato para as lacunas.
- **`409 outdated_snapshot`:** o escopo já tem um retrato mais novo desta fonte. Ou o nome da fonte é o de outro produtor (escolha outro com a pessoa), ou o `observedAt` ficou para trás (use o momento da leitura).
- **Cada fato `-` (viraria `stale`):** é o que o retrato anterior da mesma fonte e escopo afirmava e este não repete. Confira um por um: ou a coisa deixou mesmo de existir na fonte (siga, e diga à pessoa o que sai), ou faltou na leitura (volte à fase 4 e leia de novo). Nunca envie um `stale` sem saber qual dos dois é.
- **Cada fato `~` (mudaria):** confira se a evidência ou a propriedade nova é a certa. Uma linha de código que só andou é normal; um valor diferente pede a evidência.
- **`referenced`:** nós que ninguém declarou ainda. É normal para o que outra fonte declara (a API de outro componente, uma tecnologia). Se o nó já existe com outra chave, a chave está errada.

### 7. Enviar, com confirmação

Mostre à pessoa:

- o resumo do dry-run por retrato, com o estado (`observed` ou `inferred`) e o motivo;
- o `LACUNAS.md`;
- de cada assunto, de onde vieram os fatos.

Só com a confirmação:

```sh
<skill>/scripts/enviar.sh carga-grafo
```

Rode de novo. A segunda vez deve vir só com `unchanged` (`=`), porque a carga é idempotente com o mesmo `observedAt`.

Cada retrato gravado mostra o id da carga. Na página Fontes do console, a carga abre com o que ela mudou, e quem cura confirma ou rejeita ali os fatos inferidos. Pelo MCP ou pelo REST, a mesma lista vem de `load_get` com o id.

Depois, abra a ficha do componente no console, ou use `component_get`. Confira a stack, a API, as chamadas, os eventos e os bancos, cada um com a fonte.

## Relatório final

Diga à pessoa:

- **O que foi importado**, por assunto: a identidade, a stack, as dependências, as APIs e as versões delas, os endpoints, as chamadas, os tópicos, os dados e a infraestrutura.
- **As lacunas que ficaram** e o que a pessoa precisa decidir.
- **Que esta carga não acompanha as fontes.** Ela é um retrato do que foi lido, e não se atualiza sozinha: uma nova rodada, com o mesmo nome de fonte, a substitui. Para acompanhar sem rodadas, o caminho é adotar os adaptadores (guia de adoção do panorama-graph), que publicam com as fontes deles, ao lado desta carga.
