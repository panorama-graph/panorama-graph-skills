# adaptador-diretorio

Publica no panorama-graph os níveis, os grupos e as pessoas de um export do diretório em CSV. É o exemplo da skill `panorama-graph-adaptador`: pequeno, mas completo.

## O que lê

Três arquivos de `DIRETORIO_DIR`, só de leitura:

| Arquivo | Colunas |
|---|---|
| `niveis.csv` | `nivel`, `nome`, `ordem` (1 no topo), `time` (`true` nos níveis cujos grupos são times) |
| `grupos.csv` | `id`, `nome`, `nivel`, `pai` |
| `pessoas.csv` | `login`, `nome`, `email`, `grupo`, `papel`, `lider` |

## O que publica

Um retrato da fonte `directory`, no escopo `{ tenant: <TENANT> }`: o diretório inteiro, a cada execução.

| Registro | Nó ou relação | Chave | Propriedades | Evidência |
|---|---|---|---|---|
| Linha de `niveis.csv` | `OrgLevel` | `level:<nivel>` | `name`, `order`, `team` | `niveis.csv#L<linha>` |
| Linha de `grupos.csv` | `Group` | `group:<id>` | `name` | `grupos.csv#L<linha>` |
| `nivel` do grupo | `AT_LEVEL` | `group:<id>` → `level:<nivel>` | — | a linha do grupo |
| `pai` do grupo | `PART_OF` | `group:<id>` → `group:<pai>` | — | a linha do grupo |
| Linha de `pessoas.csv` | `Person` | `person:<login>` | `name`, `email` | `pessoas.csv#L<linha>` |
| `grupo` da pessoa | `MEMBER_OF` | `person:<login>` → `group:<grupo>` | `role`, `lead` | a linha da pessoa |

## O que fica de fora

Com um aviso na saída, e nada no retrato:
- linha sem identificador (`nivel`, `id` ou `login`);
- grupo cujo nível ou pai não está no export, e pessoa cujo grupo não está;
- linha repetida: fica a primeira.

Coluna vazia não vira propriedade: a pessoa sem `email` no export fica sem e-mail no grafo.

## Configuração e uso

| Variável | O quê |
|---|---|
| `GRAPH_API_URL` | A API do grafo |
| `GRAPH_TOKEN` | O token, quando a instância exige |
| `DIRETORIO_DIR` | A pasta do export |
| `TENANT` | O escopo do retrato |
| `EVIDENCE_BASE` | Opcional: o começo comum da evidência (a URL do export) |

```sh
npm install
npm run lint && npm test
GRAPH_API_URL=http://localhost:3200 DIRETORIO_DIR=fixtures TENANT=example npm start -- --dry-run
```

Saída: `0` publicado (ou a API já tinha um retrato mais novo), `1` erro de uso, de leitura ou de modelo, `2` retrato recusado.
