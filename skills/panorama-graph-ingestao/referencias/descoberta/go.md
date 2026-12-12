# Descoberta em Go

Onde estão os fatos de um serviço, worker ou job em Go. O que obter em cada assunto, e o que fazer quando não resolve, está em [../descoberta.md](../descoberta.md). As tabelas trazem os frameworks e as bibliotecas mais comuns, como exemplos: outro framework segue o mesmo raciocínio, partindo de como ele declara rotas, clientes, mensagens e dados.

## Identidade e stack

| Fato | Onde |
|---|---|
| Nome de serviço | O nome com que ele é implantado (nos arquivos de implantação do repositório) ou o host com que os outros o chamam. O fim do `module` do `go.mod` só quando ele bate com um desses |
| Versão do artefato | A tag do commit, ou a variável preenchida no build (`-ldflags "-X main.version=..."`) quando o valor está no `Makefile` ou no CI |
| Pacote publicado | Um módulo que outros importam (sem `main`, com tags de versão): `lib:golang/<module>` e `PRODUCES` (`version`) |
| Go | A diretiva `go` do `go.mod`, ou `toolchain` quando houver |
| Frameworks | `chi`, `gin`, `echo`, `fiber`, `grpc` nos `require`, com a versão |

Clientes, drivers e bibliotecas de apoio (`pgx`, `sarama`, `zap`, `viper`) são dependências, e não stack ([../descoberta.md](../descoberta.md#stack)).

## Dependências

os `require` do `go.mod` sem o comentário `// indirect`, com `scope: runtime`. A versão do `go.mod` é a resolvida (`resolved: true`). As `// indirect` são transitivas: só de um inventário completo que já exista ([../descoberta.md](../descoberta.md#dependências)).

A chave é `lib:golang/<module>`, sem versão.

## Configuração

A configuração vem de variáveis de ambiente (`os.Getenv`) ou de bibliotecas como `envconfig`, `viper` e `koanf` (com o padrão nas tags `default:"..."` ou num arquivo `config.yaml`). Comece pela struct de configuração: ela lista o que o serviço lê. O valor padrão vale para a linha principal; o de cada ambiente está nos arquivos de implantação e fica de fora ([../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa)).

O motor de cada banco, broker e cache ([../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa)) vem do módulo do driver (`pgx` ou `lib/pq`, `go-sql-driver/mysql`, `mongo-driver`, `go-redis`, `sarama`, `kafka-go` ou `franz-go`, `amqp091-go`) ou do esquema da URL padrão.

## API oferecida

| Framework | Onde |
|---|---|
| `net/http` | `http.HandleFunc`, `mux.Handle` (`"GET /orders/{id}"` no Go 1.22+) |
| `chi` | `r.Get`, `r.Post`..., com o prefixo de `r.Route` e `r.Mount` |
| `gin` | `r.GET`, `r.POST`..., com o prefixo de `r.Group` |
| `echo`, `fiber` | `e.GET`, `app.Get`..., com o prefixo do grupo |

O modelo não tem API gRPC (`Api` é `http` ou `event`): um serviço gRPC, oferecido ou chamado, vai para as lacunas, com o `.proto` e o endereço.

**Contrato da operação.** As structs do corpo e da resposta, pelas tags `json`: `string` → `string`, `int*` → `integer`, `float*` → `number`, `bool` → `boolean`, slice → `array`, `time.Time` → `date-time`. Campo com `omitempty` ou ponteiro não é `required`; `validate:"required"` é.

## Chamadas

| Onde | Serviço chamado e operações |
|---|---|
| `http.Client` / `http.NewRequest` com URL montada de uma base de configuração, `resty` (`SetBaseURL`) | O serviço vem do host da base; as operações, do caminho literal |
| Cliente gerado (`oapi-codegen`, `openapi-generator`) | O serviço vem da base configurada; as operações, das funções usadas |

## Eventos

| Onde | Direção |
|---|---|
| `sarama`, `franz-go`, `kafka-go`: consumidor do grupo com o tópico / produtor com o tópico | `SUBSCRIBES` / `PUBLISHES` |
| `amqp091-go`: `ch.Consume(fila)` / `ch.Publish(exchange, ...)` | `SUBSCRIBES` / `PUBLISHES` |
| AWS SDK (SQS, SNS) | Pela chamada |

## Dados

| Onde | O que extrair |
|---|---|
| GORM (`TableName()`; sem ele, o nome da struct no plural em `snake_case`) | `relational`, pelo modelo |
| `database/sql`, `sqlx`, `pgx` com SQL literal; `sqlc` (as queries em `.sql`) | `relational`, pela tabela |
| `mongo-driver` (`Collection("x")`) | `document`, `collection` |
| `go-redis` | `key-value` |
