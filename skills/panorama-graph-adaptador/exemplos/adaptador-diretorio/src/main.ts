import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PanoramaGraphClient, PanoramaGraphError } from "@panorama-graph/sdk";
import { parseCsv } from "./csv";
import { traduzir } from "./traduzir";

/**
 * Lê o export do diretório (DIRETORIO_DIR, com niveis.csv, grupos.csv e pessoas.csv) e publica o retrato.
 * Configuração só por ambiente: GRAPH_API_URL, GRAPH_TOKEN (quando a instância exige), TENANT e EVIDENCE_BASE.
 * `--dry-run` confere na API sem gravar. Saída: 0 publicado (ou retrato mais antigo que o da API), 1 erro de
 * uso, de leitura ou de modelo, 2 retrato recusado.
 */
async function main(): Promise<number> {
  const dryRun = process.argv.includes("--dry-run");
  const baseUrl = process.env.GRAPH_API_URL;
  const dir = process.env.DIRETORIO_DIR;
  const tenant = process.env.TENANT;
  if (!baseUrl || !dir || !tenant) {
    console.error("uso: GRAPH_API_URL=... DIRETORIO_DIR=... TENANT=... adaptador-diretorio [--dry-run]");
    return 1;
  }

  const graph = new PanoramaGraphClient({ baseUrl, token: process.env.GRAPH_TOKEN });
  try {
    await graph.assertModel(); // antes de ler a fonte: outra versão do modelo é erro, e nada vai

    // A leitura é inteira ou nada: um arquivo que falta interrompe, em vez de mandar um retrato parcial, em que o
    // que faltou viraria stale.
    let exp;
    try {
      const read = (f: string) => parseCsv(readFileSync(join(dir, f), "utf8"));
      exp = { niveis: read("niveis.csv"), grupos: read("grupos.csv"), pessoas: read("pessoas.csv") };
    } catch (e) {
      console.error(`não consegui ler o export: ${(e as Error).message}`);
      return 1;
    }
    const observedAt = new Date().toISOString();
    const { snapshot, warnings } = traduzir(exp, tenant, observedAt);
    if (process.env.EVIDENCE_BASE) snapshot.evidenceBase = process.env.EVIDENCE_BASE;
    for (const w of warnings) console.warn(`aviso: ${w}`);

    const result = await comNovasTentativas(() => graph.ingest(snapshot, { dryRun }));
    console.log(JSON.stringify({ dryRun, counts: result.counts }));
    return 0;
  } catch (e) {
    if (!(e instanceof PanoramaGraphError)) throw e;
    if (e.code === "outdated_snapshot") {
      console.log(`a API já tem um retrato mais novo de { tenant: ${tenant} }: nada a fazer`);
      return 0;
    }
    console.error(`${e.code}: ${e.message}`);
    if (e.code === "invalid_snapshot") console.error(JSON.stringify(e.details, null, 2));
    return e.code === "invalid_snapshot" || e.code === "invalid_request" ? 2 : 1;
  }
}

/** A API fora do ar ou com erro interno: o mesmo retrato de novo, com espera crescente. A carga é idempotente. */
async function comNovasTentativas<T>(fn: () => Promise<T>, tentativas = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const transitorio = e instanceof PanoramaGraphError && (e.code === "unreachable" || e.status >= 500);
      if (!transitorio || i >= tentativas) throw e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** (i - 1)));
    }
  }
}

process.exitCode = await main();
