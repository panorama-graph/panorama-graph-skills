# Descoberta em Python

Onde estão os fatos de um serviço, worker ou job em Python. O que obter em cada assunto, e o que fazer quando não resolve, está em [../descoberta.md](../descoberta.md). As tabelas trazem os frameworks e as bibliotecas mais comuns, como exemplos: outro framework segue o mesmo raciocínio, partindo de como ele declara rotas, clientes, mensagens e dados.

## Identidade e stack

| Fato | Onde |
|---|---|
| Nome de serviço | O nome com que ele é implantado (nos arquivos de implantação do repositório) ou o host com que os outros o chamam. O `name` do `[project]` do `pyproject.toml` só quando ele bate com um desses |
| Versão do artefato | `version` do `[project]` (ou do `[tool.poetry]`), ou a tag do commit. Com `dynamic = ["version"]`, a versão vem da tag |
| Pacote publicado | Publicação configurada no CI (`twine upload`, `poetry publish`, `uv publish`): `lib:pypi/<nome>` e `PRODUCES` (`version`) |
| Python | `requires-python` no `pyproject.toml`, `python` em `[tool.poetry.dependencies]`, `.python-version`. A imagem base do `Dockerfile` é só pista |
| Gerenciador | `uv.lock`, `poetry.lock`, `Pipfile.lock`, sem versão |
| Frameworks | `fastapi`, `flask`, `django`, `celery` nas dependências, com a versão do lockfile ou do pin (`==`) |

Clientes, drivers e bibliotecas de apoio (`httpx`, `sqlalchemy`, `pydantic`, `confluent-kafka`) são dependências, e não stack ([../descoberta.md](../descoberta.md#stack)).

## Dependências

as `dependencies` do `[project]` (ou `[tool.poetry.dependencies]`), ou o `requirements.txt` de produção, com `scope: runtime`. Grupos de desenvolvimento e teste (`[project.optional-dependencies].dev`, `[tool.poetry.group.dev]`, `requirements-dev.txt`) ficam de fora. A versão é a do lockfile (`resolved: true`) ou a de um pin exato (`==2.1.0`); uma faixa (`>=2.0`) não é versão: a relação entra sem ela.

A chave é `lib:pypi/<nome>`, com o nome normalizado (minúsculas, `_` e `.` viram `-`), sem versão.

## Configuração

A configuração vem de variáveis de ambiente (`os.environ`, `os.getenv`), muitas vezes num módulo só: `pydantic-settings` (`BaseSettings`, com o padrão de cada campo), `settings.py` do Django (`DATABASES`, `CACHES`), `dynaconf`. Comece por ele. O valor padrão no código vale para a linha principal; o de cada ambiente está nos arquivos de implantação e fica de fora ([../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa)).

O motor de cada banco, broker e cache ([../descoberta.md](../descoberta.md#infraestrutura-que-ele-usa)) vem do pacote do driver (`psycopg`, `asyncpg`, `pymongo` ou `motor`, `redis`, `confluent-kafka` ou `aiokafka`, `pika`), do `ENGINE` em `DATABASES` do Django ou do esquema da URL padrão (`postgresql://`, `mongodb://`).

## API oferecida

| Framework | Onde |
|---|---|
| FastAPI | `@app.get`, `@router.post`..., com o prefixo de `APIRouter(prefix=...)` e de `app.include_router(router, prefix=...)` |
| Flask | `@app.route(..., methods=[...])`, `@bp.get`, com o `url_prefix` do `Blueprint` e do `register_blueprint` |
| Django e Django REST Framework | `urlpatterns` (`path`, `re_path`, `include` com prefixo); os `ViewSet` registrados num `router` geram as rotas de lista e detalhe |

**Contrato da operação.** No FastAPI, os modelos Pydantic do corpo e do `response_model` dão o schema: `str` → `string`, `int` → `integer`, `float`/`Decimal` → `number`, `bool` → `boolean`, `list[T]` → `array`, `Enum`/`Literal` → `enum`, `datetime` → `date-time`, `date` → `date`, `UUID` → `uuid`. Campo sem padrão e sem `Optional` é `required`. O `status_code` do decorador dá o status; sem ele, `200`. No DRF, os `Serializer`.

## Chamadas

| Onde | Serviço chamado e operações |
|---|---|
| `requests`, `httpx` (`httpx.Client(base_url=...)`), `aiohttp` com base URL de configuração | O serviço vem do host da base URL; as operações, das chamadas com caminho literal |
| Cliente gerado (`openapi-python-client`, `openapi-generator`) | O serviço vem da base configurada; as operações, das funções usadas |

## Eventos

| Onde | Direção |
|---|---|
| `confluent-kafka`: `consumer.subscribe([topico])` / `producer.produce(topico, ...)` | `SUBSCRIBES` / `PUBLISHES` |
| `aiokafka`: `AIOKafkaConsumer(topico)` / `AIOKafkaProducer.send(topico)` | `SUBSCRIBES` / `PUBLISHES` |
| `pika`, `aio-pika`: `basic_consume(queue=)` / `basic_publish(exchange=)` | `SUBSCRIBES` / `PUBLISHES` |
| `boto3` SQS e SNS (`receive_message`, `send_message`, `publish`) | Pela chamada |
| Celery: `@app.task` (consome a fila da task) / `.delay()`, `.apply_async()`, `send_task` (publica) | Pela chamada, com `kind: queue`. A fila é a do `task_routes` ou a padrão (`celery`) |

## Dados

| Onde | O que extrair |
|---|---|
| SQLAlchemy (`__tablename__`, `Table('nome', ...)`), SQLModel (`table=True`) | `relational`, pelo modelo |
| Django (`Meta.db_table`; sem ele, `<app>_<modelo>` em minúsculas) | `relational`, pelo modelo |
| `pymongo`, `motor` (`db['x']`, `db.x`), `beanie`, `mongoengine` (`meta = {'collection': ...}`) | `document`, `collection` |
| `psycopg`, `asyncpg` com SQL literal | `relational`, pela tabela |
| `redis` | `key-value` |
