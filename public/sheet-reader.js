// Keep workbook parsing off the main thread. Return text, never HTML or executable formulas.
importScripts("/exceljs.min.js");
let sheets = [];
function display(cell) {
  const value =
    cell.value?.formula || cell.value?.sharedFormula ? cell.result : cell.value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "number") {
    const fmt = /^(?:#,##)?0(?:\.(0{1,8}))?(%)?$/.exec(cell.numFmt || "");
    if (fmt) {
      const digits = fmt[1]?.length || 0;
      return value.toLocaleString("zh-CN", {
        style: fmt[2] ? "percent" : "decimal",
        useGrouping: cell.numFmt.includes(","),
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
    }
    return String(value);
  }
  return String(cell.text || "").slice(0, 500);
}
self.onmessage = async ({ data }) => {
  try {
    if (data.buffer) {
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(data.buffer, {
        ignoreNodes: [
          "picture",
          "drawing",
          "extLst",
          "dataValidations",
          "conditionalFormatting",
        ],
      });
      sheets = book.worksheets.filter((s) => s.state === "visible" || !s.state);
    }
    const sheet = sheets[data.index];
    if (!sheet) throw new Error();
    const rows = [],
      limit = Math.min(100, sheet.rowCount),
      cols = Math.min(30, sheet.columnCount);
    for (let r = 1; r <= limit; r++) {
      const row = sheet.getRow(r);
      if (row.hidden) continue;
      const values = [];
      for (let i = 1; i <= cols; i++) {
        if (sheet.getColumn(i).hidden) continue;
        const cell = row.getCell(i);
        if (cell.isMerged && cell.master.address !== cell.address) {
          values.push("");
          continue;
        }
        let span = 1;
        if (cell.isMerged) {
          while (
            i < cols &&
            row.getCell(i + 1).master.address === cell.address
          ) {
            i++;
            if (!sheet.getColumn(i).hidden) span++;
          }
        }
        const text = display(cell);
        values.push(span > 1 ? { text, span } : text);
      }
      rows.push(values);
    }
    self.postMessage({ names: sheets.map((s) => s.name), rows });
  } catch {
    self.postMessage({ error: true });
  }
};
