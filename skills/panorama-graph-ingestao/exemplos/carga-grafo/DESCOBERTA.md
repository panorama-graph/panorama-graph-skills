# Descoberta

Leitura de 23/10/2026, às 12:00 (o `observedAt` de todos os retratos). Fonte da carga: `levantamento-arquitetura`.

## shop/orders-api

Repositório `shop/orders-api` em `git.example.com`, commit `3f2c9e1a7b5d4c3e2f1a0b9c8d7e6f5a4b3c2d1e`, sem mudanças locais. Projeto Maven, versão 1.4.0: stack Java ([descoberta/java.md](../../referencias/descoberta/java.md)). Nome de serviço `orders-api` (`src/main/resources/application.yml#L2`, `spring.application.name`).

| Assunto | Retrato | De onde |
|---|---|---|
| `identidade` e `stack` | `orders-api` | `pom.xml` (artefato, Java 21, Spring Boot 3.4.8, `scm`), `.mvn/wrapper/maven-wrapper.properties` (Maven 3.9.9), `git remote` e `git rev-parse` |
| `api` | `orders-api` | `OrderController` (2 operações), com os DTOs `PlaceOrder`, `Order` e `OrderItem` e os erros do `ApiExceptionHandler` no `contract` de cada endpoint. Sem documento OpenAPI no repositório: sem `Contract` |
| `eventos` | `orders-api` | `OrderEvents.java#L27` (`KafkaTemplate.send`) e `PaymentListener.java` (`@KafkaListener`); os nomes dos tópicos resolvidos em `application.yml#L21-L22` |
| `chamadas` | `orders-api` | `CatalogClient` (`@FeignClient(name = "catalog-api-v1")`) |
| `dados` | `orders-api` | `OrderEntity` (`@Entity`, `@Table(name = "orders")`), `OrderRepository` usado em `OrderService` |
| `infraestrutura` | `orders-api` | `application.yml#L8` (`spring.datasource.url` padrão, `jdbc:postgresql://`) e `#L15` (`spring.kafka.bootstrap-servers`): PostgreSQL e Kafka, lidos e gravados. O `deploy/values-dev.yaml` diz a instância de dev e fica de fora |

Versões: a API do `orders-api` não é versionada (nenhum caminho, anotação ou manifesto traz versão), e os tópicos também não. O catálogo é chamado na v1, pelo host `catalog-api-v1` do `@FeignClient`: o cliente consome `api:catalog-api/v1/http` e chama os endpoints do código do catálogo, sem versão.

Ficaram de fora: `/actuator/**`; o `GET /orders/export`, com caminho montado em execução (lacuna).
