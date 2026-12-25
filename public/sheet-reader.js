// Keep workbook parsing off the main thread. Return text, never HTML or executable formulas.
importScripts("/exceljs.min.js");
let sheets = [];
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
        values.push(
          cell.isMerged && cell.master.address !== cell.address
            ? ""
            : cell.value instanceof Date
              ? cell.value.toISOString().slice(0, 10)
              : String(cell.text || "").slice(0, 500),
        );
      }
      rows.push(values);
    }
    self.postMessage({ names: sheets.map((s) => s.name), rows });
  } catch {
    self.postMessage({ error: true });
  }
};
