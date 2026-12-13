import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import fonte from "../fontes/registro-de-filas.ts";

// A fonte é chamada como o agente a chama: a fábrica com as options, o init com o contexto, e a consulta.
const dir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ctx = { component: "orders-api", options: {}, dir, env: {}, log: () => {} };

async function carregar() {
  const def = await (fonte as (o: Record<string, unknown>) => any)({ file: "fontes/dados/filas.json", baseUrl: "https://filas.example.com" });
  await def.init(ctx);
  return def;
}

test("o contexto diz que fatos a fonte sustenta e o que não deduzir", async () => {
  const def = await carregar();
  assert.equal(def.name, "registro-de-filas");
  assert.match(def.context, /PUBLISHES/);
  assert.match(def.context, /Não deduza/);
});

test("devolve só as filas ativas do serviço, com a evidência do registro", async () => {
  const def = await carregar();
  const r = await def.queries.filas_do_servico.run({ service: "orders-api" }, ctx);
  assert.deepEqual(r.data.filas.map((f: { nome: string }) => f.nome), ["pedidos.pedido-criado", "pedidos.pedido-cancelado.v2"]);
  assert.equal(r.evidence, "https://filas.example.com/servicos/orders-api");
});

test("uma fila desativada não aparece, e a falta de declaração vem com contexto", async () => {
  const def = await carregar();
  const r = await def.queries.filas_do_servico.run({ service: "checkout-api" }, ctx);
  assert.deepEqual(r.data.filas, []);
  assert.match(r.context, /não prova/);
});
