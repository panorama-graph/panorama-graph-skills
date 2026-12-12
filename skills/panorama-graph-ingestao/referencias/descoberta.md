# Onde descobrir cada fato

A skill lê **um componente**: o repositório dele (ou a pasta dele, num monorepo). Este arquivo diz, para cada assunto, o que obter desse componente, onde a informação costuma estar e o que fazer quando ela não resolve. Onde ela está no código de cada linguagem e framework está num arquivo por stack, em [descoberta/](descoberta/): leia só o da stack do componente.

Os lugares citados aqui e nos arquivos de stack são exemplos. Cada organização usa as suas ferramentas, formatos e convenções: procure o equivalente no que o componente usa, e pergunte à pessoa quando não souber onde uma informação fica. Nenhuma ferramenta é obrigatória, e a falta de uma não é lacuna: lacuna é o fato que você não conseguiu sustentar com evidência.

Comece pelo que o componente declara (arquivo de build, configuração, metadados, manifestos). Só depois leia o fluxo do código.

## O que ler

O que está no repositório do componente: o código, o build, a configuração e os arquivos de implantação que ele versiona. Leia só: não escreva, não rode o build nem instale dependências sem a pessoa permitir. Se a pessoa der um arquivo do componente que não está no repositório (a configuração de um ambiente, um inventário de dependências), use-o também, e cite-o na evidência.

A skill não descobre a organização nem o ambiente: times, pessoas, donos, domínios, sistemas, catálogo, ambientes, servidores, rotas e o que roda em cada ambiente são afirmados por outras fontes. O que o componente diz sobre eles (para onde ele aponta, que tipo ele declara) entra; o resto fica de fora, sem virar lacuna.

Um documento de texto (wiki, README de outro time) diz o que alguém escreveu, e não o que o componente afirma. Ele serve de pista para procurar no componente.

Anote cada achado no `DESCOBERTA.md` com a evidência (`caminho#L<linha>` ou `caminho#<função>`, relativo à raiz do repositório), e registre no `LACUNAS.md` o que viu e não resolveu, e por quê.

## A stack do componente

Antes de ler o código, descubra a stack pelos arquivos da raiz do componente (num monorepo, a pasta dele):

| Arquivo | Stack | Leia |
|---|---|---|
| `pom.xml`, `build.gradle`, `build.gradle.kts`, `settings.gradle*` | Java ou Kotlin, na JVM | [descoberta/java.md](descoberta/java.md) |
| `package.json` com um framework de interface (`react`, `next`, `vue`, `@angular/core`, `svelte`) nas dependências, ou uma página de entrada empacotada para o navegador | Frontend web | [descoberta/react.md](descoberta/react.md) |
| `package.json` sem framework de interface | Node no backend | [descoberta/node.md](descoberta/node.md) |
| `pyproject.toml`, `requirements*.txt`, `setup.py`, `Pipfile` | Python | [descoberta/python.md](descoberta/python.md) |
| `go.mod` | Go | [descoberta/go.md](descoberta/go.md) |

Se o componente tem duas stacks (um backend que serve um frontend do mesmo repositório), leia os dois arquivos. Para uma stack que a tabela não tem, siga os assuntos abaixo na mesma ordem, partindo do arquivo de build e da configuração, e registre como lacuna o que não resolver.

## Identidade

**O que obter:** o nome do componente, o repositório, a natureza, a versão do artefato, o tipo que o projeto declara e o pacote que ele publica.

| Fato | Onde costuma estar | Vai para |
|---|---|---|
| Repositório | O endereço remoto do repositório. O caminho é o que vem depois do host, sem `.git` (`git@git.example.com:shop/orders-api.git` → `shop/orders-api`). Tire usuário e token | `repo:<host>/<caminho>` (`url` sem credencial), `HOSTED_IN` |
| Commit | O commit lido. Com mudanças locais, avise | `revision` dos retratos do componente |
| Nome do componente | O nome com que ele se identifica em execução (o arquivo da stack diz onde). Sem isso, o nome com que ele é implantado ou o host com que os outros o chamam. Sem nada disso, o fim do caminho do repositório | `component:<nome>`, que também nomeia a API e os endpoints (`api:<nome>/http`) |
| Versão do artefato | O arquivo de build ou a tag do commit | `revision.version` |
| Natureza | Pelo que roda. Serviço HTTP, de eventos ou worker: `service`. Roda e termina (agendado, batch): `job`. Site, SPA ou micro-frontend: `web`. Aplicativo: `mobile`. Software de caixa eletrônico, PDV ou totem: `terminal`. Publicado para outros importarem: `library`. Um BFF é `service`: ser BFF é o tipo, e não a natureza | `Component.kind` |
| Tipo na organização | Só o que o projeto declara explicitamente (um campo de metadados do projeto ou do build), com o nome do vocabulário da organização. Sem declaração no projeto, fica de fora: o tipo é afirmado por quem mantém o vocabulário. Nunca pelo nome do repositório ou pelo código | `OF_TYPE` para `component-type:<tipo>` |
| Pacote publicado | Publicação configurada no build ou no pipeline: o nome e a versão do pacote | `lib:...`, `PRODUCES` (`version`) |

O nome do componente liga provedor e consumidores. É o nome do código, sem a versão que vá no host: se os clientes chamam `orders-api-v2`, o componente continua `orders-api` ([Versões](#versões-de-apis-e-tópicos)).

## Stack

**O que obter:** as tecnologias que definem como o componente é construído e roda, com a versão: a linguagem, o runtime, a ferramenta de build e os frameworks principais.

A stack responde "em que o componente é feito", e não "que pacotes ele usa". Entram, com `BUILT_WITH`:
- a linguagem e o runtime (`java`, `kotlin`, `typescript`, `node`, `python`, `go`);
- a ferramenta de build (`maven`, `gradle`, `vite`);
- o framework da aplicação, o que dá a forma dela (`spring-boot`, `nestjs`, `express`, `fastapi`, `django`, `react`, `next`).

Os pacotes que o componente usa para uma tarefa (cliente HTTP, driver de banco, cliente de mensageria, utilitários, bibliotecas de teste) não são stack: estão em [Dependências](#dependências), com `DEPENDS_ON`. O framework também aparece lá, pelo pacote que o projeto declara (`spring-boot-starter-web`): na stack ele é a tecnologia, nas dependências o pacote. Uma biblioteca que chega como dependência de outra nunca é stack. O motor do banco, do broker e do cache que ele usa (`postgresql`, `kafka`) também não é stack: é [Infraestrutura que ele usa](#infraestrutura-que-ele-usa), com `USES_TECHNOLOGY`.

Nomes curtos e minúsculos, um item por tecnologia. A versão vem do que o projeto declara ou resolve. A que nenhuma linha mostra é lacuna, e a tecnologia entra sem ela.

## Dependências

**O que obter:** as dependências que o componente declara, com a versão.

- **Declaradas:** as dependências diretas de produção, no arquivo de build ou de pacotes (o arquivo da stack diz qual). Cada uma com `direct: true`, `declared: true`, o `scope` e a versão: a literal do arquivo, ou a que o arquivo de travamento de versões (lockfile) resolve, com `resolved: true`. A versão que vem de fora do projeto (uma herança, um gerenciador de versões central) e que nenhum arquivo do repositório mostra fica de fora da relação, e a lacuna diz de onde ela viria. As de teste e de desenvolvimento ficam de fora.
- **Transitivas** (as que chegam por outras): só de um inventário completo de dependências que já exista, gerado por uma ferramenta que a organização usa. Cada transitiva com `direct: false` e `via` (as diretas que a trazem). Rodar uma ferramenta para gerar esse inventário é executar algo no projeto: só com a permissão da pessoa, e com a saída fora do repositório. Não monte as transitivas à mão.

A chave segue a receita de biblioteca do modelo (`lib:<ecossistema>/...`), sem versão.

## API oferecida

**O que obter:** as APIs que o componente expõe, as operações de cada uma e o contrato delas.

Se o repositório tem um documento de contrato da API (uma especificação escrita antes do código), use-o: ele dá a API, as operações e o `Contract` com o `SPECIFIED_BY`. Sem ele, leia as rotas no código (o arquivo da stack diz onde), e não há `Contract`.

Para cada operação:
- **`Endpoint`:** a chave pela receita, com os parâmetros sem nome (`endpoint:orders-api/GET /orders/{}`); `method`; `path` com os nomes (`/orders/{id}`); `name` (`GET /orders/{id}`); `operationId`, o nome da função ou do método no código.
- **`HAS_ENDPOINT`** da API para o endpoint, com a evidência na linha do mapeamento.
- **`contract`** (opcional): o contrato da operação, em texto JSON, no formato que o modelo descreve (parâmetros, corpo, respostas e os tipos que eles usam). Vale a pena quando os tipos são claros. Como os tipos da linguagem viram tipos JSON está no arquivo da stack.

A API em si: `Api` (`kind: http`, `name`) e `PROVIDES` do componente, com a evidência no ponto de entrada da aplicação ou na configuração da API. Ficam de fora as rotas de saúde e de métricas, a documentação navegável, as rotas de teste e as operações com caminho montado em execução, que vão para as lacunas.

## Chamadas

**O que obter:** as APIs que o componente chama, de quem são, e cada operação que ele usa.

Comece pela configuração: ela diz para onde o componente fala (propriedades e variáveis com URL ou host, como `*.url`, `*.base-url`, `*_URL`, `*_HOST`). Siga cada uma até o código que a lê, e daí até as chamadas. Os clientes HTTP declarados (interfaces anotadas, clientes gerados a partir de um contrato) dão o serviço e as operações direto. O arquivo da stack diz como cada um aparece.

Para cada serviço chamado:
- `CONSUMES` do componente para `api:<serviço>/http`, com a evidência no cliente;
- `CALLS` para cada `endpoint:<serviço>/<MÉTODO> <caminho>`, com a evidência no método que chama.

O serviço chamado é o do host da base URL ou o nome lógico do cliente. O caminho é o que o provedor vê: se a base URL tem caminho (`http://catalog-api:8080/v1`), ele entra no começo de cada operação. O destino que só existe num ambiente ou numa variável sem valor padrão vira lacuna. Chamadas a serviços de fora da organização (gateway de pagamento, API pública) entram do mesmo jeito.

## Eventos

**O que obter:** os tópicos e as filas em que o componente publica e que ele consome.

O grafo guarda o **endereço do canal** e a **direção**: `Topic` com `kind` (`topic`, ou `queue` para fila), `PUBLISHES` e `SUBSCRIBES`. O consumidor aparece como um ouvinte registrado no canal, e o produtor, como um envio para ele. O arquivo da stack diz como cada biblioteca de mensageria aparece.

A evidência do tópico é a linha da configuração que dá o nome; a da relação, o envio ou o ouvinte. Num broker em que quem publica escreve num ponto de troca e quem consome lê uma fila ligada a ele, use a fila em `SUBSCRIBES` e o ponto de troca em `PUBLISHES`, e registre nas lacunas a ligação entre os dois. Com um documento de contrato dos eventos no repositório, ele dá também o `Contract` e o `SPECIFIED_BY`.

## Dados

**O que obter:** as tabelas, coleções e outros conjuntos de dados que o componente define, lê e escreve.

O mapeamento dos dados (entidades, modelos, esquemas) e as consultas do código mostram o que ele usa. O arquivo da stack diz como cada biblioteca de acesso a dados aparece.

- **`Dataset`:** a chave `dataset:<componente>/<nome>`, com `store` (`relational`, `document`, `key-value`) e `kind` (`table`, `collection`).
- **`OWNS_DATA`:** só quando o mapeamento é do próprio componente, com a evidência na entidade ou no modelo.
- **`READS` e `WRITES`:** pelas operações usadas no código, com a evidência na linha da primeira chamada.
- **Fica de fora:** consulta montada em execução e nome que não é literal, que vão para as lacunas.
- **Migrações de esquema:** confirmam nomes de tabela, mas não são acesso.

## Contratos

**O que obter:** os contratos em que o componente é consumidor, quando a organização registra o que cada consumidor espera da API de outro.

Eles ficam no repositório do componente, em geral junto dos testes ou como artefato deles. Um registro central de contratos é de outra fonte. Para cada contrato:
- `Contract`, com o `kind` do formato entre os valores do modelo e a chave pela receita;
- `SPECIFIED_BY` da API do provedor para o contrato;
- `CONSUMES`;
- `CALLS` para cada interação que corresponda a uma operação conhecida do provedor.

Interação sem operação conhecida fica só no `CONSUMES`. Não gere contratos: eles são produzidos pelos times. Um formato sem valor correspondente no modelo vai para as lacunas.

## Infraestrutura que ele usa

**O que obter:** os bancos, brokers, caches e armazenamentos que o componente usa, pelo motor (PostgreSQL, MongoDB, Kafka, Redis, RabbitMQ), e o tipo de acesso. É o que o código diz em qualquer ambiente: ele sabe que fala com um MongoDB, mas não qual servidor de cada ambiente.

O motor aparece em mais de um lugar, e um só basta como evidência:
- a dependência do driver, do cliente ou do starter (o driver do PostgreSQL, o starter de dados do MongoDB, o binder do Kafka);
- o esquema da URL de conexão na configuração padrão (`jdbc:postgresql://`, `mongodb://`, `redis://`, `amqp://`);
- a configuração do framework para aquele motor (as propriedades do Kafka, do Redis).

O arquivo da stack diz onde cada framework declara isso.

| Fato | Cuidado |
|---|---|
| Que motor o componente usa | `USES_TECHNOLOGY` do componente para a tecnologia, com a chave em minúsculas (`tech:postgresql`, `tech:mongodb`, `tech:kafka`): a mesma que as fontes de infraestrutura usam para dizer o que cada servidor roda (`RUNS`). Antes de criar a chave, procure a tecnologia no grafo e use a dele |
| Tipo de acesso | `access`: `read`, `write` ou `read-write`, pelo que o código faz (só consultas, só publica, lê e grava). Sem como saber, deixe de fora |
| Banco embutido ou de teste | Um banco em memória (H2, SQLite de teste) ou um container de teste não é infraestrutura de execução: fica de fora |

Não registre o servidor, o banco ou o tópico de um ambiente (`USES_RESOURCE`, `HOSTED_ON`), nem leia os arquivos de configuração ou de implantação de cada ambiente para isso: a instância de cada ambiente é afirmada por quem lê o ambiente, e liga-se ao que o código diz pela tecnologia. Um endereço que só existe num ambiente também não é lacuna.

**Valores com variável.** Resolva uma referência a variável (`${app.topic:orders.created}`) pelo valor padrão do próprio arquivo, que vale para a linha principal. Sem valor padrão, ela vai para as lacunas, com o nome da variável. Nunca use uma referência sem valor como nome.

## Versões de APIs e tópicos

Sempre que achar a versão de uma operação, de uma API ou de um tópico, em qualquer padrão, leve-a à carga. Ela pode estar no caminho, no host, no nome do tópico, num cabeçalho, no tipo de mídia ou numa anotação.

O formato é `v<N>` (só a maior). A release do componente não é versão de interface. Interface sem versão é o caso comum: não invente uma.

| Versionamento | Na carga |
|---|---|
| No caminho (`/v2/orders`) | `api:<serviço>/v2/http` com `version: v2`, e os endpoints `endpoint:<serviço>/v2/<MÉTODO> /v2/orders`. Uma API por versão, no provedor e nos clientes |
| No host (`orders-api-v2`) | O cliente consome `api:orders-api/v2/http`, mas chama os endpoints do código, sem versão (`endpoint:orders-api/GET /orders`). O provedor só afirma a API do código. A versão exposta, ligada à do código, é afirmada por quem lê a implantação |
| No nome do tópico (`order-created.v2`) | `topic:order-created.v2`, com `version: v2` |
| Outro padrão (cabeçalho, tipo de mídia) | A versão na chave e em `version`, com a evidência onde ela aparece. Se não tiver certeza de que ela separa interfaces que convivem, registre a lacuna |

As regras completas estão em [../produto/MODELO.md](../produto/MODELO.md#versões-de-apis-e-tópicos). Quando os lados discordam (o cliente chama a v2 e o provedor não tem v2), use o que cada fonte diz e registre a diferença.
