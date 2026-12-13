---
name: panorama-graph-agente
description: Ajuda a usar e estender o panorama-graph-agent (comando panorama-agent, pacote @panorama-graph/agent), a CLI agêntica que lê o código dos componentes de um recorte do grafo e propõe os retratos deles (fonte agent-code-analysis, inferred). Cobre instalar, configurar o LLM, o grafo e o GitLab, conferir com check, escolher o recorte, revisar a execução e enviar com a confirmação de uma pessoa. Cobre também o que a organização acrescenta, num repositório de extensão, como documentos de contexto (framework corporativo, convenções), fontes próprias em TypeScript (catálogo, export do APM, registro de filas), MCPs de leitura e um cliente de LLM próprio. Use quando alguém quer rodar o agente, montar a configuração, escrever uma fonte ou um contexto, ligar um MCP ou um provedor de LLM, ou entender uma execução. Para carregar um componente sem o agente, use a panorama-graph-ingestao; para publicar uma fonte com o nome dela, a panorama-graph-adaptador.
---

# Usar e estender o panorama-graph-agent

O `panorama-agent` analisa o código dos componentes de um recorte do grafo. Para cada componente, um analista (um loop com o LLM) lê o repositório no GitLab, as skills, o contexto e as fontes da organização. Ele propõe os fatos que o código mostra: identidade, stack, dependências, API, chamadas, eventos, dados, contratos e a infraestrutura que o componente usa. O programa junta tudo num retrato por componente:

- fonte `agent-code-analysis`;
- escopo `{ component }`;
- estado `inferred`;
- evidência no arquivo e na linha de um commit.

Cada retrato é conferido por dry-run na API. **Nada vai ao grafo sem o `send` e a confirmação de uma pessoa.**

Esta skill ajuda quem roda o agente e quem o estende para a organização. Ela não substitui o agente: a análise é dele. O que entra no grafo, e com que regras, está nas skills `panorama-graph-ingestao` e `panorama-graph-modelo`, que o próprio agente lê.

## Regras

1. **O agente propõe e uma pessoa decide.** Rode `analyze` e mostre o que saiu. O `send` só roda quando a pessoa pedir, depois de ela revisar a execução. Nunca use `send --yes` por conta própria: ele pula a confirmação. Sem terminal, o `send` recusa sem `--yes`; veja [referencias/execucao.md](referencias/execucao.md#enviar).
2. **Segredos no ambiente.** Chaves do LLM, o token do grafo, o do GitLab e os dos MCPs ficam no `.env` de quem roda, ou nas variáveis. Na configuração entram como `${VAR}`. Não escreva valor de segredo em `panorama-agent.config.json`, num documento de contexto nem no código de uma fonte.
3. **Tudo só de leitura.**
   - **GitLab:** token com `read_api` e `read_repository`.
   - **MCPs:** só ferramentas de leitura; sem `tools`, o agente libera só as marcadas como `readOnlyHint`.
   - **Fontes próprias:** só consultam.

   Não proponha ferramenta, fonte ou MCP que escreva em algum sistema.
4. **O contexto diz como ler, não o que concluir.** Um documento de contexto ou o contexto de uma fonte explica o framework, os campos e as convenções. Ele nunca afirma um fato ("o dono do checkout é o time X") nem manda deduzir. Fato sem evidência vira lacuna.
5. **A fonte própria muda a evidência, não a fonte do fato.**
   - O que o analista tira de uma fonte entra no retrato da análise, com a fonte `agent-code-analysis` e o escopo do componente. O registro da fonte só aparece na evidência.
   - Um fato que precisa aparecer com a fonte que o mantém, ou que cobre a organização inteira, vai para um adaptador (skill `panorama-graph-adaptador`). Exemplos: o dono de todos os serviços num catálogo, os ambientes, as rotas.
6. **Um analista, um componente.** O escopo é o do componente em análise, e o programa o monta. Não sugira juntar componentes num escopo, nem pedir ao agente fatos de organização ou de ambiente: esses fatos são de outras fontes, e o que não cabe vira lacuna.
7. **A execução parte do grafo.** O recorte precisa existir no grafo antes da análise. Um componente sem repositório no grafo e sem projeto de mesmo nome nos grupos do GitLab fica de fora, com o motivo no relatório. Ele não é procurado de outro jeito.

## Entradas

Pergunte o que faltar:

- **O que a pessoa quer:**
  - rodar uma análise;
  - montar a configuração;
  - escrever uma extensão (contexto, fonte, MCP, cliente de LLM);
  - entender uma execução.
- **Onde roda:**
  - numa pasta qualquer com `.env`;
  - numa pasta com `panorama-agent.config.json`;
  - num repositório da organização com `package.json`, que tem o agente como dependência.

  Veja [referencias/configuracao.md](referencias/configuracao.md#onde-roda).
- **O LLM:** o provedor (`openai-compatible`, `anthropic` ou `module`) e o modelo. Escolha um modelo bom em chamadas de ferramenta.
- **O grafo e o GitLab:** as URLs, e se a instância do grafo exige token. Os grupos do GitLab entram só quando o grafo não informa o repositório dos componentes.
- **O recorte:** um componente, um sistema, um domínio ou todos. Para extensões, também o que a organização tem a acrescentar: o framework corporativo, um catálogo, um export, um MCP.

## Fases

### 1. Preparar

1. Node.js 22.18+ e `tar`.
2. O agente: `npx @panorama-graph/agent check`, ou o pacote como dependência no repositório da organização.
3. As skills: `./install.sh --agents` do [panorama-graph-skills](https://github.com/panorama-graph/panorama-graph-skills). Por padrão, o agente lê a `panorama-graph-ingestao` e a `panorama-graph-modelo`.
4. O `.env` e, se houver, o `panorama-agent.config.json`. Os campos estão em [referencias/configuracao.md](referencias/configuracao.md).

### 2. Conferir

Rode `panorama-agent check`. Ele confere:

- a configuração e o LLM;
- o grafo, no mesmo modelo do SDK do agente;
- o GitLab e os grupos;
- as skills, o contexto e as fontes;
- os MCPs, com as ferramentas bloqueadas.

Resolva cada falha antes de analisar. As mais comuns estão em [referencias/execucao.md](referencias/execucao.md#problemas-comuns).

### 3. Analisar

```sh
panorama-agent analyze --component checkout-api
panorama-agent analyze --system checkout "Foque nas chamadas HTTP"
```

Comece por um componente só, que a pessoa conheça bem: é o jeito mais barato de calibrar o contexto. O texto livre no fim vai para todos os analistas. Use-o para um foco desta execução, e não para regras permanentes, que vão em `instructions` ou no contexto.

### 4. Revisar

A execução fica em `.panorama-agent/runs/<id>/`. Mostre à pessoa:

- o `report.md`: o recorte, cada componente e os que ficaram de fora;
- o `components/<componente>.md`: o resumo, as lacunas e os fatos, cada um com o trecho de código da evidência.

O que olhar em cada um está em [referencias/execucao.md](referencias/execucao.md#revisar).

Um fato errado não se corrige à mão no retrato. Volte à causa: um contexto que falta, uma instrução, uma fonte com contexto fraco. Depois rode de novo.

### 5. Enviar

Só quando a pessoa pedir:

```sh
panorama-agent send .panorama-agent/runs/<id>
```

O `send` faz o dry-run de novo, mostra o que muda e pede confirmação. Uma nova análise do mesmo componente substitui o retrato anterior dele no grafo. No grafo, cada fato fica `inferred` até a curadoria confirmar ou rejeitar.

### 6. Estender

Quando a análise erra ou deixa lacunas por falta de algo que só a organização sabe, acrescente o que falta, nesta ordem de preferência:

| Falta | Extensão | Referência |
|---|---|---|
| Uma regra curta (onde fica a configuração, o que ignorar) | `instructions` | [configuracao.md](referencias/configuracao.md#campos) |
| Como ler o código da organização (framework corporativo, bibliotecas de plataforma, siglas) | Documento de contexto | [extensoes.md](referencias/extensoes.md#contexto-da-organização) |
| Dados que não estão no código nem no grafo (catálogo, export do APM, registro de filas) | Fonte própria | [extensoes.md](referencias/extensoes.md#fontes-próprias) |
| Um sistema que já tem servidor MCP (wiki, cluster, registro de contratos) | MCP de leitura | [extensoes.md](referencias/extensoes.md#mcps) |
| Um provedor de LLM sem API de Chat Completions nem da Anthropic | Cliente de LLM próprio | [extensoes.md](referencias/extensoes.md#cliente-de-llm-próprio) |

Um repositório de extensão completo, que passa no `check`, está em [exemplos/extensao/](exemplos/extensao/).

## Saída

- **Para rodar:** os comandos, o `.env` (com os nomes das variáveis, sem valores) e a configuração. No fim, o caminho da execução e um resumo do `report.md`: quantos componentes, quantos fatos, as lacunas e os que ficaram de fora.
- **Para estender:** os arquivos da extensão (configuração, contexto, fonte), o `check` passando e uma análise de um componente que mostre o efeito. Compare o antes e o depois: o que acertou, o que perdeu e o que inventou.
