---
title: Framework da Loja (loja-base)
---
# Framework da Loja (loja-base)

Os serviços em Java e Kotlin da Loja usam o **loja-base**, o framework interno, sobre o Spring Boot. Ele muda onde cada fato aparece no código: leia por ele, e não só pelas convenções do Spring.

## O nome do componente

- O nome é `loja.app.name`, no `application.yml`. Ele vale sobre o nome do repositório e do artefato do build.
- Sem `loja.app.name`, o serviço não usa o loja-base: siga as regras gerais da skill de ingestão.

## Chamadas a outros componentes

- Um cliente HTTP é uma interface com `@LojaClient(service = "<componente>", api = "<api>", version = "v<n>")`. O alvo é o componente `service`, e a API é a `<api>` na versão `version` (`CONSUMES`). Cada método com `@Get`, `@Post`, `@Put` ou `@Delete` é um endpoint (`CALLS`), com o caminho da anotação.
- `service` com placeholder (`${...}`) é resolvido em `loja.clients.<nome>.service`, no `application.yml`. Sem valor lá, é lacuna.
- `RestTemplate` ou `WebClient` direto fogem do padrão: registre a chamada se o destino estiver no código, e diga na lacuna que o serviço não usa o cliente do framework.

## Eventos

- `@LojaPublisher(topic = "<tópico>")` publica, e `@LojaListener(topic = "<tópico>")` consome.
- O nome na anotação é o lógico (`pedidos.pedido-criado`). No broker, o nome físico leva o ambiente na frente (`prd.pedidos.pedido-criado`): use o lógico, nunca o físico.
- Um tópico declarado só em `loja.messaging.topics` no `application.yml`, sem anotação no código, não é publicado nem consumido pelo serviço: não proponha fato para ele.

## O que não é dependência de negócio

- As bibliotecas `com.example.loja.base:*` são o framework: entram como dependência, nunca como componente consumido.
- O `loja-config` e o `loja-auth` aparecem em toda configuração: são plataforma. Não proponha `CONSUMES` para eles a partir da configuração padrão, só quando o código chama uma API deles diretamente.
