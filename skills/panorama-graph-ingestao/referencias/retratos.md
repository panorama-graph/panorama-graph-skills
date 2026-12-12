# Montar os retratos

Um retrato é o corpo do `POST /v1/ingest`: tudo o que uma fonte afirma num escopo. O formato campo a campo, as respostas da API e um exemplo de cada relação estão em [../produto/ADAPTADOR.md](../produto/ADAPTADOR.md). Este arquivo diz como aplicá-lo nesta skill.

## Um arquivo por escopo

`carga-grafo/retratos/<fonte>--<valores do escopo>.json`, com `/` trocada por `-`. A fonte é a mesma em todos: a da carga. Exemplo, com a fonte `levantamento-arquitetura`: `levantamento-arquitetura--orders-api.json`. O escopo é o do componente, então há um arquivo por fonte, e um segundo só quando os fatos de uma ferramenta vão numa fonte à parte ([Um retrato por escopo](#um-retrato-por-escopo)).

O `enviar.sh` envia os arquivos em ordem de nome. A ordem não importa: uma relação pode apontar para um nó que outro retrato ainda vai declarar.

```json
{
  "source": "levantamento-arquitetura",
  "scope": { "component": "orders-api" },
  "observedAt": "2026-10-23T12:00:00Z",
  "state": "inferred",
  "evidenceBase": "shop/orders-api@3f2c9e1a7b5d4c3e2f1a0b9c8d7e6f5a4b3c2d1e:",
  "revision": { "component": "component:orders-api", "commit": "3f2c9e1a7b5d4c3e2f1a0b9c8d7e6f5a4b3c2d1e", "version": "1.4.0" },
  "nodes": [
    { "key": "api:orders-api/http", "type": "Api", "props": { "name": "orders-api", "kind": "http" },
      "evidence": "src/main/java/com/example/shop/orders/OrdersApplication.java" },
    { "key": "endpoint:orders-api/GET /orders/{}", "type": "Endpoint",
      "props": { "method": "GET", "path": "/orders/{id}", "name": "GET /orders/{id}", "operationId": "getOrder" },
      "evidence": "src/main/java/com/example/shop/orders/OrderController.java#L42" }
  ],
  "relations": [
    { "type": "PROVIDES", "from": "component:orders-api", "to": "api:orders-api/http",
      "evidence": "src/main/java/com/example/shop/orders/OrdersApplication.java" },
    { "type": "HAS_ENDPOINT", "from": "api:orders-api/http", "to": "endpoint:orders-api/GET /orders/{}",
      "evidence": "src/main/java/com/example/shop/orders/OrderController.java#L42" }
  ]
}
```

## Campos

| Campo | Nesta skill |
|---|---|
| `source` | O nome da fonte da carga, combinado com a pessoa: quem fez a importação ([o-que-importar.md](o-que-importar.md#a-fonte-é-quem-importa)). O mesmo em todos os retratos e em todas as rodadas |
| `scope` | O do assunto, pelas tabelas de [o-que-importar.md](o-que-importar.md). O escopo é um objeto de textos |
| `observedAt` | O momento da leitura, em ISO 8601 com fuso, o mesmo em todos os retratos da rodada. Numa rodada nova, um momento novo. Ele precisa ser mais novo que a última carga do escopo (o `sources_status` mostra a última), ou a API recusa com `409` |
| `state` | De quem decidiu os fatos ([regra 5 da skill](../SKILL.md#regras)). `observed` quando uma ferramenta determinística os gerou e o retrato só os converte; `inferred` quando o agente leu e decidiu, o que é o caso da maioria dos assuntos lidos do código. Com um fato decidido pelo agente, o retrato inteiro é `inferred`. Uma API que não conhece o campo recusa o retrato com `400`: atualize a API |
| `evidenceBase` | O prefixo comum das evidências do retrato. A evidência de cada fato é a concatenação dele com a do item |
| `revision` | Só nos retratos com os fatos lidos do código de um componente (escopo `{ component }`), com o componente, o commit lido e a versão do artefato. Diz de que versão o retrato é. O escopo continua sem `commit`: é a linha principal |
| `producer` | Só quando um programa monta o retrato: o nome e a versão dele. Numa carga desta skill, deixe de fora |
| `nodes[]` | `key`, `type` (o do prefixo da chave), `props` e `evidence`. Um nó só entra aqui quando a fonte afirma alguma propriedade dele. Para só ligar, basta a chave na relação |
| `relations[]` | `type`, `from`, `to`, `props` (só as da relação no modelo) e `evidence` |

## Evidência

| Onde o fato foi visto | `evidenceBase` | `evidence` do item |
|---|---|---|
| No repositório do componente | `<caminho do repositório>@<commit>:` | `caminho/do/arquivo#L42` ou `caminho#metodo` |
| Num arquivo que a pessoa deu, fora do repositório | Deixe de fora | O nome do arquivo e o trecho (`config-prd.yaml#DATABASE_URL`) |

Num retrato com fatos do repositório e de um arquivo de fora, deixe o `evidenceBase` de fora e ponha a evidência completa em cada item.

## Regras que a API aplica

Qualquer uma destas, violada, recusa o retrato inteiro com `422`:

- **Toda afirmação tem evidência.**
- **Propriedades só do modelo, dentro de `props`.** Cada uma com o tipo certo e, quando há lista fechada, com um valor aceito. Uma propriedade com `null` é ignorada. Uma fora do modelo recusa o retrato.
- **Nada repetido.** O mesmo nó duas vezes, ou a mesma relação (mesmo tipo, mesmas pontas e mesmas propriedades de identidade) duas vezes, recusa o retrato.
- **Pares válidos.** `from` e `to` precisam ser de um dos pares da relação, pelo tipo do nó: `USES_TECHNOLOGY` vai do componente para a tecnologia (`tech:postgresql`), e nunca para um recurso.
- **`state` vale para o retrato inteiro.** Só `observed` e `inferred` são aceitos; `confirmed` é de uma pessoa.

## Chaves

As receitas estão em [../produto/MODELO.md](../produto/MODELO.md#receitas-de-chave), e as regras de normalização em [../produto/ADAPTADOR.md](../produto/ADAPTADOR.md#receitas-de-chave). Os pontos em que mais se erra:

- **Componente:** o nome de serviço, único na organização. **Repositório:** o caminho, com o host.
- **API e endpoint:** pelo nome de serviço, o mesmo da chave do componente.
- **Parâmetros do endpoint:** viram `{}` na chave (`/orders/{}`) e mantêm o nome na propriedade `path` (`/orders/{id}`).
- **Biblioteca:** sem versão. A versão vai na relação (`DEPENDS_ON.version`).
- **Contrato entre consumidor e provedor:** a chave usa a seta `→` (U+2192), e não `->`.
- **Tecnologia:** o nome do motor ou do framework em minúsculas (`tech:postgresql`, `tech:spring-boot`), sem versão. Se o grafo já tem a tecnologia, use a chave dele: é por ela que o que o código diz encontra as instâncias de cada ambiente.

Em dúvida, confira a chave contra os casos de [../produto/key-recipes.json](../produto/key-recipes.json). Dois nomes para a mesma coisa viram dois nós. Se o grafo já tem a coisa com outra chave, use a dele.

## Um retrato por escopo

O retrato de uma fonte num escopo é completo: o envio seguinte o substitui. Por isso, todos os assuntos que a carga leu num escopo vão juntos num retrato só. Dois retratos da mesma fonte no mesmo escopo tirariam um ao outro.

| Escopo | Leva |
|---|---|
| `{ component }` | Todos os assuntos: `identidade`, `stack`, `dependencias`, `api`, `chamadas`, `eventos`, `dados`, `contratos`, `infraestrutura` |

Uma nova rodada que lê só parte dos assuntos de um componente junta o que leu ao retrato anterior (o arquivo da pasta de carga), para não tirar o resto. O dry-run mostra no `stale` o que sairia.

**O estado vale para o retrato inteiro.** Quando um escopo junta fatos que uma ferramenta gerou sem escolha sua (`observed`, como um inventário de dependências) com fatos que você decidiu (`inferred`), o retrato é `inferred`. Para manter o `observed`, mande os fatos da ferramenta num retrato de outra fonte, com o nome da carga e o da ferramenta (`levantamento-arquitetura-<ferramenta>`), e diga isso à pessoa.

O exemplo completo está em [../exemplos/carga-grafo/retratos/](../exemplos/carga-grafo/retratos/).
