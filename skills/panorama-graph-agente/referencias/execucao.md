# A execução: analisar, revisar e enviar

## O recorte

O recorte é obrigatório e é um só. O valor pode ser o nome, o apelido ou a chave do nó no grafo.

| Opção | Quais componentes |
|---|---|
| `--component <nome>` | Um componente |
| `--system <sistema>` | Os do sistema (`PART_OF`) |
| `--domain <domínio>` | Os dos sistemas do domínio e dos domínios abaixo dele |
| `--all` | Todos os componentes do grafo |

Para cada componente, o projeto do GitLab é escolhido assim:

- **Com repositório no grafo:** o projeto é o repositório que o grafo informa (`HOSTED_IN`, com a pasta num monorepo).
- **Sem repositório no grafo:** um projeto com o nome do componente em `gitlabGroups` (ou `--group`).
- **Nenhum projeto, ou mais de um:** o componente fica de fora, com o motivo no relatório.

O código lido é sempre o da branch padrão.

Outras opções:

| Opção | Para quê |
|---|---|
| `--concurrency <n>` | Componentes ao mesmo tempo (padrão: a configuração) |
| `-v`, `--verbose` | Mostra cada chamada de ferramenta |
| `--config <arquivo>` | Outra configuração |
| texto livre no fim | Um pedido para todos os analistas desta execução |

Uma execução interrompida (Ctrl+C) guarda o que já terminou.

## Os arquivos

Cada execução fica em `.panorama-agent/runs/<id>/`:

| Arquivo | O que tem |
|---|---|
| `report.md` | O recorte, cada componente analisado (projeto, retratos, lacunas, resumo) e os que ficaram de fora, com o motivo |
| `components/<componente>.md` | O resumo do analista, as lacunas e os fatos propostos, cada um com o trecho de código que a evidência aponta |
| `snapshots/agent-code-analysis--<escopo>.json` | O retrato de cada componente, no corpo do `POST /v1/ingest`, já conferido por dry-run |
| `prompts/analista*.md` | O que os analistas receberam: o prompt de sistema, as ferramentas e a tarefa de cada um |
| `trace.jsonl` | Cada passo: chamadas ao LLM (com tokens e custo), ferramentas e compactações |
| `run.json` | O recorte, o projeto de cada componente, o pedido, a versão do agente, o commit da configuração (`configRepo`), a configuração sem segredos, o uso total e o estado de cada componente |

## Revisar

Antes do `send`, leia com a pessoa o `components/<componente>.md` de cada um.

- **Fatos sem lastro.** O trecho de código ao lado do fato mostra o que ele diz? Uma chamada HTTP aponta para o cliente que faz a chamada, e não para um teste ou um exemplo?
- **Nomes que não batem com o grafo.** Um componente ou uma API chamada com outro nome vira um nó novo. Confira a chave contra o grafo (`nodes_find`).
- **Fora do escopo.** Fato de organização ou de ambiente (dono, sistema, instância de banco de um ambiente) não deveria estar ali. Se estiver, a instrução ou o contexto está empurrando o analista para fora da skill.
- **As lacunas.** Cada lacuna diz o que faltou. Lacunas que se repetem em vários componentes apontam para uma extensão: um documento de contexto sobre o framework, uma fonte com o dado que falta.
- **Os de fora.** No `report.md`, cada componente de fora traz o motivo. Em geral, o grafo não informa o repositório e o nome não casa com um projeto dos grupos. A correção é um adaptador ou uma carga que afirme `HOSTED_IN`, ou acertar `gitlabGroups`.

Para entender por que o analista concluiu algo, leia `prompts/` (o que ele recebeu) e `trace.jsonl` (o que ele chamou, em ordem).

## Enviar

```sh
panorama-agent send .panorama-agent/runs/<id>
```

O `send`:

1. confere o modelo do grafo;
2. refaz o dry-run de cada retrato;
3. mostra o resumo do que muda (criados, alterados, iguais e o que vira `stale`);
4. pergunta `Enviar ao grafo? [s/N]`.

Sem terminal (rodando dentro de outro agente), ele recusa sem `--yes`. Nesse caso, peça à pessoa que rode o `send` no terminal dela. Use `--yes` só quando ela aprovar o envio daquela execução, depois de ver o resumo do dry-run. A saída é `1` se algum retrato for recusado.

Uma nova análise do mesmo componente substitui o retrato anterior dele: o que saiu vira `stale`. Os fatos chegam `inferred`, e a curadoria do console confirma ou rejeita cada um. Uma rejeição continua valendo nas próximas cargas.

## Problemas comuns

| Sintoma | Causa e saída |
|---|---|
| `A API está no modelo N, e este SDK no modelo M` | O agente e a instância estão em versões do modelo diferentes. Atualize o agente (ou a instância) para a mesma versão |
| `A API do grafo não respondeu` | `GRAPH_API_URL` errada, ou a instância fora do ar |
| `O grafo não tem o componente "x"` ou `é ambíguo` | Use a chave (`component:x`) que o erro lista, ou carregue o componente antes por outra fonte |
| `O grafo não tem componentes no sistema` | O sistema existe, mas nenhum componente tem `PART_OF` para ele: falta o catálogo |
| Skill não encontrada | Rode o `install.sh` do panorama-graph-skills, ou acerte `skills.paths` |
| `Assuntos do mesmo escopo discordam` | Dois assuntos afirmaram o mesmo nó com propriedades diferentes. O analista acerta na mesma execução; se persistir, o contexto está ambíguo |
| `A API já tem um retrato mais novo de agent-code-analysis neste escopo` | Outra execução enviou depois desta. Analise de novo, em vez de enviar a antiga |
| O analista não consegue propor: outro programa publica o escopo | O escopo `{ component }` da fonte `agent-code-analysis` já tem outro produtor no grafo, e o agente não troca o retrato dele. Não force: descubra quem publica (`sources_status`) |
| O MCP aparece sem ferramentas | O servidor não marca as ferramentas como de leitura. Liste as de leitura em `tools` |
| O contexto `always` passa de 40 mil caracteres | O `check` avisa. Passe as referências longas para `on-demand` |
| `Sem terminal para confirmar` | Veja [Enviar](#enviar) |
