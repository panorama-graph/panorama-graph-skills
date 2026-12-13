# panorama-graph-skills

Skills para agentes de IA (Claude Code, Copilot no VS Code e outros que leem o formato aberto de Agent Skills) que trabalham com o panorama-graph. Cada skill fica numa pasta em [skills/](skills/), com um `SKILL.md` e os arquivos de apoio.

| Skill | O que faz | Requisitos |
|---|---|---|
| [panorama-graph-ingestao](skills/panorama-graph-ingestao/SKILL.md) | Ensina o agente a levar **um componente** ao grafo pela ingestão nativa da API (`POST /v1/ingest`), lendo o repositório dele **sem modificar nada**: identidade, stack, dependências, API, chamadas, eventos, dados, contratos e a infraestrutura que ele usa (o motor do banco, do broker e do cache). Conhece o modelo e explica o que pode ser importado de um componente. Descobre os fatos com evidência, monta um retrato por escopo, com a fonte de quem importa, confere por dry-run e envia com confirmação | A API do grafo no ar, numa versão com dry-run na ingestão; `curl` e `jq` |
| [panorama-graph-modelo](skills/panorama-graph-modelo/SKILL.md) | Explica os conceitos do modelo e ajuda a decidir **como representar a organização** no grafo: domínio, sistema ou componente; natureza (`kind`) ou tipo da organização; canal ou componente; times e níveis; APIs, tópicos e versões; recursos, bancos e datasets. Liga cada pergunta da organização aos fatos que ela exige e à consulta que a responde, e entrega um mapa de modelagem com as lacunas. Não carrega nada | Nenhum; com o grafo no ar, revisa a modelagem pelas consultas |
| [panorama-graph-adaptador](skills/panorama-graph-adaptador/SKILL.md) | Ajuda a **implementar um adaptador**: um programa que lê uma fonte da organização (diretório, catálogo, CMDB, inventário da nuvem) e publica os fatos dela no grafo a cada execução. Em TypeScript, com o SDK `@panorama-graph/sdk`; em outra linguagem, pelo REST. Cobre a escolha da fonte e do escopo, o mapeamento para o modelo, a tradução como função pura, o tratamento das respostas, os testes e a operação. Traz um adaptador de exemplo completo | Node.js 22 para o exemplo; a API do grafo no ar para o dry-run |
| [panorama-graph-carga-manual](skills/panorama-graph-carga-manual/SKILL.md) | Alimenta o grafo com a arquitetura real de repositórios que ainda não usam os adaptadores, **sem modificar os projetos**: o agente explora cada repositório, gera o pacote `build/architecture` de cada componente (pelo plugin Gradle aplicado por init script, quando dá, e pela leitura do código no que faltar) e o YAML do `graph-seed` para a organização, valida por dry-run e importa com confirmação | Uma instância do grafo no ar (API e `graph-receiver`), `curl` e `jq`; `docker` com a imagem dos adaptadores (ou `GRAPH_SEED`) para a organização; para projetos Gradle, o plugin publicado num repositório Maven |
| [panorama-graph-agente](skills/panorama-graph-agente/SKILL.md) | Ajuda a **usar e estender o [panorama-graph-agent](https://github.com/panorama-graph/panorama-graph-agent)**, a CLI que lê o código dos componentes de um recorte do grafo e propõe os retratos deles: instalar, configurar o LLM, o grafo e o GitLab, conferir, analisar, revisar a execução e enviar com a confirmação de uma pessoa; e o que a organização acrescenta (documentos de contexto, fontes próprias em TypeScript, MCPs de leitura, um cliente de LLM próprio), num repositório de extensão | Node.js 22.18+; o agente e as skills de ingestão e de modelo instaladas |

A **ingestão** é a skill geral: ela só depende da API e de nenhuma outra peça. A **carga manual** gera os artefatos de build e os envia pelo receptor, com a mesma tradução que o plugin Gradle usa. Vale quando se quer o mesmo resultado que o plugin vai dar, em projetos Gradle.

A ingestão e a carga manual são para experimentar o grafo. A carga é um retrato do commit lido e não acompanha o código: para isso, adote os adaptadores ([guia de adoção](https://github.com/panorama-graph/panorama-graph/blob/main/ADOCAO.md)) ou, para uma fonte que nenhum deles lê, escreva um com a skill de adaptador. A carga manual usa as mesmas fontes e os mesmos escopos dos adaptadores, e o primeiro envio real a substitui. A ingestão publica com a fonte de quem importa: os adaptadores publicam ao lado dela, e uma nova rodada da ingestão substitui a anterior.

## Instalação

```bash
git clone https://github.com/panorama-graph/panorama-graph-skills.git && cd panorama-graph-skills
./install.sh                          # todas as skills; pergunta para quais formatos
./install.sh --project ~/meu-repo     # no repositório, para o time inteiro
./install.sh --link --claude          # link para esta pasta: um git pull já atualiza a skill
```

| Formato | Diretório | Quem lê |
|---|---|---|
| `claude` | `~/.claude/skills` | Claude Code |
| `agents` | `~/.agents/skills` | Diretório genérico de Agent Skills: Copilot no VS Code e outros agentes |

Com os dois, a skill é copiada para `~/.agents/skills` e `~/.claude/skills/<skill>` vira um link para ela. `./install.sh --help` lista as opções (`--list`, `--uninstall`).

As skills de ingestão, de adaptador e de modelo trazem os documentos do modelo do [panorama-graph](https://github.com/panorama-graph/panorama-graph): `MODELO.md`, `ADAPTADOR.md`, `PROVENIENCIA.md`, os casos das receitas de chave e o README do SDK (como `SDK.md`). O instalador os baixa (com `curl`) para `skills/<skill>/produto/`. `--product-ref <tag>` fixa a versão, e `--product-dir <pasta>` copia de uma cópia local do produto.

A skill de carga manual usa os schemas dos formatos de build, que são do [repositório dos adaptadores](https://github.com/panorama-graph/panorama-graph-adapters/tree/main/schemas): o instalador os baixa (com `curl` e `tar`) para `skills/<skill>/schemas/` e os leva junto na cópia. Por padrão vêm do `main`; `--schemas-ref <tag>` fixa uma versão, e `--schemas-dir <pasta>` copia de uma cópia local dos adaptadores, sem rede. No Windows, rode o instalador pelo Git Bash.

## Uso

Para a ingestão, peça ao agente, por exemplo: "o que dá para importar no panorama-graph do componente em `~/projetos/loja/orders-api`?" ou "carregue no grafo as APIs, as chamadas e os eventos do `checkout-api`". O agente olha o componente, combina o recorte, descobre, gera os retratos em `./carga-grafo/retratos`, confere, mostra as lacunas e pede confirmação antes de enviar. Um exemplo completo está em [exemplos/carga-grafo/](skills/panorama-graph-ingestao/exemplos/carga-grafo/). Sem o agente:

```bash
skills/panorama-graph-ingestao/scripts/enviar.sh --dry-run carga-grafo
GRAPH_API_URL=http://graph-api.interno:3200 GRAPH_TOKEN=... skills/panorama-graph-ingestao/scripts/enviar.sh carga-grafo
```

Para a carga manual, peça ao agente, por exemplo: "carregue no panorama-graph os repositórios em `~/projetos/loja`, sem mexer neles". Ele segue a skill: descobre, gera em `./carga-grafo`, valida, mostra as lacunas e pede confirmação antes de importar. Um exemplo completo da pasta gerada está em [exemplos/carga-grafo/](skills/panorama-graph-carga-manual/exemplos/carga-grafo/).

Para importar uma pasta de carga sem o agente:

```bash
skills/panorama-graph-carga-manual/scripts/importar.sh --dry-run carga-grafo
RECEIVER_URL=http://graph-receiver.interno:3210 GRAPH_API_URL=http://graph-api.interno:3200 \
  skills/panorama-graph-carga-manual/scripts/importar.sh carga-grafo
```

Para a modelagem, pergunte ao agente, por exemplo: "como represento um BFF e o app no grafo?" ou "desenhe como a nossa estrutura de tribos, domínios e camadas entra no panorama-graph". Ele responde pelo `MODELO.md` da versão instalada e, no desenho, entrega o mapa de modelagem e as lacunas. Um exemplo está em [exemplos/mapa-de-modelagem.md](skills/panorama-graph-modelo/exemplos/mapa-de-modelagem.md).

Para um adaptador, peça ao agente, por exemplo: "escreva um adaptador que publique no panorama-graph os times e as pessoas do nosso Entra ID" ou "quero manter os donos e os domínios do CMDB atualizados no grafo, em Python". Ele segue a skill: desenha a fonte, o escopo e o mapeamento e os mostra antes do código; escreve a tradução como função pura, com testes; e confere o retrato por dry-run numa instância de teste. O exemplo completo, em TypeScript com o SDK, está em [exemplos/adaptador-diretorio/](skills/panorama-graph-adaptador/exemplos/adaptador-diretorio/):

```bash
cd skills/panorama-graph-adaptador/exemplos/adaptador-diretorio
npm install && npm run lint && npm test
GRAPH_API_URL=http://localhost:3200 DIRETORIO_DIR=fixtures TENANT=example npm start -- --dry-run
```

Para o agente de análise, peça, por exemplo: "rode o panorama-agent no sistema checkout e me mostre o que ele propõe" ou "escreva uma fonte do panorama-agent que leia o nosso registro de filas". A skill roda o `check`, a análise e a revisão, e só envia ao grafo quando a pessoa pedir. Nas extensões, ela escreve o contexto, a fonte e a configuração, e compara uma análise antes e depois. O exemplo de repositório de extensão está em [exemplos/extensao/](skills/panorama-graph-agente/exemplos/extensao/):

```bash
cd skills/panorama-graph-agente/exemplos/extensao
npm install && npm run lint && npm test
npm run check
```
