/**
 * Leitura de um CSV simples (vírgula, primeira linha com os nomes das colunas, sem aspas). Um export real costuma
 * ter aspas e vírgulas dentro dos campos: use uma biblioteca de CSV. Cada linha guarda o número dela no arquivo,
 * que vira a evidência.
 */
export type Row = { line: number; values: Record<string, string> };

export function parseCsv(text: string): Row[] {
  const lines = text.split(/\r?\n/);
  const header = (lines[0] ?? "").split(",").map((h) => h.trim());
  const rows: Row[] = [];
  lines.slice(1).forEach((raw, i) => {
    if (!raw.trim()) return;
    const cells = raw.split(",");
    const values: Record<string, string> = {};
    header.forEach((h, j) => (values[h] = (cells[j] ?? "").trim()));
    rows.push({ line: i + 2, values });
  });
  return rows;
}
