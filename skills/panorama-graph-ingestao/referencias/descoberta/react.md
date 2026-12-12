# Descoberta num frontend web

Onde estão os fatos de um site, SPA ou micro-frontend: React, Next.js, Vue, Angular ou Svelte. O que obter em cada assunto, e o que fazer quando não resolve, está em [../descoberta.md](../descoberta.md). As tabelas trazem os frameworks e as bibliotecas mais comuns, como exemplos: outro framework segue o mesmo raciocínio, partindo de como ele declara rotas, clientes, mensagens e dados.

Um frontend é `kind: web`. Em geral ele não oferece API nem tem dados: o que importa nele é a identidade, a stack, as dependências e as APIs que ele chama. Um Next.js com rotas de API ou um servidor próprio (SSR com Express) oferece API também: veja [API oferecida](#api-oferecida).

## Identidade e stack

| Fato | Onde |
|---|---|
| Nome do componente | O nome com que ele é implantado (nos arquivos de implantação do repositório), o host em que ele é servido, ou o nome do micro-frontend na configuração da federação (`name` do `ModuleFederationPlugin`). O `name` do `package.json` só quando ele bate com um desses |
| Versão do artefato | `version` do `package.json`, ou a tag do commit |
| Pacote publicado | Uma biblioteca de componentes (design system) publicada: `package.json` sem `"private": true`, com `publishConfig`. É `kind: library`, e não `web` |
| Framework | `react`, `next`, `vue`, `nuxt`, `@angular/core`, `svelte`, `@sveltejs/kit` nas `dependencies`, com a versão do lockfile |
| Build | `vite`, `webpack`, `@angular/cli`, `react-scripts` (Create React App), com a versão do lockfile |
| TypeScript, Node | `typescript` nas dependências; o Node de `engines`, `.nvmrc` ou `.node-version` |

Bibliotecas de interface, de estado e de chamadas (`@mui/material`, `redux`, `@tanstack/react-query`, `axios`) são dependências, e não stack ([../descoberta.md](../descoberta.md#stack)).

## Dependências

Como no [Node](node.md#dependências): as `dependencies` do `package.json`, com a versão do lockfile, e as `devDependencies` de fora. Num frontend, muita coisa de produção vai em `devDependencies` porque entra no bundle: siga o que o projeto declara, sem mover nada.

## Chamadas

O frontend chama as APIs pelo navegador. A base URL vem de uma variável lida no build:

| Ferramenta | Variáveis |
|---|---|
| Vite | `import.meta.env.VITE_*`, nos arquivos `.env`, `.env.<modo>` |
| Create React App | `process.env.REACT_APP_*` |
| Next.js | `process.env.NEXT_PUBLIC_*` (navegador) e as demais (servidor), no `.env*` ou no `next.config.js` (`env`, `rewrites`) |
| Angular | `environment.ts` e `environment.<ambiente>.ts` (`apiUrl`) |

Um `.env` ou `environment.ts` versionado e usado no build da linha principal vale como a configuração padrão. Os de cada ambiente (`.env.production`, `environment.prod.ts`) dizem os endereços daquele ambiente e ficam de fora.

| Onde | Serviço chamado e operações |
|---|---|
| `axios.create({ baseURL })`, `fetch(\`${API_URL}/orders\`)` | O serviço vem do host da base URL; as operações, das chamadas com caminho literal |
| `@tanstack/react-query`, `swr`, `RTK Query` (`createApi({ baseQuery: fetchBaseQuery({ baseUrl }) })`) | Siga a função de busca até a chamada; no RTK Query, cada `endpoint` com o `query` dá a operação |
| Cliente gerado (`orval`, `openapi-typescript`, `@hey-api/openapi-ts`) | O serviço vem da base configurada; as operações, das funções usadas |
| Apollo, `urql` (GraphQL) | GraphQL é HTTP: `CONSUMES` da API do serviço (`api:<serviço>/http`) e `CALLS` para o `POST` do caminho do GraphQL (`endpoint:<serviço>/POST /graphql`). As queries e mutations não cabem no modelo |
| `rewrites` do Next.js, `proxy` do Vite ou do `package.json` | O destino real das chamadas para `/api/...`: o serviço é o host do destino |

Chamar o próprio BFF é o caso comum: o serviço é o BFF. Uma base URL relativa (`/api`), sem proxy ou rewrite no repositório, é servida por quem publica o frontend: vira lacuna, com a base.

## API oferecida

Só quando o projeto tem servidor:
- **Next.js:** `pages/api/**` (cada arquivo é uma rota; o método vem do `req.method` tratado) e `app/**/route.ts` (cada função exportada `GET`, `POST`... é uma operação). Segmentos `[id]` viram `{id}` no `path` e `{}` na chave.
- **Servidor próprio** (Express, Fastify servindo o SSR): como no [Node](node.md#api-oferecida).

As páginas não são API.

## Eventos e dados

Um frontend não publica em tópicos nem acessa banco. Se o código fizer isso (um route handler do Next.js que grava num banco), siga o [Node](node.md#dados).
