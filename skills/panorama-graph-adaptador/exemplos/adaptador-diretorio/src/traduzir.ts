import { groupKey, levelKey, personKey, type Snapshot } from "@panorama-graph/sdk";
import type { Row } from "./csv";

/** O que o export do diretório traz: os níveis, os grupos e as pessoas, cada linha com o número dela. */
export type Export = { niveis: Row[]; grupos: Row[]; pessoas: Row[] };

export type Translation = { snapshot: Snapshot; warnings: string[] };

type Node = NonNullable<Snapshot["nodes"]>[number];
type Relation = NonNullable<Snapshot["relations"]>[number];

export const SOURCE = "directory";
export const PRODUCER = { name: "adaptador-diretorio", version: "1.0.0" };

/**
 * Traduz o export num retrato só, da fonte `directory` no escopo `{ tenant }`: o diretório inteiro, lido de uma
 * vez. É uma função pura (sem rede, sem relógio), para o teste conferir o retrato inteiro.
 *
 * O que o export não diz fica de fora, com um aviso: uma linha sem identificador, um grupo que aponta para um
 * nível ou um pai que não existe. Nada é deduzido.
 */
export function traduzir(exp: Export, tenant: string, observedAt: string): Translation {
  const warnings: string[] = [];
  const nodes: Node[] = [];
  const relations: Relation[] = [];
  const seen = new Set<string>();

  // Uma chave repetida recusaria o retrato inteiro: fica a primeira linha, e a repetida (com as relações dela) sai.
  const addNode = (n: Node): boolean => {
    if (seen.has(n.key)) {
      warnings.push(`${n.evidence}: ${n.key} repetido, fica a primeira linha`);
      return false;
    }
    seen.add(n.key);
    nodes.push(n);
    return true;
  };
  // Uma propriedade vazia no export não vai ao retrato: o nó fica sem ela, em vez de afirmar um texto vazio.
  const props = (p: Record<string, string | number | boolean | undefined>): Record<string, string | number | boolean> =>
    Object.fromEntries(Object.entries(p).filter((e): e is [string, string | number | boolean] => e[1] !== undefined && e[1] !== ""));

  const niveis = new Set<string>();
  for (const { line, values: v } of exp.niveis) {
    const evidence = `niveis.csv#L${line}`;
    if (!v.nivel) { warnings.push(`${evidence}: nível sem identificador`); continue; }
    const order = Number(v.ordem);
    niveis.add(v.nivel);
    addNode({
      key: levelKey(v.nivel),
      type: "OrgLevel",
      props: props({ name: v.nome, order: Number.isInteger(order) ? order : undefined, team: v.time === "true" }),
      evidence,
    });
  }

  const grupos = new Set(exp.grupos.map((r) => r.values.id).filter(Boolean));
  for (const { line, values: v } of exp.grupos) {
    const evidence = `grupos.csv#L${line}`;
    if (!v.id) { warnings.push(`${evidence}: grupo sem identificador`); continue; }
    if (!addNode({ key: groupKey(v.id), type: "Group", props: props({ name: v.nome }), evidence })) continue;
    if (v.nivel && niveis.has(v.nivel)) relations.push({ type: "AT_LEVEL", from: groupKey(v.id), to: levelKey(v.nivel), evidence });
    else if (v.nivel) warnings.push(`${evidence}: o nível "${v.nivel}" não está em niveis.csv`);
    if (v.pai && grupos.has(v.pai)) relations.push({ type: "PART_OF", from: groupKey(v.id), to: groupKey(v.pai), evidence });
    else if (v.pai) warnings.push(`${evidence}: o grupo pai "${v.pai}" não está em grupos.csv`);
  }

  for (const { line, values: v } of exp.pessoas) {
    const evidence = `pessoas.csv#L${line}`;
    if (!v.login) { warnings.push(`${evidence}: pessoa sem login`); continue; }
    if (!addNode({ key: personKey(v.login), type: "Person", props: props({ name: v.nome, email: v.email }), evidence })) continue;
    if (!v.grupo) continue;
    if (!grupos.has(v.grupo)) { warnings.push(`${evidence}: o grupo "${v.grupo}" não está em grupos.csv`); continue; }
    relations.push({
      type: "MEMBER_OF",
      from: personKey(v.login),
      to: groupKey(v.grupo),
      props: props({ role: v.papel, lead: v.lider === "true" ? true : undefined }),
      evidence,
    });
  }

  return { snapshot: { source: SOURCE, scope: { tenant }, observedAt, producer: PRODUCER, nodes, relations }, warnings };
}
