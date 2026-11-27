function save(name: string, type: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
export const downloadText = (name: string, text: string) => save(name, "text/plain;charset=utf-8", `\ufeff${text}`);

/** Saves rows as a CSV file that opens in Excel. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    let t = String(v);
    if (/^[=+@-]/.test(t) && typeof v === "string") t = "'" + t; // never let a cell run as a formula
    return `"${t.replace(/"/g, '""')}"`;
  };
  const csv = "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  save(name, "text/csv;charset=utf-8", csv);
}
