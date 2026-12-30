function saveBlob(blob, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function styleSheet(ws) {
  ws.columns.forEach((c) => (c.width = 23));
  let header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF007E73" },
  };
  ws.views = [{ state: "frozen", ySplit: 1 }];
}
function exportsMenu() {
  if (dirty || output.invalid) return;
  modal(
    t("Export report", "Xuất báo cáo"),
    "<p>" +
      t(
        "Full filtered series, including source identifiers and hidden worksheet rows. Chart zoom and the signals-only table toggle are ignored.",
        "Xuất chuỗi sau lọc, gồm tên nguồn và dòng ẩn. Bỏ qua thu phóng và bộ lọc chỉ xem cảnh báo.",
      ) +
      "</p>" +
      ["PDF", "Word", "Excel"]
        .map(
          (z, i) =>
            '<button class="choice" onclick="report(' +
            i +
            ')">' +
            icon(["file-text", "file-type", "file-spreadsheet"][i]) +
            z +
            "<small>." +
            ["pdf", "docx", "xlsx"][i] +
            "</small></button>",
        )
        .join("") +
      '<div class="error"></div>',
  );
}
async function report(i) {
  const err = $("dialog .error");
  err.textContent = t("Preparing…", "Đang tạo…");
  try {
    const { stats, summary, message, notes, head, table, details, chartNote } =
      output;
    let title = names()[state.mode] + " • " + views()[state.view],
      date = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
      file = "HT-TrendLab-1.5-" + keys[state.mode] + "-" + date.slice(0, 10),
      brand = "HT TrendLab   /   V1.5",
      meta = [
        brand + "     " + date,
        source(),
        ...details,
        chartNote,
        t("Group filter", "Lọc nhóm") +
          " " +
          (state.filter || t("All", "Tất cả")) +
          " · " +
          t("Split", "Tách") +
          " " +
          state.split,
      ],
      pairs = [...stats, ...summary].map(([a, b]) => [a, String(b)]),
      tables = [
        [
          t("Statistical summary", "Thống kê"),
          [t("Metric", "Chỉ số"), t("Value", "Giá trị")],
          pairs,
        ],
        ...(output.correlations ? [["Pearson", ...output.correlations]] : []),
        ...(analysis.groups.length > 1
          ? [[t("Groups", "Nhóm"), ...groupTable()]]
          : []),
        [t("Observations", "Kết quả"), head, table],
      ];
    let foot = [...notes, caution()];
    chart.dispatchAction({ type: "dataZoom", start: 0, end: 100 });
    chart.dispatchAction({ type: "hideTip" });
    let png = chart.getDataURL({ pixelRatio: 2, backgroundColor: "white" }),
      w = chart.getWidth(),
      h = chart.getHeight(),
      height = Math.min(280, (510 * h) / w),
      width = (height * w) / h;
    if (i === 2) {
      const wb = new ExcelJS.Workbook(),
        ws = wb.addWorksheet("HT TrendLab");
      ws.addRow([title]);
      [...meta, message, ...foot].forEach((x) => ws.addRow([x]));
      styleSheet(ws);
      ws.getColumn(1).width = 108;
      ws.eachRow((r) => {
        r.alignment = { wrapText: true, vertical: "middle" };
        r.height = Math.min(
          400,
          20 + 16 * Math.floor(r.getCell(1).text.length / 85),
        );
      });
      ws.addImage(wb.addImage({ base64: png, extension: "png" }), {
        tl: { col: 0, row: ws.rowCount + 1 },
        br: { col: 0.9, row: ws.rowCount + 1 + Math.ceil(height / 16) },
      });
      tables.forEach(([name, cols, data], idx) => {
        let sheet = wb.addWorksheet(name);
        sheet.addRow(cols);
        sheet.addRows(data);
        styleSheet(sheet);
        sheet.autoFilter = {
          from: { row: 1, column: 1 },
          to: { row: 1, column: cols.length },
        };
      });
      const raw = wb.addWorksheet("Data");
      raw.addRow([
        "#",
        batch(),
        "X",
        "X2",
        result(),
        t("Group", "Nhóm"),
        "Input",
        "Output",
      ]);
      analysis.rows.forEach((r) =>
        raw.addRow([
          r.original || r.id,
          r.label,
          r.x,
          r.z ?? "",
          r.y,
          r.group || "",
          r.a ?? "",
          r.b ?? "",
        ]),
      );
      styleSheet(raw);
      saveBlob(new Blob([await wb.xlsx.writeBuffer()]), file + ".xlsx");
    } else if (i === 1) {
      const {
        Document,
        Paragraph,
        TextRun,
        Table,
        TableRow,
        TableCell,
        ImageRun,
        Packer,
        WidthType,
      } = docx;
      const para = (v, size = 21, bold = false, color = "193847") =>
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({ text: String(v), size, bold, color, font: "Arial" }),
          ],
        });
      let parts = [
        para(brand + "    " + date, 22, true, "007E73"),
        para(title, 36, true),
        ...meta.slice(1).map((v) => para(v)),
        new Paragraph({
          children: [
            new ImageRun({
              type: "png",
              data: Uint8Array.from(atob(png.split(",")[1]), (c) =>
                c.charCodeAt(0),
              ),
              transformation: { width: width * 1.18, height: height * 1.18 },
            }),
          ],
        }),
        para(message, 23, true, "007E73"),
        ...foot.map((v) => para(v, 18)),
      ];
      for (let [name, cols, data] of tables) {
        parts.push(
          para(name, 27, true),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [cols, ...data].map(
              (row, j) =>
                new TableRow({
                  tableHeader: j === 0,
                  children: row.map(
                    (v) =>
                      new TableCell({
                        shading: {
                          fill: !j ? "007E73" : j % 2 ? "EFF7F6" : "FFFFFF",
                        },
                        children: [para(v, 18, !j, j ? "193847" : "FFFFFF")],
                      }),
                  ),
                }),
            ),
          }),
        );
      }
      saveBlob(
        await Packer.toBlob(new Document({ sections: [{ children: parts }] })),
        file + ".docx",
      );
    } else {
      const pdf = new jspdf.jsPDF({ unit: "pt", format: "a4", compress: true });
      fonts.forEach((f, j) => {
        let n = "R" + j + ".ttf";
        pdf.addFileToVFS(n, f);
        pdf.addFont(n, "R", j ? "bold" : "normal");
      });
      const green = "#007E73",
        ink = "#173746";
      function text(v, x, y, size = 10, bold = false, c = ink, width = 515) {
        pdf.setFont("R", bold ? "bold" : "normal");
        pdf.setFontSize(size);
        pdf.setTextColor(c);
        let lines = pdf.splitTextToSize(String(v), width);
        pdf.text(lines, x, y);
        return lines.length * size * 1.22;
      }
      function rect(x, y, w, h, c) {
        pdf.setFillColor(c);
        pdf.rect(x, y, w, h, "F");
      }
      let y = 0;
      function page() {
        if (y) pdf.addPage();
        rect(0, 0, 596, 6, green);
        text(brand, 40, 36, 13, true, green);
        text(date, 433, 36, 10);
        text(title, 40, 812, 10, true, green);
        text(pdf.getNumberOfPages(), 535, 812);
        y = 65;
      }
      function para(v, size = 10, bold = false, c = ink) {
        pdf.setFont("R", bold ? "bold" : "normal");
        pdf.setFontSize(size);
        for (let l of pdf.splitTextToSize(String(v), 510)) {
          if (y > 775) page();
          text(l, 40, y, size, bold, c);
          y += size * 1.3;
        }
        y += 5;
      }
      page();
      para(title, 21, true);
      meta.slice(1).forEach((v) => para(v));
      if (y + height > 775) page();
      pdf.addImage(png, "PNG", 40, y, width, height);
      y += height + 18;
      para(message, 12, true, green);
      foot.forEach((v) => para(v));
      for (let [name, cols, data] of tables) {
        if (y > 640 || name === tables.at(-1)[0]) page();
        let cw = 515 / cols.length;
        function row(r, idx) {
          pdf.setFont("R", idx ? "normal" : "bold");
          pdf.setFontSize(9);
          let rh =
            11 *
              Math.max(
                ...r.map((v) => pdf.splitTextToSize(String(v), cw - 8).length),
              ) +
            11;
          if (y + rh > 785) {
            page();
            if (idx) row(cols, 0);
          }
          rect(40, y, 515, rh, idx ? (idx % 2 ? "#EEF7F6" : "#FFFFFF") : green);
          r.forEach((v, j) =>
            text(
              v,
              44 + cw * j,
              y + 14,
              9,
              !idx,
              idx ? ink : "#FFFFFF",
              cw - 8,
            ),
          );
          y += rh;
        }
        para(name, 15, true);
        row(cols, 0);
        data.forEach((r, j) => row(r, j + 1));
        y += 24;
      }
      pdf.save(file + ".pdf");
    }
    dlg.close();
  } catch (e) {
    err.textContent = e.message;
  }
}
const initial =
  params.has("case") && cases[Number(params.get("case"))]
    ? Number(params.get("case"))
    : keys.indexOf(params.get("demo"));
if (initial >= 0) useDemo(initial);
else render();
