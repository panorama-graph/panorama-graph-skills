# Testes do adaptador

| O quê | Como | Passa quando |
|---|---|---|
| A tradução | Teste de unidade da função pura, com dados de exemplo da fonte em `fixtures/` (neutros: `example.com`, uma loja fictícia) | O retrato inteiro é o esperado: fonte, escopo, chaves, propriedades e evidência de cada fato |
| O que a fonte não resolve | Linhas sem identificador, referências para o que não está na leitura, chaves repetidas, valores fixos sem correspondência | Cada caso vira aviso, e nada dele vai ao retrato. Nenhuma chave repetida sai |
| Determinismo | A mesma entrada, duas vezes | Dois retratos iguais. Ordem estável, sem relógio nem aleatório dentro da tradução |
| As chaves | Sem o SDK: todos os casos de [key-recipes.json](../produto/key-recipes.json). Com o SDK, as funções dele já passam | Todas as saídas iguais às do arquivo |
| Os valores fixos | A tabela de correspondência contra o modelo (`NODE_TYPES` no SDK, uma cópia do `GET /v1/schema` sem ele) | Todo valor de destino existe no modelo |
| O retrato contra o modelo | `--dry-run` contra uma instância local (o `docker compose up -d` do [panorama-graph](https://github.com/panorama-graph/panorama-graph)) | Sem `422`. O `422` lista todos os problemas de uma vez |
| A carga é estável | Numa instância de teste, envie duas vezes a mesma leitura | A segunda só tem `unchanged` |
| O que sumiu | Tire um registro dos dados de exemplo e envie de novo | Só aquele registro aparece como `stale` |
| Leitura que falha | Simule a fonte fora do ar ou uma página com erro | Sai com `1`, sem enviar nada |
| Modelo diferente | Aponte para uma API em outro modelo, ou simule a resposta do `GET /v1/schema` | Sai com `1` antes de ler a fonte |
| As chaves batem com as das outras fontes | Depois da carga de teste, procure no console os nós que outras fontes também afirmam (o componente, o time) | Um nó só, com as fontes lado a lado. Um nó duplicado aparece na busca com as duas chaves |

Nunca teste numa instância que outras pessoas usam sem `--dry-run`: a carga de teste vira fato do grafo até ser substituída. Para limpar uma carga de teste, envie o retrato vazio do mesmo escopo.
