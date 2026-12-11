# Adaptador em outra linguagem, pelo REST

Sem SDK, o contrato é o REST da API. O [ADAPTADOR.md](../produto/ADAPTADOR.md) é o guia completo: o ciclo, a forma do retrato, a tabela de respostas e um exemplo para cada relação. O OpenAPI da instância (`GET /v1/openapi.json`) descreve os corpos, para gerar os tipos na linguagem do adaptador.

## O que o adaptador faz sozinho

O SDK dá três coisas que, sem ele, o adaptador precisa reproduzir:

| O quê | Como |
|---|---|
| As receitas de chave | Reproduza as regras da seção "Receitas de chave" do [ADAPTADOR.md](../produto/ADAPTADOR.md#receitas-de-chave), com a normalização dos caminhos dos endpoints e das versões. Teste contra **todos** os casos de [key-recipes.json](../produto/key-recipes.json) (`keys` e `versions`): é o mesmo arquivo com que o SDK em TypeScript se confere. Uma chave fora da receita não é recusada: vira outro nó, duplicado |
| A versão do modelo | Guarde no código a versão para a qual o adaptador foi escrito. Antes de ler a fonte, `GET /v1/schema` e compare `modelVersion`. Diferente: pare com erro, sem enviar nada |
| Os valores fixos | O `GET /v1/schema` traz os tipos de nó, as propriedades e os valores fixos de cada uma. Escreva a tabela de correspondência do adaptador contra eles, e faça o teste conferir a tabela contra o schema da versão do adaptador (uma cópia do `GET /v1/schema` nas fixtures) |

## O envio

```
GET  /v1/schema                      → { modelVersion, nodeTypes, relationTypes, ... }
POST /v1/ingest?dryRun=true          ← o retrato   → contagens e changes, sem gravar
POST /v1/ingest                      ← o retrato   → { loadId, counts, ... }
```

- `content-type: application/json`, até 20 MB por retrato. Acima disso, divida a fonte em escopos menores.
- `Authorization: Bearer <GRAPH_TOKEN>` quando a instância exige. Numa instância anônima sem token de ingestão, não mande o cabeçalho.
- `observedAt` em ISO 8601 com fuso (`2026-12-01T12:00:00Z`). Sem fuso, a API recusa com `400`.
- `state` só `observed` (o padrão) ou `inferred`. `confirmed` é recusado: só uma pessoa confirma.
- Propriedades só as do tipo, dentro de `props`. Uma propriedade a mais recusa o retrato inteiro.

O formato do erro é sempre `{ "error", "code", "status", "details" }`. Trate pelo `code`, pela tabela de respostas do [ADAPTADOR.md](../produto/ADAPTADOR.md#o-ciclo-de-uma-carga) e pela tabela da fase de envio do [SKILL.md](../SKILL.md#3-envio).

## Exemplo mínimo, com `curl`

O mesmo ciclo do adaptador, para conferir a instância antes de escrever código:

```bash
API=${GRAPH_API_URL:-http://localhost:3200}
curl -fsS "$API/v1/schema" | jq .modelVersion
cat > retrato.json <<'JSON'
{
  "source": "directory",
  "scope": { "tenant": "example" },
  "observedAt": "2026-12-01T12:00:00Z",
  "evidenceBase": "https://directory.example.com/",
  "producer": { "name": "meu-adaptador", "version": "0.1.0" },
  "nodes": [
    { "key": "group:catalog-team", "type": "Group", "props": { "name": "Time de Catálogo" }, "evidence": "groups/catalog-team" },
    { "key": "person:maria.silva", "type": "Person", "props": { "name": "Maria Silva" }, "evidence": "users/maria.silva" }
  ],
  "relations": [
    { "type": "MEMBER_OF", "from": "person:maria.silva", "to": "group:catalog-team", "props": { "role": "Tech Lead", "lead": true }, "evidence": "users/maria.silva" }
  ]
}
JSON
curl -sS -X POST "$API/v1/ingest?dryRun=true" -H 'content-type: application/json' \
  ${GRAPH_TOKEN:+-H "authorization: Bearer $GRAPH_TOKEN"} --data @retrato.json | jq '.counts // .'
```

## Onde o adaptador vive

Num repositório próprio, com o build da linguagem dele. Um adaptador que lê um build vive como plugin daquela ferramenta (Maven, npm, Go). Nesse caso, ele gera os artefatos que o `graph-publish` traduz, em vez de montar retratos (veja [desenho.md](desenho.md#precisa-de-um-adaptador-novo)).
