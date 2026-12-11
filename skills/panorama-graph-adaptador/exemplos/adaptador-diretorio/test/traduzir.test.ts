import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsv } from "../src/csv";
import { traduzir } from "../src/traduzir";

const fixture = (f: string) => parseCsv(readFileSync(join(import.meta.dirname, "..", "fixtures", f), "utf8"));
const exp = () => ({ niveis: fixture("niveis.csv"), grupos: fixture("grupos.csv"), pessoas: fixture("pessoas.csv") });
const AT = "2026-12-01T12:00:00Z";

test("o retrato é da fonte directory, no escopo do tenant", () => {
  const { snapshot, warnings } = traduzir(exp(), "example", AT);
  assert.equal(snapshot.source, "directory");
  assert.deepEqual(snapshot.scope, { tenant: "example" });
  assert.equal(snapshot.observedAt, AT);
  assert.deepEqual(warnings, []);
});

test("cada linha vira um nó com a chave da receita e a evidência na linha", () => {
  const { snapshot } = traduzir(exp(), "example", AT);
  const node = (k: string) => snapshot.nodes?.find((n) => n.key === k);
  assert.deepEqual(node("level:time"), { key: "level:time", type: "OrgLevel", props: { name: "Time", order: 2, team: true }, evidence: "niveis.csv#L3" });
  assert.deepEqual(node("person:ana.lima")?.props, { name: "Ana Lima" }); // sem e-mail no export, sem e-mail no grafo
  assert.equal(snapshot.nodes?.length, 8);
});

test("as relações ligam grupo ao nível e ao pai, e pessoa ao grupo", () => {
  const { snapshot } = traduzir(exp(), "example", AT);
  const rel = (type: string, from: string) => snapshot.relations?.find((r) => r.type === type && r.from === from);
  assert.equal(rel("PART_OF", "group:orders-team")?.to, "group:loja");
  assert.equal(rel("AT_LEVEL", "group:loja")?.to, "level:diretoria");
  assert.deepEqual(rel("MEMBER_OF", "person:maria.silva")?.props, { role: "Tech Lead", lead: true });
  assert.deepEqual(rel("MEMBER_OF", "person:joao.souza")?.props, { role: "Desenvolvedor" });
});

test("o que o export não resolve vira aviso, e não fato", () => {
  const e = exp();
  e.pessoas.push({ line: 5, values: { login: "", nome: "Sem Login", grupo: "orders-team" } });
  e.pessoas.push({ line: 6, values: { login: "rui", nome: "Rui", grupo: "time-que-nao-existe" } });
  e.pessoas.push({ line: 7, values: { login: "maria.silva", nome: "Maria Silva", grupo: "catalog-team" } });
  const { snapshot, warnings } = traduzir(e, "example", AT);
  assert.deepEqual(warnings, [
    "pessoas.csv#L5: pessoa sem login",
    'pessoas.csv#L6: o grupo "time-que-nao-existe" não está em grupos.csv',
    "pessoas.csv#L7: person:maria.silva repetido, fica a primeira linha",
  ]);
  assert.ok(!snapshot.relations?.some((r) => r.to === "group:time-que-nao-existe"));
  assert.equal(snapshot.relations?.filter((r) => r.from === "person:maria.silva").length, 1);
});

test("a mesma entrada dá o mesmo retrato: a carga repetida só tem unchanged", () => {
  assert.deepEqual(traduzir(exp(), "example", AT), traduzir(exp(), "example", AT));
});
