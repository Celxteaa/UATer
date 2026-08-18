/* UATer — Excel export / import module.
   Uses ExcelJS (loaded via CDN in index.html, cached by the service worker) because it
   supports real cell styling (fills, fonts, borders, column widths, freeze panes,
   autofilter) — required for a "neat, structured, comfortably colored" spreadsheet.
   Falls back gracefully with a clear error toast if the library failed to load
   (e.g. first-ever run while offline, before it has been cached).
*/

const STATUS_COLORS = {
  Pass: { fg: "FF1F9D6C", bg: "FFE7F7EF" },
  Fail: { fg: "FFE5484D", bg: "FFFDECEC" },
  Blocked: { fg: "FFB8790A", bg: "FFFFF6E5" },
  "Not Run": { fg: "FF667085", bg: "FFEEF1F4" },
  "N/A": { fg: "FF7C5CD4", bg: "FFF3EEFF" },
};

const PRIORITY_COLORS = {
  High: "FFFDECEC",
  Medium: "FFFFF6E5",
  Low: "FFEEF1F4",
};

const COLUMNS = [
  { key: "seq", header: "No.", width: 6 },
  { key: "code", header: "Test Case ID", width: 15 },
  { key: "module", header: "Module / Feature", width: 20 },
  { key: "title", header: "Test Case Title", width: 28 },
  { key: "precondition", header: "Precondition", width: 26 },
  { key: "steps", header: "Test Steps", width: 34 },
  { key: "expected", header: "Expected Result", width: 30 },
  { key: "actual", header: "Actual Result", width: 30 },
  { key: "status", header: "Status", width: 12 },
  { key: "priority", header: "Priority", width: 10 },
  { key: "testType", header: "Test Type", width: 14 },
  { key: "environment", header: "Environment", width: 16 },
  { key: "tester", header: "Tester", width: 16 },
  { key: "executedAt", header: "Execution Date", width: 14 },
  { key: "remarks", header: "Remarks", width: 26 },
];

const HEADER_FILL = "FF12181F";
const ACCENT_FILL = "FF2F6FED";
const BORDER = { style: "thin", color: { argb: "FFE2E6EA" } };

function ensureLib() {
  if (typeof ExcelJS === "undefined") {
    throw new Error(
      "The Excel engine hasn't loaded yet. Connect to the internet once so it can be cached, then it will keep working offline."
    );
  }
}

function styleHeaderRow(row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10.5 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = { bottom: { style: "thin", color: { argb: "FF2F3947" } } };
  });
  row.height = 22;
}

function applyBodyStyle(cell, isStripe) {
  cell.alignment = { vertical: "top", wrapText: true };
  cell.border = { bottom: BORDER, top: BORDER, left: BORDER, right: BORDER };
  cell.font = { size: 10.5, color: { argb: "FF1B222C" } };
  if (isStripe) {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF7F9FB" } };
  }
}

function downloadBlob(buffer, filename) {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function safeDate(v) {
  if (!v) return "";
  try {
    return new Date(v).toISOString().slice(0, 10);
  } catch (e) {
    return "";
  }
}

function buildTestCaseSheet(workbook, cases) {
  const sheet = workbook.addWorksheet("Test Cases", {
    views: [{ state: "frozen", ySplit: 1 }],
    properties: { tabColor: { argb: ACCENT_FILL } },
  });
  sheet.columns = COLUMNS.map((c) => ({ key: c.key, width: c.width }));
  const headerRow = sheet.addRow(COLUMNS.map((c) => c.header));
  styleHeaderRow(headerRow);

  cases.forEach((c, i) => {
    const row = sheet.addRow({
      seq: i + 1,
      code: c.code || "",
      module: c.module || "",
      title: c.title || "",
      precondition: c.precondition || "",
      steps: c.steps || "",
      expected: c.expected || "",
      actual: c.actual || "",
      status: c.status || "Not Run",
      priority: c.priority || "Medium",
      testType: c.testType || "",
      environment: c.environment || "",
      tester: c.tester || "",
      executedAt: safeDate(c.executedAt),
      remarks: c.remarks || "",
    });
    const isStripe = i % 2 === 1;
    row.eachCell((cell) => applyBodyStyle(cell, isStripe));

    const statusCell = row.getCell("status");
    const sc = STATUS_COLORS[c.status] || STATUS_COLORS["Not Run"];
    statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: sc.bg } };
    statusCell.font = { bold: true, size: 10.5, color: { argb: sc.fg } };
    statusCell.alignment = { vertical: "top", horizontal: "center" };

    const prioCell = row.getCell("priority");
    prioCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: PRIORITY_COLORS[c.priority] || PRIORITY_COLORS.Medium },
    };
    prioCell.alignment = { vertical: "top", horizontal: "center" };

    row.getCell("code").font = { name: "Consolas", bold: true, size: 10.5, color: { argb: "FF1D4FC2" } };
  });

  sheet.autoFilter = { from: "A1", to: `O${cases.length + 1}` };
  sheet.dataValidations.add(`I2:I${Math.max(cases.length + 1, 200)}`, {
    type: "list",
    allowBlank: true,
    formulae: ['"Pass,Fail,Blocked,Not Run,N/A"'],
  });
  sheet.dataValidations.add(`J2:J${Math.max(cases.length + 1, 200)}`, {
    type: "list",
    allowBlank: true,
    formulae: ['"High,Medium,Low"'],
  });
  return sheet;
}

function buildSummarySheet(workbook, project, cases) {
  const sheet = workbook.addWorksheet("Summary", {
    properties: { tabColor: { argb: HEADER_FILL } },
  });
  sheet.columns = [{ width: 26 }, { width: 18 }, { width: 40 }];

  const titleRow = sheet.addRow(["UAT SIGN-OFF SUMMARY", "", ""]);
  sheet.mergeCells(`A${titleRow.number}:C${titleRow.number}`);
  titleRow.getCell(1).font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
  titleRow.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
  titleRow.getCell(1).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  titleRow.height = 34;
  for (let c = 2; c <= 3; c++) {
    sheet.getRow(titleRow.number).getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
  }

  sheet.addRow([]);
  const meta = [
    ["Project", project.name || "Untitled Project"],
    ["Description", project.description || "-"],
    ["Report Generated", new Date().toLocaleString()],
    ["Total Test Cases", cases.length],
  ];
  meta.forEach(([label, value]) => {
    const r = sheet.addRow([label, value]);
    r.getCell(1).font = { bold: true, size: 10.5, color: { argb: "FF667085" } };
    r.getCell(2).font = { size: 10.5 };
  });

  sheet.addRow([]);
  const statusOrder = ["Pass", "Fail", "Blocked", "Not Run", "N/A"];
  const counts = {};
  statusOrder.forEach((s) => (counts[s] = 0));
  cases.forEach((c) => {
    counts[c.status] = (counts[c.status] || 0) + 1;
  });
  const total = cases.length || 1;
  const passRate = Math.round(((counts.Pass || 0) / total) * 1000) / 10;

  const headerRow = sheet.addRow(["Status", "Count", "% of Total"]);
  styleHeaderRow(headerRow);

  statusOrder.forEach((status) => {
    const count = counts[status] || 0;
    const pct = total ? Math.round((count / total) * 1000) / 10 : 0;
    const row = sheet.addRow([status, count, `${pct}%`]);
    const sc = STATUS_COLORS[status];
    row.eachCell((cell, colNum) => {
      applyBodyStyle(cell, false);
      if (colNum === 1) {
        cell.font = { bold: true, size: 10.5, color: { argb: sc.fg } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: sc.bg } };
      }
    });
  });

  sheet.addRow([]);
  const signOffRow = sheet.addRow(["Overall Pass Rate", `${passRate}%`, passRate >= 90 ? "READY FOR SIGN-OFF" : "NOT YET READY"]);
  signOffRow.getCell(1).font = { bold: true, size: 12 };
  signOffRow.getCell(2).font = { bold: true, size: 14, color: { argb: passRate >= 90 ? "FF1F9D6C" : "FFB8790A" } };
  signOffRow.getCell(3).font = { bold: true, size: 10.5, color: { argb: passRate >= 90 ? "FF1F9D6C" : "FFB8790A" } };

  return sheet;
}

const ExcelIO = {
  async exportProject(project, cases) {
    ensureLib();
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "UATer";
    workbook.created = new Date();
    buildSummarySheet(workbook, project, cases);
    buildTestCaseSheet(workbook, cases);
    const buffer = await workbook.xlsx.writeBuffer();
    const safeName = (project.name || "uat-project").replace(/[^a-z0-9\-_]+/gi, "-");
    downloadBlob(buffer, `${safeName}-UAT-${safeDate(Date.now())}.xlsx`);
  },

  async downloadTemplate(projectName) {
    ensureLib();
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "UATer";
    const sample = [
      {
        code: "TC-001",
        module: "Login",
        title: "Contoh: Pengguna dapat login dengan akun yang valid",
        precondition: "Contoh: Akun pengguna sudah terdaftar dan aktif",
        steps: "Contoh:\n1. Buka halaman login\n2. Masukkan email dan password yang valid\n3. Klik tombol Masuk",
        expected: "Contoh: Pengguna berhasil masuk dan diarahkan ke halaman dashboard",
        actual: "",
        status: "Not Run",
        priority: "High",
        testType: "Functional",
        environment: "Chrome / Staging",
        tester: "",
        executedAt: "",
        remarks: "",
      },
    ];
    buildTestCaseSheet(workbook, sample);
    const buffer = await workbook.xlsx.writeBuffer();
    const safeName = (projectName || "uat").replace(/[^a-z0-9\-_]+/gi, "-");
    downloadBlob(buffer, `${safeName}-import-template.xlsx`);
  },

  async parseFile(file) {
    ensureLib();
    const buffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet =
      workbook.getWorksheet("Test Cases") || workbook.worksheets[0];
    if (!sheet) throw new Error("No worksheet found in this file.");

    const headerRow = sheet.getRow(1);
    const colMap = {};
    headerRow.eachCell((cell, colNumber) => {
      const norm = String(cell.value || "").trim().toLowerCase();
      const found = COLUMNS.find((c) => c.header.toLowerCase() === norm);
      if (found) colMap[colNumber] = found.key;
    });

    const rows = [];
    const errors = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const obj = {};
      let hasContent = false;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const key = colMap[colNumber];
        if (!key) return;
        let val = cell.value;
        if (val && typeof val === "object" && val.richText) {
          val = val.richText.map((t) => t.text).join("");
        }
        if (val && typeof val === "object" && val.text) {
          val = val.text;
        }
        val = val === null || val === undefined ? "" : String(val).trim();
        if (val) hasContent = true;
        obj[key] = val;
      });
      if (!hasContent) return;
      if (!obj.title) {
        errors.push(`Row ${rowNumber}: missing "Test Case Title" — skipped.`);
        return;
      }
      const validStatuses = ["Pass", "Fail", "Blocked", "Not Run", "N/A"];
      if (obj.status && !validStatuses.includes(obj.status)) {
        errors.push(`Row ${rowNumber}: unrecognized status "${obj.status}", set to "Not Run".`);
        obj.status = "Not Run";
      }
      const validPriorities = ["High", "Medium", "Low"];
      if (obj.priority && !validPriorities.includes(obj.priority)) {
        obj.priority = "Medium";
      }
      rows.push(obj);
    });

    return { rows, errors };
  },
};

window.ExcelIO = ExcelIO;
