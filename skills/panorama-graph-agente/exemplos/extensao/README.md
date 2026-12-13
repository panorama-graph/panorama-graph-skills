# Extensão de exemplo: Loja

O repositório de extensão do `panorama-agent` de uma loja fictícia. É o que uma organização mantém ao lado do agente, sem mudar o código dele:

| Arquivo | O que é |
|---|---|
| `package.json` | O agente como dependência (a versão fica no lockfile) e os scripts |
| `panorama-agent.config.json` | Os grupos do GitLab, a instrução curta, o contexto, a fonte, as skills e o MCP da wiki |
| `.env.example` | Os nomes das variáveis; copie para `.env`, fora do git |
| `contexto/framework-loja.md` | Como ler o framework interno (`always`: entra em toda análise) |
| `contexto/referencias/sistemas-externos.md` | Os parceiros e as chaves deles no grafo (`on-demand`: o analista lê quando encontra um destino de fora) |
| `fontes/registro-de-filas.ts` | Fonte própria: o export do registro de filas, com o contexto que diz que fatos ele sustenta e o que não deduzir |
| `fontes/dados/filas.json` | O export de exemplo |
| `test/registro-de-filas.test.ts` | A fonte chamada como o agente a chama, sem LLM |

```sh
npm install
npm run lint && npm test
cp .env.example .env            # e preencha
npm run check                   # configuração, grafo, GitLab, skills, contexto, fonte e MCPs
npm run analyze -- --component orders-api
```

Com pnpm, acrescente um `pnpm-workspace.yaml` com `allowBuilds: { esbuild: true }`, para o tsx carregar as fontes em TypeScript.

Sem o GitLab e sem a wiki configurados, o `check` aponta os dois e confere o resto. O MCP `wiki` é fictício: troque-o pelo da organização, ou tire-o.
