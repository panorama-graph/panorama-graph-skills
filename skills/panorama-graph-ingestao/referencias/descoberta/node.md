# Descoberta em Node no backend

Onde estão os fatos de um serviço, worker ou job em Node (JavaScript ou TypeScript). Um frontend web, mesmo em Node, está em [react.md](react.md). O que obter em cada assunto, e o que fazer quando não resolve, está em [../descoberta.md](../descoberta.md). As tabelas trazem os frameworks e as bibliotecas mais comuns, como exemplos: outro framework segue o mesmo raciocínio, partindo de como ele declara rotas, clientes, mensagens e dados.

## Identidade e stack

| Fato | Onde |
|---|---|
| Nome de serviço | O nome com que ele é implantado (nos arquivos de implantação do repositório) ou o host com que os outros o chamam. O `name` do `package.json` só quando ele bate com um desses: num monorepo, ele costuma ser o nome do pacote, e não o do serviço |
| Versão do artefato | `version` do `package.json`, ou a tag do commit |
| Pacote publicado | `package.json` sem `"private": true`, com `publishConfig` ou publicação no CI: `lib:npm/<nome>` e `PRODUCES` (`version`) |
| Node | `engines.node`, `.nvmrc`, `.node-version`, ou a imagem base do `Dockerfile` como pista (a versão do runtime só é fato com uma das três primeiras) |
| Gerenciador | `packageManager` (`pnpm@9.12.0`), ou o lockfile (`pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`), sem versão |
| TypeScript | `typescript` nas dependências, com a versão do lockfile |
| Frameworks | `express`, `fastify`, `@nestjs/core`, `koa`, `hono` nas `dependencies`, com a versão do lockfile |

Clientes, drivers e bibliotecas de apoio (`axios`, `kafkajs`, `pg`, `prisma`, `zod`) são dependências, e não stack ([../descoberta.md](../descoberta.md#stack)).

## Dependências

as `dependencies` do `package.json`, com `scope: runtime`. As `devDependencies` ficam de fora. A versão é a que o lockfile resolve para aquela dependência direta (`resolved: true`); sem lockfile, a faixa declarada (`^4.2.0`) não é versão: a relação entra sem ela. Num monorepo com workspaces, uma dependência `workspace:*` aponta para outro pacote do repositório: use o `name` dele.

A chave é `lib:npm/<nome>` (com o escopo, `lib:npm/@fastify/cors`), sem versão.

## Configuração

A configuração vem de variáveis de ambiente (`process.env.X`), muitas vezes validadas num módulo só (`config.ts`, `env.ts`, com `zod`, `envalid` ou `convict`). Comece por ele: ele lista o que o serviço lê. O valor padrão no código vale para a linha principal; o valor de cada ambiente está nos arquivos de implantação e fica de fora ([../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa)). Um `.env` versionado vale como padrão se o projeto o usa na linha principal; o `.env.example` não vale.

O motor de cada banco, broker e cache ([../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa)) vem do pacote do driver (`pg`, `mysql2`, `mongodb` ou `mongoose`, `ioredis` ou `redis`, `kafkajs`, `amqplib`), do ORM configurado (`provider` do Prisma, `type` do TypeORM) ou do esquema da URL padrão.

## API oferecida

| Framework | Onde |
|---|---|
| Fastify | `fastify.get/post/...`, `fastify.route({ method, url })`, prefixo do `register(plugin, { prefix })` |
| Express | `app.get/post/...`, `router.<método>`, prefixo de `app.use('/prefixo', router)` |
| NestJS | `@Controller('prefixo')` + `@Get()`, `@Post()`..., com o prefixo global de `app.setGlobalPrefix` |
| Koa, Hono | `router.get(...)`, `app.get(...)`, com o prefixo do router |

**Contrato da operação.** O schema da rota é a melhor fonte: o `schema` do Fastify (JSON Schema ou TypeBox), os DTOs com `class-validator` e `@ApiProperty` no NestJS, os schemas `zod` validados na rota. Sem schema, os tipos TypeScript do corpo e da resposta: `string` → `string`, `number` → `number`, `boolean` → `boolean`, `T[]` → `array`, união de literais → `enum`, `Date` → `date-time`. Campo opcional (`?`) não é `required`.

## Chamadas

| Onde | Serviço chamado e operações |
|---|---|
| `axios.create({ baseURL })`, `got.extend({ prefixUrl })`, `ky.create({ prefixUrl })` | O serviço vem do host da base URL; as operações, das chamadas com caminho literal |
| `fetch`, `undici.request` com URL montada de uma base de configuração | O serviço vem do host da base; as operações, do caminho literal |
| Cliente gerado (`openapi-typescript-codegen`, `orval`, `@hey-api/openapi-ts`) | O serviço vem da base configurada no cliente; as operações, das funções usadas |
| `@nestjs/axios` (`HttpService`) | Como o `axios` |

## Eventos

| Onde | Direção |
|---|---|
| `kafkajs`: `consumer.subscribe({ topic })` / `producer.send({ topic })` | `SUBSCRIBES` / `PUBLISHES` |
| `amqplib`: `channel.consume(fila)` / `channel.publish(exchange, ...)`, `sendToQueue(fila)` | `SUBSCRIBES` / `PUBLISHES` |
| `@aws-sdk/client-sqs` (`ReceiveMessage`, `SendMessage`), `@aws-sdk/client-sns` (`Publish`) | Pela chamada |
| NestJS microservices: `@EventPattern`, `@MessagePattern` / `client.emit` | `SUBSCRIBES` / `PUBLISHES` |
| BullMQ: `new Worker(fila)` / `new Queue(fila).add` | `SUBSCRIBES` / `PUBLISHES`, com `kind: queue` |

## Dados

| Onde | O que extrair |
|---|---|
| Prisma: `model` no `schema.prisma`, com `@@map` para o nome da tabela; o `provider` do `datasource` dá o `store` | Pelo modelo |
| TypeORM (`@Entity('nome')`), Sequelize (`define('nome')`, `tableName`), MikroORM, Drizzle (`pgTable('nome')`) | `relational`, pelo modelo |
| Mongoose (`model('X', schema)`, com `collection` no schema), driver `mongodb` (`db.collection('x')`) | `document`, `collection` |
| `knex('tabela')`, `pg` com SQL literal | `relational`, pela tabela |
| `ioredis`, `redis` | `key-value` |
