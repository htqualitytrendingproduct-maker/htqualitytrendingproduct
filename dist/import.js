const cases = [
  [0, "Assay", "Hàm lượng", "%", 97, 103],
  [1, "Long-term assay", "Hàm lượng dài hạn", "%", 95, 105],
  [2, "Tablet weight", "Khối lượng viên", "mg", 490, 510],
  [3, "Release assay", "Hàm lượng xuất xưởng", "%", 97, 103],
  [4, "Packaging yield", "Hiệu suất đóng gói", "%", 96, 100],
  [
    2,
    "Instrument comparison",
    "So sánh thiết bị",
    "%",
    97,
    103,
    100,
    0.46,
    "group",
  ],
  [
    0,
    "Analyst comparison",
    "So sánh kiểm nghiệm viên",
    "%",
    95,
    105,
    100,
    1.1,
    "group",
  ],
  [0, "Dissolution", "Độ hòa tan", "%", 80, null, 88, 3.1, "dist"],
  [2, "Fill volume", "Thể tích đóng lọ", "mL", 9.7, 10.3, 10, 0.075, "xr"],
  [2, "Seal strength", "Độ bền đường hàn", "N", 12, 20, 16, 0.98, "xs"],
  [2, "Slow pH shift", "Dịch chuyển pH", "pH", 6, 7, 6.45, 0.045, "ew"],
  [2, "Torque drift", "Thay đổi mô-men", "N·cm", 10, 18, 14, 0.6, "cus"],
  [1, "Moisture uptake", "Độ ẩm", "%", null, 4, 1, 0.08],
  [1, "Related substances", "Tạp chất liên quan", "%", null, 0.5, 0.07, 0.012],
  [4, "Blending loss", "Hao hụt trộn", "%", 95, 100, 97.7, 0.8],
  [
    3,
    "Before and after maintenance",
    "Trước và sau bảo trì",
    "mg",
    95,
    105,
    101,
    0.74,
    "group",
  ],
  [2, "Rejected units", "Đơn vị bị loại", "", null, null, 4, 1.4, "p"],
  [2, "Nonconforming packs", "Hộp không đạt", "", null, null, 6, 2.4, "np"],
  [2, "Surface defects", "Lỗi bề mặt", "", null, null, 8, 2.1, "c"],
  [2, "Defects per unit", "Số lỗi mỗi đơn vị", "", null, null, 10, 3, "u"],
  [
    0,
    "Pressure vs hardness",
    "Lực nén và độ cứng",
    "N",
    35,
    90,
    42,
    3,
    "scatter",
  ],
  [
    2,
    "Filling line intervention",
    "Can thiệp dây chuyền",
    "g",
    98,
    102,
    100,
    0.62,
    "group",
  ],
  [0, "Crossed Gage R&R", "Gage R&R chéo", "mm", 9, 11, 10, 0.035, "gage"],
  [0, "Two-factor regression", "Hồi quy hai biến", "N", 30, 90, 40, 1, "model"],
];
function optionsFor(mode, rows, more = {}) {
  return {
    mode,
    rows,
    unit: mode === 4 ? "%" : "",
    filter: "",
    split: 0,
    lo: null,
    hi: null,
    k: 3,
    run: 8,
    trend: 6,
    size: 5,
    den: 100,
    view: "line",
    n: [2, 3].includes(mode)
      ? Math.min(20, rows.length - (mode === 3 ? 1 : 0))
      : rows.length,
    ...more,
  };
}
function sample(i) {
  const [mode, en, vn, unit, lo, hi, u, sd, view = "line"] = cases[i];
  let seed = 1970 + i,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let rows =
    i < 5
      ? demo(mode)
      : Array.from({ length: mode === 1 ? 9 : 60 }, (_, j) => {
          const x =
            mode === 1
              ? [0, 1, 2, 3, 6, 9, 12, 18, 24][j]
              : i === 20
                ? 8 + j * 0.2
                : j + 1;
          let y = u + sd * (sum(Array.from({ length: 12 }, rand)) - 6);
          if (i === 5 || i === 6) y -= j % 3 === 2 ? sd * 2.3 : 0;
          if ([10, 11].includes(i) && j > 20) y += (sd * (j - 20)) / 15;
          if (i === 12) y += 0.127 * x;
          if (i === 13) y += 0.019 * x;
          if (i === 15 && j >= 30) y -= 1.8;
          if (i === 21 && j >= 30) y += 0.75;
          if (i >= 16 && i <= 19)
            y = j === 42 ? Math.round(u * 3.4) : Math.max(0, Math.round(y));
          if (i === 20) y += j * 0.62;
          if (i === 14) y = Math.min(100, y);
          let group =
            i === 5
              ? "HPLC-0" + ((j % 3) + 1)
              : i === 6
                ? "QC-0" + ((j % 3) + 1)
                : "";
          if (i === 22)
            return {
              x,
              label: "P" + ((j % 10) + 1),
              group: "QC-0" + (1 + Math.floor(j / 20)),
              y: +(
                y +
                ((j % 10) - 4.5) * 0.12 +
                Math.floor(j / 20) * 0.035
              ).toFixed(4),
            };
          if (i === 23) {
            let z = Math.round(10 + 30 * rand());
            return {
              x,
              label: "T" + (j + 1),
              z,
              y: +(y + 0.57 * x + 0.32 * z).toFixed(4),
            };
          }
          return {
            x,
            label: "B" + String(j + 1).padStart(3, "0"),
            group,
            y: +y.toFixed(4),
            ...(mode === 4 ? { a: 1000, b: +(10 * y).toFixed(3) } : {}),
          };
        });
  return optionsFor(mode, rows, {
    lo,
    hi,
    unit,
    view,
    demoIndex: i,
    split: [15, 21].includes(i) ? 30 : 0,
    predictor: i === 20 ? "kN" : i === 23 ? "X1" : "",
    secondX: i === 23 ? "X2" : "",
    gage: i === 22,
  });
}
function demos(category = -1) {
  modal(
    demoText() + " · " + cases.length,
    selectBox(
      t("Module", "Mô-đun"),
      "cat",
      [t("All modules", "Tất cả"), ...names()],
      category + 1,
      "demos(+this.value-1)",
    ) +
      cases
        .map(([i, en, vn], j) =>
          category !== -1 && i !== category
            ? ""
            : `<button class="choice" onclick="useDemo(${j})">${badge(i)}${t(en, vn)}<small>${names()[i]}</small></button>`,
        )
        .join(""),
  );
}
function useDemo(i) {
  dlg.close();
  state = sample(i);
  render();
  window.scrollTo(0, 0);
}
function source() {
  let i = state.demoIndex;
  return i == null
    ? state.source
    : demoTextShort() + " · " + t(cases[i][1], cases[i][2]);
}
function start(i = 0) {
  m = i;
  modal(
    importText(),
    `<p>${privacy()}</p>${selectBox(t("Analysis module", "Mô-đun phân tích"), "module", names(), i, "start(+this.value)")}<p>${desc()[m]}</p><button class="btn primary full" onclick="$('#file').click()">${icon("file-up")}${t("Choose Excel file", "Chọn tệp Excel")} (.xlsx)</button><p>${t("Use a trusted workbook with numeric values in chronological order. Include hidden rows in your review. Up to 5 MB, 5,000 results, first 150 columns. Paste formulas as values.", "Dùng tệp tin cậy với dữ liệu số theo thời gian, gồm cả dòng ẩn. Tối đa 5 MB, 5.000 kết quả, 150 cột đầu. Dán công thức dưới dạng giá trị.")}</p><div class="error"></div><div class="spread"><button class="link" onclick="demos(m)">${icon("circle-play")}${demoText()}</button><button class="link" onclick="template(m)">${icon("download")}${t("Excel template", "Mẫu Excel")}</button></div>`,
  );
}
async function template(i) {
  let wb = new ExcelJS.Workbook();
  cases.forEach(([mode, en], j) => {
    if (i !== mode) return;
    let s = sample(j),
      ws = wb.addWorksheet(en),
      group = s.rows.some((r) => r.group);
    ws.addRow(
      i === 4
        ? [batch(), t("Input", "Đầu vào"), t("Output", "Đầu ra")]
        : [
            i === 1 ? months() : batch(),
            result(),
            ...(group ? [t("Group", "Nhóm")] : []),
            ...(s.predictor ? ["X"] : []),
            ...(s.secondX ? ["X2"] : []),
          ],
    );
    s.rows.forEach((r) =>
      ws.addRow(
        i === 4
          ? [r.label, r.a, r.b]
          : [
              i === 1 ? r.x : r.label,
              r.y,
              ...(group ? [r.group] : []),
              ...(s.predictor ? [r.x] : []),
              ...(s.secondX ? [r.z] : []),
            ],
      ),
    );
    styleSheet(ws);
  });
  saveBlob(
    new Blob([await wb.xlsx.writeBuffer()]),
    "TrendLab-" + keys[i] + ".xlsx",
  );
}
let readToken = 0;
dlg.onclose = () => {
  if (dlg.open) return;
  dlg.innerHTML = "";
  readToken++;
  book = sheet = null;
  m = state?.mode ?? 0;
};
$("#file").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  let err = $("dialog .error"),
    request = ++readToken;
  err.textContent = t("Reading…", "Đang đọc…");
  try {
    if (f.size > 5242880 || !f.name.toLowerCase().endsWith(".xlsx"))
      throw Error();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await f.arrayBuffer());
    if (request !== readToken || !err.isConnected) return;
    book = wb;
    filename = f.name;
    mapping(0);
  } catch {
    err.textContent = t(
      "Choose a readable .xlsx file under 5 MB.",
      "Chọn tệp .xlsx đọc được dưới 5 MB.",
    );
  }
};
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .trim();
function mapping(id, h = 0) {
  sheet = book.worksheets[id];
  const cell = (j, c) => sheet.getRow(j).getCell(c);
  if (!h) {
    h = 1;
    let best = -1;
    for (let j = 1; j <= Math.min(12, sheet.rowCount); j++) {
      let score = sheet
        .getRow(j)
        .values.slice(1, 151)
        .filter((x) => typeof x === "string").length;
      if (score > best) {
        best = score;
        h = j;
      }
    }
  }
  headers = Array.from(
    { length: Math.min(sheet.columnCount, 150) },
    (_, c) => cell(h, c + 1).text.trim() || "#" + (c + 1),
  );
  const find = (reg, fallback) => {
    let pos = headers.findIndex((s) => reg.test(normalize(s)));
    return pos < 0 ? fallback : pos;
  };
  let a = find(
      m === 1 ? /month|thang|time/ : /batch|lot|^lo$|ma lo|date|ngay|sample/,
      0,
    ),
    b = find(
      m === 4
        ? /input|dau vao|theoretical/
        : /result|ket qua|value|assay|ham luong|weight|gia tri|dissolution/,
      1,
    );
  let optional = [t("None", "Không"), ...headers],
    key = "mapping-" + m + "-" + JSON.stringify(headers),
    saved;
  try {
    saved = JSON.parse(localStorage.getItem("ht-match") || "null");
    if (saved?.key !== key) saved = null;
  } catch {}
  const choice = (name, k, opts, val) =>
    selectBox(name, k, opts, saved?.[k] ?? val);
  let preview = [1, 2, 3]
    .filter((j) => h + j <= sheet.rowCount)
    .map((j) => headers.map((_, c) => cell(h + j, c + 1).text.slice(0, 48)));
  modal(
    names()[m],
    `<div class="grid">${selectBox(
      t("Sheet", "Trang tính"),
      "sheet",
      book.worksheets.map((w) => w.name),
      id,
      "mapping(+this.value)",
    )}${selectBox(
      t("Header row", "Dòng tiêu đề"),
      "head",
      Array.from({ length: Math.min(sheet.rowCount, 50) }, (_, i) => i + 1),
      h - 1,
      "mapping(" + id + ",+this.value+1)",
    )}</div><div class="scroll previewTable">${htmlTable(headers, preview)}</div><div class="grid">${choice(m === 1 ? months() : batch(), "label", headers, a)}${choice(m === 4 ? t("Input", "Đầu vào") : result(), "value", headers, b)}${m === 4 ? choice(t("Output", "Đầu ra"), "out", headers, find(/output|dau ra|actual/, 2)) : input(t("Unit", "Đơn vị"), "importUnit", "", "text")}${choice(t("Group / instrument", "Nhóm / thiết bị"), "group", optional, 1 + find(/group|nhom|analyst|instrument|thiet bi|kiem nghiem/, -1))}${m === 0 ? choice(t("Predictor X", "Biến X"), "predict", optional, 1 + find(/^x1?$|predictor/, -1)) + choice(t("Predictor X2", "Biến X2"), "zcol", optional, 1 + find(/^x2$/, -1)) : ""}${m === 0 ? choice(t("Second result column", "Cột kết quả thứ hai"), "second", optional, 0) : ""}${choice(t("Unit column", "Cột đơn vị"), "units", optional, 1 + find(/^unit|don vi/, -1))}</div>${bounds(null, null, "import")}<label class="row"><input id="remember" type="checkbox" ${saved ? "checked" : ""}>${t("Remember column mapping on this device", "Lưu ánh xạ cột trên thiết bị")}</label><p>${t("Check units. Excel percentages convert to percentage points. Two result columns are stacked as independent groups. Remove empty rows.", "Kiểm tra đơn vị. Ô % được đổi thành điểm phần trăm. Hai cột kết quả được ghép thành hai nhóm độc lập. Xóa các dòng trống.")}</p><div class="error"></div><button class="btn primary full" onclick="loadRows()">${t("Review analysis", "Phân tích")}</button>`,
  );
}
function loadRows() {
  try {
    const get = (k) => +($("#" + k)?.value || 0),
      h = get("head") + 1,
      L = get("label") + 1,
      V = get("value") + 1,
      G = get("group"),
      X = get("predict"),
      Z = get("zcol"),
      U = get("units"),
      O = m === 4 ? get("out") + 1 : 0,
      B = get("second"),
      cols = [L, V, G, X, Z, U, O, B].filter(Boolean);
    const fail = (en, vn) => {
      throw Error(t(en, vn));
    };
    if (
      new Set(cols).size !== cols.length ||
      (Z && !X) ||
      (B && (G || X)) ||
      !headers.length
    )
      fail(
        "Use distinct columns. For two result columns clear group and X.",
        "Chọn các cột khác nhau. Khi dùng hai cột kết quả hãy bỏ nhóm và X.",
      );
    let size = (sheet.rowCount - h) * (B ? 2 : 1);
    if (size < (m === 3 ? 3 : 2) || size > 5000)
      fail(
        "Check row count (2–5,000, minimum 3 for OOT).",
        "Kiểm tra số dòng (2–5.000, OOT cần ít nhất 3).",
      );
    let rows = [],
      seen = new Set(),
      dups = 0,
      unit = "",
      pct = null;
    for (const col of [V, B].filter(Boolean))
      for (let j = h + 1; j <= sheet.rowCount; j++) {
        let row = sheet.getRow(j),
          cell = (c) => row.getCell(c),
          bad = () =>
            fail(
              "Check row " +
                j +
                " for missing values, formulas, units, month order or invalid numbers.",
              "Kiểm tra dòng " +
                j +
                " về ô trống, công thức, đơn vị, thứ tự tháng hoặc giá trị số.",
            );
        function textAt(c) {
          let v = cell(c);
          if (
            v.formula ||
            v.value?.error ||
            !v.text.trim() ||
            v.text.length > 120
          )
            bad();
          return v.value instanceof Date
            ? v.value.toISOString().slice(0, 10)
            : v.text.trim();
        }
        function value(c, allow = false) {
          let v = cell(c),
            p = /%/.test(v.numFmt || "");
          if (
            typeof v.value !== "number" ||
            !Number.isFinite(v.value) ||
            Math.abs(v.value) > 1e15 ||
            (p && !allow)
          )
            bad();
          if (allow) {
            if (pct != null && p !== pct) bad();
            pct = p;
          }
          return v.value * (p ? 100 : 1);
        }
        let label = textAt(L),
          group = B ? headers[col - 1] + " [" + col + "]" : G ? textAt(G) : "",
          x = m === 1 ? value(L) : X ? value(X) : rows.length + 1,
          y = value(col, m !== 4),
          a,
          b;
        if (U) {
          let u = textAt(U);
          if (unit && u !== unit) bad();
          unit = u;
        }
        if (m === 1 && (x < 0 || (rows.length && x <= rows.at(-1).x))) bad();
        if (O) {
          a = y;
          b = value(O);
          if (a <= 0 || b < 0) bad();
          y = (100 * b) / a;
          if (!Number.isFinite(y) || y > 1e15) bad();
        }
        let key = JSON.stringify([label, y, group, X ? x : null, a, b]);
        if (seen.has(key)) dups++;
        seen.add(key);
        rows.push({
          label,
          y,
          group,
          x,
          z: Z ? value(Z) : undefined,
          a,
          b,
          original: j,
        });
      }
    if (new Set(rows.map((r) => r.group)).size > 100)
      fail("Maximum 100 groups.", "Tối đa 100 nhóm.");
    if (X && SD(rows.map((r) => r.x)) === 0)
      fail("X must vary.", "Biến X phải có biến thiên.");
    if (U && pct && unit !== "%")
      fail("Check percent unit.", "Kiểm tra đơn vị %.");
    const limits = readBounds("import"),
      s = optionsFor(m, rows, {
        ...limits,
        source:
          filename +
          " · " +
          sheet.name +
          " · " +
          cols.map((c) => headers[c - 1]).join(" / "),
        unit: m === 4 || pct ? "%" : unit || $("#importUnit").value.trim(),
        predictor: X ? headers[X - 1] : "",
        secondX: Z ? headers[Z - 1] : "",
        dups,
        view: Z ? "model" : B ? "group" : X ? "scatter" : "line",
        wide: !!B,
      });
    if ([2, 3].includes(m) && !SD(rows.slice(0, s.n).map((r) => r.y)))
      fail(
        "Initial baseline has no variation. Check the data or use QC.",
        "Dữ liệu nền không biến thiên. Kiểm tra dữ liệu hoặc dùng QC.",
      );
    if (Z && !twoFactors(rows))
      fail(
        "Use at least 4 rows with varying, independent predictors and varying results.",
        "Cần 4 dòng trở lên với hai biến độc lập và kết quả có biến thiên.",
      );
    if (
      dups &&
      !confirm(
        t(
          "Possible duplicates. Keep all rows? ",
          "Có thể có dòng trùng. Giữ tất cả? ",
        ) + dups,
      )
    )
      return;
    try {
      if ($("#remember").checked) {
        let prefs = { key: "mapping-" + m + "-" + JSON.stringify(headers) };
        for (const k of [
          "label",
          "value",
          "group",
          "predict",
          "zcol",
          "units",
          "out",
          "second",
        ])
          prefs[k] = get(k);
        localStorage.setItem("ht-match", JSON.stringify(prefs));
      } else localStorage.removeItem("ht-match");
    } catch {}
    state = s;
    dlg.close();
    render();
    window.scrollTo(0, 0);
  } catch (e) {
    $("dialog .error").textContent = e.message;
  }
}
