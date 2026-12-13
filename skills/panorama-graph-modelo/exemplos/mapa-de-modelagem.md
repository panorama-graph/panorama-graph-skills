# Mapa de modelagem: Loja de exemplo

O formato que a skill entrega ao desenhar a modelagem de uma organização. Uma linha por conceito da organização, com o lugar dele no modelo, uma chave de exemplo e o sistema da organização que o afirma. O nome da fonte no grafo é de quem importa (o adaptador daquele sistema, ou a carga que o lê), e não entra no mapa. A organização aqui é fictícia.

## Vocabulário

| Na organização | No modelo | Chave de exemplo | Quem afirma |
|---|---|---|---|
| Diretoria, Tribo, Squad | `OrgLevel` com esses nomes, `order` 1 a 3, `team: true` na Squad | `level:squad` | Diretório |
| Squad de Pedidos | `Group` no nível Squad, `PART_OF` a tribo | `group:orders-squad` | Diretório |
| Área de negócio, Domínio | `DomainLevel` com esses nomes, `order` 1 e 2 | `domain-level:area` | Catálogo |
| Loja, Pagamentos (dentro de Loja) | `Domain`, Pagamentos com `PART_OF` para Loja | `domain:shop`, `domain:shop/payments` | Catálogo |
| Pedidos (o produto) | `System` no domínio Loja | `system:shop/orders` | Catálogo |
| Camada de fronteira, BFF, Serviço de domínio | `ComponentType`: a camada com `reach: external`, BFF `PART_OF` a camada, Serviço de domínio com `reach: domain` | `component-type:bff` | Catálogo |
| App da Loja | `Channel` com `OF_TYPE` para o `ChannelType` Aplicativo, dono a squad do app | `channel:app` | Catálogo |
| orders-api | `Component` (`kind: service`), `PART_OF` Pedidos, `OF_TYPE` Serviço de domínio, `criticality: high` | `component:orders-api` | Build e catálogo |
| app-bff | `Component` (`kind: service`), `OF_TYPE` BFF | `component:app-bff` | Build e catálogo |
| app-shell, catalog-module | `Component` (`kind: mobile`), `COMPOSES` o App como base e como módulo | `component:app-shell` | Build e catálogo |
| Homologação | `Environment` com `kind: staging` | `env:hml` | Inventário da infraestrutura |

## Perguntas que a modelagem responde

| Pergunta | Consulta |
|---|---|
| Quais são os BFFs, e de quem são? | `components_list` com `type: bff` |
| O que compõe o App, e de que serviços ele depende? | `channel_get` |
| Quem consome a API de pedidos? | `api_consumers` |

## Lacunas

| O quê | Por quê | Quem resolve |
|---|---|---|
| Criticidade dos componentes de Pagamentos | O catálogo não classifica | O time de arquitetura, no catálogo |
| Dono de `legacy-reports` | O `CODEOWNERS` só tem uma pessoa | O time dono, no catálogo |
| SLA de cada serviço | Não é fato do modelo | Fica na ferramenta de observabilidade |
