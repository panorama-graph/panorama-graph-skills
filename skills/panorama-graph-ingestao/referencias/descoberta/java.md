# Descoberta em Java e Kotlin

Onde estão os fatos de um componente na JVM (Maven ou Gradle, em geral com Spring). O que obter em cada assunto, e o que fazer quando não resolve, está em [../descoberta.md](../descoberta.md). As tabelas trazem os frameworks e as bibliotecas mais comuns, como exemplos: outro framework segue o mesmo raciocínio, partindo de como ele declara rotas, clientes, mensagens e dados.

## Identidade e stack

| Fato | Onde |
|---|---|
| Nome de serviço | `spring.application.name` (`application.yml`, `application.properties`, `bootstrap.yml`). Sem ele, o `artifactId` ou o `rootProject.name` do `settings.gradle` não são o nome de serviço: use o nome com que ele é implantado (nos arquivos de implantação do repositório) ou o host com que os outros o chamam ([../descoberta.md](../descoberta.md#identidade)) |
| Versão do artefato | `<version>` do `pom.xml`, `version` do `build.gradle` ou do `gradle.properties`, ou a tag do commit |
| Pacote publicado | `groupId`/`artifactId` com publicação configurada (`maven-publish`, `distributionManagement`): `lib:maven/<grupo>:<artefato>` e `PRODUCES` (`version`). Um serviço que só gera o jar executável não publica pacote |
| Java | `java.toolchain.languageVersion` ou `sourceCompatibility` no Gradle; `maven.compiler.release`, `java.version` ou o `maven-compiler-plugin` no Maven. A imagem base do `Dockerfile` não é a versão do build: se ela for a única, a versão é lacuna |
| Kotlin | O plugin `org.jetbrains.kotlin.*` no Gradle, ou `kotlin.version` no Maven |
| Spring Boot | O plugin `org.springframework.boot` no bloco `plugins`, ou o `spring-boot-starter-parent` do `pom.xml` |
| Gradle e Maven | `gradle/wrapper/gradle-wrapper.properties` (`distributionUrl`); `.mvn/wrapper/maven-wrapper.properties` |
| Outros frameworks | Quarkus (`io.quarkus` no build), Micronaut (`io.micronaut`), Ktor (`io.ktor`), com a versão declarada |

A versão pode vir de um plugin de convenção ou de um BOM interno e não aparecer no build do projeto. Procure no artefato publicado (o POM no repositório Maven, ou o cache do Gradle em `~/.gradle/caches/modules-2`). Sem acesso, a tecnologia entra sem versão, e a versão vira lacuna.

Clientes, drivers e bibliotecas de apoio (`spring-kafka`, `feign`, `jackson`, `lombok`, o driver do banco) são dependências, e não stack ([../descoberta.md](../descoberta.md#stack)).

## Dependências

- **Maven:** cada `<dependency>` de `<dependencies>` (não as de `<dependencyManagement>`). `<scope>` ausente é `compile`; `test` e `provided` só de teste ficam de fora. A versão é a de `<version>`, resolvendo `${propriedade}` pelas `<properties>` do próprio POM ou do parent do repositório. Sem `<version>`, ela vem do parent ou de um BOM: fica de fora da relação.
- **Gradle:** o bloco `dependencies`, com `implementation` e `api` como `compile` e `runtimeOnly` como `runtime`; `testImplementation`, `compileOnly` e `annotationProcessor` ficam de fora. Uma referência ao catálogo de versões (`libs.spring.kafka`) se resolve em `gradle/libs.versions.toml`, nas seções `[libraries]` e `[versions]`. Sem versão (`platform(...)`, plugin de gerenciamento de dependências), ela fica de fora da relação.

A chave é `lib:maven/<grupo>:<artefato>`, sem versão.

## Configuração

O `application.yml` (ou `.properties`) padrão vale para a linha principal. `application-<perfil>.yml` e a configuração de implantação de cada ambiente (o Spring lê `SPRING_DATASOURCE_URL` como `spring.datasource.url`) dizem para qual instância ele aponta naquele ambiente, e isso fica de fora ([../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa)).

| Motor | Dependência e propriedades |
|---|---|
| PostgreSQL, MySQL, Oracle, SQL Server | O driver JDBC ou R2DBC (`org.postgresql:postgresql`); o esquema de `spring.datasource.url` ou `spring.r2dbc.url` (`jdbc:postgresql://`) |
| MongoDB | `spring-boot-starter-data-mongodb` ou o driver; `spring.data.mongodb.uri` (`mongodb://`) |
| Redis | `spring-boot-starter-data-redis`; `spring.data.redis.*` (`spring.redis.*` nas versões antigas) |
| Kafka | `spring-kafka` ou o binder `spring-cloud-stream-binder-kafka`; `spring.kafka.*`, `spring.cloud.stream.kafka.binder.*` |
| RabbitMQ | `spring-boot-starter-amqp` ou o binder do Rabbit; `spring.rabbitmq.*` |

## API oferecida

| Framework | Onde |
|---|---|
| Spring MVC e WebFlux | `@RestController` + `@RequestMapping` da classe (prefixo); `@GetMapping`, `@PostMapping`... (método e caminho; vários na mesma anotação são uma operação cada); `server.servlet.context-path`, `spring.mvc.servlet.path`, `spring.webflux.base-path` no `application.yml` padrão; `RouterFunction`; interface gerada (`implements OrdersApi`): siga até ela |
| JAX-RS (Quarkus, Jersey) | `@Path` da classe e do método, com `@GET`, `@POST`... |
| Ktor | `routing { get("/x") { } }`, com o prefixo de `route("/prefixo")` |

Ficam de fora `/actuator/**` e `/error`. As anotações do springdoc e do Swagger (`@Operation`, `@ApiResponse`, `@Schema`) são a melhor fonte quando existem, e `@OpenAPIDefinition(info = @Info(title, description))` dá o nome e a descrição da API.

**Contrato da operação.** Os tipos JSON seguem os campos:
- `String` → `string`;
- `int`/`long` → `integer`;
- `BigDecimal`/`double` → `number`;
- `List<T>` → `array`;
- `enum` → `enum`;
- `LocalDate` → `date`; `Instant` → `date-time`; `UUID` → `uuid`.

`required` vem de `@NotNull`, `@NotBlank` e `@NotEmpty`. O retorno define a resposta de sucesso, e o status vem de `@ResponseStatus` ou do `ResponseEntity`; sem nada, `200`. Os erros vêm dos `@ExceptionHandler`.

## Chamadas

| Onde | Serviço chamado e operações |
|---|---|
| `@FeignClient(name, url, path)` com métodos `@GetMapping`... | O serviço vem do `name` ou do host da `url`; as operações, dos métodos. A `url` pode estar em `spring.cloud.openfeign.client.config.<nome>.url` |
| `@HttpExchange`/`@GetExchange` em interfaces | O serviço vem do grupo ou da base URL; as operações, dos métodos |
| `RestTemplate`, `RestClient`, `WebClient` com base URL de configuração | O serviço vem do host da base URL; as operações, das chamadas com caminho literal |
| `lb://<serviço>` (Spring Cloud LoadBalancer) | O serviço é o nome depois de `lb://` |
| Cliente gerado pelo `openapi-generator` (`*Api` com `ApiClient`) | O serviço vem da base URL configurada no `ApiClient`; as operações, dos métodos usados |

## Eventos

| Onde | Direção |
|---|---|
| `@KafkaListener(topics)`, `@RabbitListener(queues)`, `@JmsListener(destination)`, `@SqsListener` | `SUBSCRIBES` |
| `KafkaTemplate.send(topico, ...)`, `RabbitTemplate.convertAndSend(exchange, ...)`, `JmsTemplate.convertAndSend(destino, ...)` | `PUBLISHES` |
| Spring Cloud Stream: bean `Consumer`/`Function`/`Supplier`, com `spring.cloud.stream.bindings.<função>-in-0.destination` (consome) e `-out-0.destination` (publica). Também `StreamBridge.send` | Pela binding |

Resolva os placeholders (`${app.topic:orders.created}`) como em [../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa).

## Dados

| Onde | O que extrair |
|---|---|
| JPA: `@Entity` + `@Table(name)` (sem `@Table`, o nome da classe pela estratégia de nomes do projeto); Spring Data `JpaRepository` | `store: relational`, `kind: table` |
| Spring Data MongoDB: `@Document(collection)`, `MongoRepository`, `MongoTemplate` | `store: document`, `kind: collection` |
| JDBC/R2DBC, `JdbcTemplate` com SQL literal | `relational`, pela tabela no SQL |
| Redis (`RedisTemplate`, `@RedisHash`) | `store: key-value` |
| jOOQ (classes geradas de `Tables`), MyBatis (`@Select` e os XML de mapeamento) | `relational`, pela tabela |

Num `MongoRepository` ou `JpaRepository`, `save`, `delete*` e `insert` escrevem; `find*`, `count*` e `exists*` leem.
