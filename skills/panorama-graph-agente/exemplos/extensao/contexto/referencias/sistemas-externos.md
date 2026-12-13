---
title: Sistemas externos
description: Os parceiros e os sistemas de fora do GitLab que aparecem como destino de chamadas (gateway de pagamento, transportadora, antifraude), e a chave de cada um no grafo. Leia quando o destino de um cliente HTTP ou de uma fila for um host de fora de example.com ou uma sigla de parceiro.
load: on-demand
---
# Sistemas externos

Os serviços da Loja chamam sistemas que não estão no GitLab. Eles já estão no grafo, publicados pelo catálogo: use a chave da tabela e não crie outro nó.

| Na configuração | No grafo | Como é chamado |
|---|---|---|
| `PAGFACIL`, `pagfacil.example.net` | `component:pagfacil-gateway`, API `api:pagfacil-gateway/http` | HTTP, pelo `@LojaClient(service = "pagfacil-gateway")` |
| `TRANSP`, `rastreio.example.org` | `component:transportadora-rastreio` | HTTP, sem versão |
| `AF`, `antifraude.example.net` | `component:antifraude` | Fila `antifraude.analise` |

Um destino de fora de `example.com` que não está nesta tabela é lacuna: diga o host e o arquivo em que ele aparece.
